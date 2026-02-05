
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Mic, LogOut, MessageSquare, History, Loader2, StopCircle, Volume2, AlertCircle, CheckCircle2, Terminal, Sparkles } from 'lucide-react';
import { InterviewConfig, ChatMessage, InterviewResult } from '../types';
import { useTranslation } from '../App';

interface InterviewRoomProps {
  config: InterviewConfig;
  onFinish: (result: InterviewResult) => void;
  onExit: () => void;
}

type RoomState = 'IDLE' | 'RECORDING' | 'THINKING' | 'SPEAKING' | 'GENERATING_RESULTS';

const InterviewRoom: React.FC<InterviewRoomProps> = ({ config, onFinish, onExit }) => {
  const { t, lang } = useTranslation();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [state, setState] = useState<RoomState>('IDLE');
  const [interviewerText, setInterviewerText] = useState("");
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const conversationHistoryRef = useRef<any[]>([]);
  const dialogScrollRef = useRef<HTMLDivElement>(null);
  const isAIGeneratingRef = useRef(false);
  const isExitingRef = useRef(false);
  
  // Speech Synthesis Refs
  const synthRef = useRef<SpeechSynthesis>(window.speechSynthesis);
  const initialized = useRef(false);

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Auto-scroll the dialog to the bottom as text streams to keep only the latest text visible
  useEffect(() => {
    if (dialogScrollRef.current) {
      dialogScrollRef.current.scrollTop = dialogScrollRef.current.scrollHeight;
    }
  }, [interviewerText]);

  const startRecording = useCallback(async () => {
    if (isExitingRef.current) return;
    audioChunksRef.current = [];
    if (synthRef.current) synthRef.current.cancel(); 
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const base64Audio = await blobToBase64(audioBlob);
        
        const userMsg: ChatMessage = { role: 'user', content: "[Audio Message]", timestamp: Date.now() };
        setMessages(prev => [...prev, userMsg]);
        
        const prompt = `You are the interviewer. Continue the technical session. 
                        Stress Mode: ${config.isStressMode ? "ON - be aggressive, challenge the candidate's technical choices, interrupt politely but firmly." : "OFF - be helpful but professional."}. 
                        Respond in ${lang === 'zh' ? 'Chinese' : 'English'}. 
                        Focus on the specific projects and achievements mentioned in the resume summary.`;
        
        const audioPart = { inlineData: { mimeType: 'audio/webm', data: base64Audio } };
        
        const nextContents = [
          ...conversationHistoryRef.current,
          { role: 'user', parts: [audioPart, { text: prompt }] }
        ];
        
        conversationHistoryRef.current.push({ role: 'user', parts: [audioPart] });
        processAIResponse(nextContents);
        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.start();
      setState('RECORDING');
    } catch (err) {
      console.error("Mic Access Error:", err);
      setState('IDLE');
    }
  }, [config.isStressMode, lang]);

  const speakSentence = useCallback((text: string) => {
    if (!text.trim() || !synthRef.current || isExitingRef.current) return;
    
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = synthRef.current.getVoices();
    const voice = voices.find(v => v.lang.startsWith(lang === 'zh' ? 'zh' : 'en'));
    if (voice) utterance.voice = voice;
    
    utterance.lang = lang === 'zh' ? 'zh-CN' : 'en-US';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => setState('SPEAKING');
    utterance.onend = () => {
      // Turn Logic: Auto-open mic when AI finishes speaking and text generation is complete
      if (!synthRef.current.speaking && !isAIGeneratingRef.current) {
        startRecording();
      }
    };

    synthRef.current.speak(utterance);
  }, [lang, startRecording]);

  const processAIResponse = async (userPayload: string | any[], isInit = false) => {
    setState('THINKING');
    setInterviewerText("");
    isAIGeneratingRef.current = true;
    if (synthRef.current) synthRef.current.cancel(); 
    
    try {
      let contents;
      if (isInit) {
        contents = [{ role: 'user', parts: [{ text: userPayload as string }] }];
      } else {
        contents = userPayload as any[];
      }

      const responseStream = await ai.models.generateContentStream({
        model: 'gemini-3-flash-preview',
        contents: contents
      });

      let fullText = "";
      let sentenceBuffer = "";
      const sentenceRegex = /[.?!。？！\n]/;

      for await (const chunk of responseStream) {
        const chunkText = chunk.text;
        fullText += chunkText;
        sentenceBuffer += chunkText;
        
        setInterviewerText(fullText);

        if (sentenceRegex.test(sentenceBuffer)) {
          const parts = sentenceBuffer.split(/([.?!。？！\n])/);
          let remainder = "";
          
          for (let i = 0; i < parts.length; i += 2) {
            const sentence = parts[i];
            const delimiter = parts[i+1] || "";
            if (delimiter) {
              const complete = (sentence + delimiter).trim();
              if (complete) speakSentence(complete);
            } else {
              remainder = sentence;
            }
          }
          sentenceBuffer = remainder;
        }
      }

      if (sentenceBuffer.trim()) {
        speakSentence(sentenceBuffer);
      }

      isAIGeneratingRef.current = false;
      const assistantMessage: ChatMessage = { role: 'assistant', content: fullText, timestamp: Date.now() };
      setMessages(prev => [...prev, assistantMessage]);
      conversationHistoryRef.current.push({ role: 'assistant', parts: [{ text: fullText }] });

      if (!synthRef.current.speaking && !isAIGeneratingRef.current) {
         startRecording();
      }

    } catch (err) {
      console.error("AI Response Error:", err);
      isAIGeneratingRef.current = false;
      setState('IDLE');
    }
  };

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      .then(stream => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }).catch(console.error);

    const initInterview = async () => {
      const prompt = `You are a world-class expert ${config.type} interviewer. 
        Language: ${lang === 'zh' ? 'Chinese' : 'English'}.
        Interview Style Preference: ${config.preference}. 
        Stress Mode: ${config.isStressMode ? "ACTIVE (be sharp, question technical choices, drill into edge cases)" : "INACTIVE"}.
        
        Target Context:
        Job Description: ${config.jobDescription}.
        Structured Resume Data: ${config.resumeText}.
        
        MISSION:
        Conduct a high-stakes technical interview. 
        1. Start by greeting the candidate professionally.
        2. Refer to specific companies or projects mentioned in their structured resume.
        3. Ask them to introduce themselves in the context of the job they are applying for.
        
        Return ONLY the text of your first professional opening question. Keep it concise.`;

      await processAIResponse(prompt, true);
    };

    initInterview();

    return () => {
      isExitingRef.current = true;
      if (synthRef.current) synthRef.current.cancel();
      if (videoRef.current && videoRef.current.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const stopRecording = () => {
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.readAsDataURL(blob);
    });
  };

  const executeFinish = () => {
    isExitingRef.current = true;
    setState('GENERATING_RESULTS');
    if (synthRef.current) synthRef.current.cancel();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    
    setTimeout(() => {
      const mockResult: InterviewResult = {
        id: Math.random().toString(36).substring(2, 11),
        date: new Date().toISOString(),
        config: config,
        metrics: {
          technicalDepth: 8.5, 
          logicalReasoning: 9.0, 
          communication: 7.5,
          practicalExperience: 8.2, 
          professionalism: 8.8,
          details: { theory: 8.8, stack: 9.2, architecture: 8.0, frontier: 7.5, analysis: 9.5, understanding: 9.0, design: 8.5, resilience: 9.5 }
        },
        overallFeedback: lang === 'zh' ? "表现非常出色，展现了扎实的技术功底和清晰的逻辑表达能力。" : "Exceptional performance, demonstrating solid technical foundations and clear logical communication.",
        strengths: lang === 'zh' ? ["技术深度扎实", "逻辑思维严密"] : ["Solid technical depth", "Rigorous logical thinking"],
        weaknesses: lang === 'zh' ? ["表达可以更精炼", "高并发场景经验待加强"] : ["Could be more concise", "Experience in high-concurrency scenarios could be stronger"],
        suggestions: lang === 'zh' ? ["多进行模拟面试练习", "深入学习分布式事务"] : ["Practice more mock interviews", "Deepen knowledge of distributed transactions"],
        history: messages
      };
      onFinish(mockResult);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 bg-[#0a0a0a] text-white flex flex-col font-sans overflow-hidden">
      {/* Header */}
      <div className="h-16 border-b border-white/10 flex items-center justify-between px-6 bg-[#0a0a0a] z-50 shadow-lg">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg">
              <Terminal className="w-5 h-5 text-black" />
            </div>
            <span className="text-xl font-black tracking-tighter text-white">
              {t.title}<span className="text-blue-600">.</span>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 ml-4">
            <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] font-black uppercase tracking-widest text-white/50">
              {config.type}
            </span>
            <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] font-black uppercase tracking-widest text-white/50">
              {config.preference}
            </span>
            {config.isStressMode && (
              <span className="px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-full text-[10px] font-black uppercase tracking-widest">
                STRESS MODE
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10 ml-4">
            <div className={`w-2 h-2 rounded-full ${state !== 'IDLE' ? 'bg-blue-500 animate-pulse' : 'bg-gray-500'}`}></div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">
              {state}
            </span>
          </div>
        </div>
        <button onClick={onExit} className="p-2 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-colors">
          <LogOut className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 flex flex-col p-6 gap-6 relative">
          <div className="flex-1 bg-white/5 rounded-[3rem] border border-white/10 flex flex-col items-center justify-center relative overflow-hidden shadow-inner">
            
            <div className="absolute top-10 left-10 w-56 aspect-video bg-black rounded-[2rem] overflow-hidden border border-white/20 shadow-2xl z-30 transform hover:scale-105 transition-transform duration-500">
               <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover mirror" />
               <div className="absolute top-3 left-3 px-3 py-1 bg-black/40 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-widest text-white/80 border border-white/10">
                  {t.you}
               </div>
            </div>

            <div className={`absolute inset-0 bg-gradient-to-b from-blue-500/5 via-transparent to-transparent transition-opacity duration-1000 ${state === 'THINKING' ? 'opacity-100' : 'opacity-0'}`}></div>
            
            <div className="flex flex-col items-center z-10">
              <div className="relative mb-10">
                {state === 'RECORDING' && (
                  <div className="absolute inset-0 rounded-full bg-red-500/20 animate-ping"></div>
                )}
                <button 
                  onClick={state === 'RECORDING' ? stopRecording : () => {}} 
                  disabled={state !== 'RECORDING'} 
                  className={`w-36 h-36 rounded-full flex items-center justify-center transition-all shadow-2xl relative border-4 ${
                    state === 'RECORDING' 
                      ? 'bg-red-500 border-red-400 scale-110 cursor-pointer shadow-red-500/40' 
                      : 'bg-white/5 border-white/10 cursor-not-allowed opacity-50'
                  }`}
                >
                  {state === 'THINKING' || state === 'GENERATING_RESULTS' ? (
                    <Loader2 className="w-14 h-14 animate-spin text-white/40" />
                  ) : state === 'RECORDING' ? (
                    <StopCircle className="w-16 h-16 text-white" />
                  ) : state === 'SPEAKING' ? (
                    <Volume2 className="w-16 h-16 text-white animate-pulse" />
                  ) : (
                    <Mic className="w-16 h-16 text-white/20" />
                  )}
                </button>
              </div>

              <div className="text-center w-full">
                <h2 className="text-3xl font-light tracking-tight text-white/90">
                  {state === 'RECORDING' ? t.stopTalking : state === 'THINKING' ? t.thinking : state === 'SPEAKING' ? t.interviewerSpeaking : state === 'GENERATING_RESULTS' ? t.evaluating : t.initializing}
                </h2>
                <p className="text-white/30 text-sm mt-2 font-medium">
                  {state === 'RECORDING' ? t.stopTalking : state === 'SPEAKING' ? t.listeningAnalyzing : ""}
                </p>
              </div>
            </div>

            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 w-full max-w-4xl px-8 z-20 pointer-events-none flex flex-col items-center">
               <div 
                 className="bg-black/60 backdrop-blur-3xl border border-white/5 py-10 px-12 rounded-[3.5rem] shadow-2xl transition-all duration-700 w-full transform animate-in fade-in slide-in-from-bottom-4 h-[180px] overflow-hidden"
               >
                  <div 
                    ref={dialogScrollRef}
                    className="w-full h-full overflow-hidden text-center flex flex-col scroll-smooth"
                  >
                    <div className="mt-auto">
                      {interviewerText ? (
                        <p className="text-xl md:text-3xl text-white/95 leading-snug font-light italic tracking-tight py-2">
                          "{interviewerText}"
                        </p>
                      ) : (
                        <p className="text-white/10 italic font-light tracking-[0.2em] uppercase text-xs pt-8">{t.contextPlaceholder}</p>
                      )}
                    </div>
                  </div>
               </div>
            </div>
          </div>

          <div className="h-16 flex items-center justify-end px-4 z-40 relative">
            {showFinishConfirm ? (
              <div className="flex items-center gap-3 bg-red-900/40 backdrop-blur-xl border border-red-500/30 p-2 pl-6 rounded-2xl animate-in fade-in zoom-in duration-200">
                <span className="text-xs font-bold text-red-100 uppercase tracking-wider flex items-center gap-2">
                   <AlertCircle className="w-4 h-4" />
                   {t.confirmFinish}
                </span>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setShowFinishConfirm(false)}
                    className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase transition-colors"
                  >
                    {t.back}
                  </button>
                  <button 
                    onClick={executeFinish}
                    className="px-6 py-2 bg-red-500 hover:bg-red-400 text-white rounded-xl text-[10px] font-black uppercase transition-all shadow-lg flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {t.finishInterview}
                  </button>
                </div>
              </div>
            ) : (
              <button 
                type="button"
                onClick={() => setShowFinishConfirm(true)}
                disabled={state === 'GENERATING_RESULTS'}
                className="px-8 py-4 bg-red-600/90 hover:bg-red-500 text-white font-black text-[10px] uppercase tracking-[0.25em] rounded-2xl transition-all shadow-xl shadow-red-600/20 active:scale-95 flex items-center gap-3 cursor-pointer disabled:opacity-50"
              >
                {t.finishInterview}
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="w-96 border-l border-white/10 flex flex-col bg-black/40 backdrop-blur-md z-30">
          <div className="p-8 border-b border-white/10 flex items-center justify-between">
             <div className="flex items-center gap-4">
               <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
                 <History className="w-5 h-5 text-white/60" />
               </div>
               <span className="text-xs font-black uppercase tracking-widest text-white/60">{t.liveTranscript}</span>
             </div>
             <Sparkles className="w-4 h-4 text-blue-500 opacity-50" />
          </div>
          <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
            {messages.length === 0 ? (
               <div className="text-center py-32 opacity-10 flex flex-col items-center gap-6">
                  <MessageSquare className="w-16 h-16" />
                  <p className="text-sm font-bold uppercase tracking-widest">{t.contextPlaceholder}</p>
               </div>
            ) : (
              messages.map((m, i) => (
                <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'} animate-in fade-in slide-in-from-top-4`}>
                  <div className={`max-w-[90%] p-5 rounded-3xl text-sm leading-relaxed border transition-all ${
                    m.role === 'assistant' 
                    ? 'bg-white/5 text-white/80 border-white/10 rounded-tl-none' 
                    : 'bg-blue-600/10 text-blue-100 border-blue-500/20 rounded-tr-none'
                  }`}>
                    {m.content}
                  </div>
                  <div className="flex items-center gap-2 mt-2 px-1">
                    <span className="text-[9px] text-white/20 uppercase tracking-widest font-black">
                      {m.role === 'assistant' ? t.interviewer : t.you}
                    </span>
                    <span className="text-[9px] text-white/10">•</span>
                    <span className="text-[9px] text-white/20 font-bold">
                      {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InterviewRoom;
