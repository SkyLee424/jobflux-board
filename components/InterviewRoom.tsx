
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, LogOut, MessageSquare, History, Loader2, StopCircle, Volume2, AlertCircle, CheckCircle2, Terminal, Sparkles } from 'lucide-react';
import { InterviewConfig, ChatMessage, InterviewResult } from '../types';
import { useTranslation } from '../App';
import { sseClient, basicServiceAPIClient } from '../services/api';
import { interviewService, InterviewCreateRequest } from '../services/interview';
import { fileService } from '../services/file';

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
  const [interviewId, setInterviewId] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const dialogScrollRef = useRef<HTMLDivElement>(null);
  const transcriptScrollRef = useRef<HTMLDivElement>(null);
  const isExitingRef = useRef(false);
  
  // Speech Synthesis Refs
  const synthRef = useRef<SpeechSynthesis>(window.speechSynthesis);
  const initialized = useRef(false);

  const startRecording = useCallback(async (currentId?: string) => {
    const targetId = currentId || interviewId;
    
    if (isExitingRef.current || !targetId) return;
    
    audioChunksRef.current = [];
    if (synthRef.current) synthRef.current.cancel(); 
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        
        const userMsg: ChatMessage = { role: 'user', content: "[Audio Message]", timestamp: Date.now() };
        setMessages(prev => [...prev, userMsg]);
        
        try {
          setState('THINKING');
          const audioFile = new File([audioBlob], `audio_${Date.now()}.webm`, { type: 'audio/webm' });
          const uploadResult = await fileService.uploadFile(2, audioFile);
          
          await processAIResponse(uploadResult.file_id, targetId);
          
        } catch (error) {
          console.error("Audio upload or SSE error:", error);
          setState('IDLE');
        }
        
        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.start();
      setState('RECORDING');
    } catch (err) {
      console.error("Mic Access Error:", err);
      setState('IDLE');
    }
  }, [interviewId]);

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
      if (!synthRef.current.speaking && !isExitingRef.current) {
        startRecording();
      }
    };

    synthRef.current.speak(utterance);
  }, [lang, startRecording]);

  const processAIResponse = async (fileId: string, currentId: string) => {
    setState('THINKING');
    setInterviewerText("");
    if (synthRef.current) synthRef.current.cancel(); 
    
    try {
      const token = basicServiceAPIClient.getToken();
      if (!token) throw new Error('No authentication token available');

      let fullText = "";
      let sentenceBuffer = "";
      const sentenceRegex = /[.?!。？！\n]/;

      await sseClient.startInterviewChat(
        currentId,
        fileId,
        token,
        (data: string) => {
          if (state !== 'SPEAKING') {
              setState('SPEAKING');
          }

          fullText += data;
          sentenceBuffer += data;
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
        },
        () => {
          if (sentenceBuffer.trim()) speakSentence(sentenceBuffer);
          const assistantMessage: ChatMessage = { role: 'assistant', content: fullText, timestamp: Date.now() };
          setMessages(prev => [...prev, assistantMessage]);
          if (!synthRef.current.speaking && !isExitingRef.current) {
            startRecording();
          }
        },
        (error: Error) => {
          console.error("SSE Error:", error);
          setState('IDLE');
        }
      );
    } catch (err) {
      console.error("AI Response Error:", err);
      setState('IDLE');
    }
  };

  useEffect(() => {
    isExitingRef.current = false;

    if (initialized.current) return;
    initialized.current = true;

    navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      .then(stream => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }).catch(console.error);

    const initInterview = async () => {
      try {
        const interviewRequest: InterviewCreateRequest = {
          job_description: config.jobDescription,
          interview_type: config.type === 'Technical' ? 1 : 2,
          interview_preference: config.preference === 'Trivia' ? 1 : config.preference === 'Project-based' ? 2 : 3,
          is_stress_test: config.isStressMode ? 1 : 0,
        };

        const interviewResponse = await interviewService.createInterview(interviewRequest);
        console.log('[Init] Interview Created:', interviewResponse.interview_id);
        setInterviewId(interviewResponse.interview_id);
      } catch (error) {
        console.error('Failed to create interview:', error);
        setState('IDLE');
      }
    };

    initInterview();

    return () => {
      isExitingRef.current = true;
      if (synthRef.current) synthRef.current.cancel();
      sseClient.disconnect();
      if (videoRef.current && videoRef.current.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
    };
  }, [config]); 

  useEffect(() => {
    if (interviewId && !isExitingRef.current) {
      const timer = setTimeout(() => {
        startRecording(interviewId);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [interviewId, startRecording]);

  useEffect(() => {
    if (dialogScrollRef.current) {
      dialogScrollRef.current.scrollTop = dialogScrollRef.current.scrollHeight;
    }
  }, [interviewerText]);

  useEffect(() => {
    if (transcriptScrollRef.current) {
      transcriptScrollRef.current.scrollTo({
        top: transcriptScrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]); 

  const stopRecording = () => {
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
  };

  const executeFinish = async () => {
    if (!interviewId) return;
    isExitingRef.current = true;
    setState('GENERATING_RESULTS');
    if (synthRef.current) synthRef.current.cancel();
    sseClient.disconnect();
    
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    
    try {
      await interviewService.terminateInterview(interviewId);
      const results = await interviewService.getInterviewResults(interviewId);
      
      const mappedResult: InterviewResult = {
        id: interviewId,
        date: new Date().toISOString(),
        config: config,
        metrics: {
          technicalDepth: results.radar_data_snapshot.find(d => d.dimension_id === 1)?.score || 0,
          logicalReasoning: results.radar_data_snapshot.find(d => d.dimension_id === 2)?.score || 0,
          communication: results.radar_data_snapshot.find(d => d.dimension_id === 3)?.score || 0,
          practicalExperience: results.radar_data_snapshot.find(d => d.dimension_id === 4)?.score || 0,
          professionalism: results.radar_data_snapshot.find(d => d.dimension_id === 5)?.score || 0,
          details: {}
        },
        overallFeedback: results.overall_feedback,
        strengths: results.strengths,
        weaknesses: results.weaknesses,
        suggestions: results.improvement_suggestions,
        history: messages
      };
      
      onFinish(mappedResult);
    } catch (error) {
      console.error('Failed to finish interview:', error);
      onExit();
    }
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
               <div className="bg-black/60 backdrop-blur-3xl border border-white/5 py-10 px-12 rounded-[3.5rem] shadow-2xl transition-all duration-700 w-full transform animate-in fade-in slide-in-from-bottom-4 h-[180px] overflow-hidden">
                  <div ref={dialogScrollRef} className="w-full h-full overflow-hidden text-center flex flex-col scroll-smooth">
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
                  <button onClick={() => setShowFinishConfirm(false)} className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase transition-colors">
                    {t.back}
                  </button>
                  <button onClick={executeFinish} className="px-6 py-2 bg-red-500 hover:bg-red-400 text-white rounded-xl text-[10px] font-black uppercase transition-all shadow-lg flex items-center gap-2">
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

        {/* Sidebar Transcript */}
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
          <div ref={transcriptScrollRef} className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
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
