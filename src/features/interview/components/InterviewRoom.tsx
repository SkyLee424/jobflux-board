import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Mic,
  LogOut,
  MessageSquare,
  History,
  Loader2,
  StopCircle,
  Volume2,
  AlertCircle,
  Terminal,
  Sparkles,
  XCircle,
  CheckCircle2,
  Play,
  Pause,
} from "lucide-react";
import { InterviewConfig, ChatMessage, InterviewResult } from "@shared/types";
import { useTranslation } from "@/App";
import { sseClient, basicServiceAPIClient } from "../../../shared/services/api";
import {
  interviewService,
  InterviewCreateRequest,
} from "../services/interview-service";
import { fileService } from "../../../shared/services/file-service";
import { ROUTES } from "@/constants/routes";

interface InterviewRoomProps {
  config: InterviewConfig;
  onFinish: (result: InterviewResult) => void;
  onExit: () => void;
  resumeInterviewId?: string | null;
}

interface LoadedInterviewConfig {
  type: string; // "Technical" | "HR"
  preference: string; // "Trivia" | "Project-based" | "Balanced"
  isStressMode: boolean;
  jobDescription: string;
}

type RoomState =
  | "IDLE"
  | "RECORDING"
  | "THINKING"
  | "SPEAKING"
  | "GENERATING_RESULTS";

interface SessionFinishedModal {
  show: boolean;
  countdown: number;
}

interface RetryState {
  isRetrying: boolean;
  currentAttempt: number;
  maxAttempts: number;
  showFailureModal: boolean;
}

const InterviewRoom: React.FC<InterviewRoomProps> = ({
  config,
  onFinish,
  onExit,
  resumeInterviewId,
}) => {
  const { t, lang } = useTranslation();
  const { id: urlInterviewId } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  // Helper function to translate interview type
  const getInterviewTypeLabel = (type: string): string => {
    if (type === "Technical") return t.interviewTypeTechnicalLabel;
    if (type === "HR") return t.interviewTypeHRLabel;
    return type;
  };

  // Helper function to translate interview preference
  const getInterviewPreferenceLabel = (preference: string): string => {
    if (preference === "Trivia" || preference === "Base")
      return t.interviewPreferenceTrivia;
    if (preference === "Project-based") return t.interviewPreferenceProject;
    if (preference === "Balanced") return t.interviewPreferenceBalanced;
    return preference;
  };

  // Helper function to translate room state
  const getRoomStateLabel = (state: RoomState): string => {
    switch (state) {
      case "IDLE":
        return t.roomStateIdle;
      case "RECORDING":
        return t.roomStateRecording;
      case "THINKING":
        return t.roomStateThinking;
      case "SPEAKING":
        return t.roomStateSpeaking;
      case "GENERATING_RESULTS":
        return t.roomStateGeneratingResults;
      default:
        return state;
    }
  };

  // 优先使用 URL 参数中的 ID，其次使用 props 传入的 ID
  const effectiveInterviewId = urlInterviewId || resumeInterviewId;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [state, setState] = useState<RoomState>("IDLE");
  const [interviewerText, setInterviewerText] = useState("");
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [interviewId, setInterviewId] = useState<string | null>(
    effectiveInterviewId || null,
  );
  const [sessionFinishedModal, setSessionFinishedModal] =
    useState<SessionFinishedModal>({ show: false, countdown: 5 });
  const [isLoadingHistory, setIsLoadingHistory] =
    useState(!!effectiveInterviewId);
  const [loadedConfig, setLoadedConfig] =
    useState<LoadedInterviewConfig | null>(null);
  const [retryState, setRetryState] = useState<RetryState>({
    isRetrying: false,
    currentAttempt: 0,
    maxAttempts: 3,
    showFailureModal: false,
  });

  // 使用加载的配置或传入的配置
  const activeConfig = loadedConfig || config;

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const dialogScrollRef = useRef<HTMLDivElement>(null);
  const transcriptScrollRef = useRef<HTMLDivElement>(null);
  const isExitingRef = useRef(false);
  const isGeneratingResultsRef = useRef(false);
  const lastUploadedFileIdRef = useRef<string | null>(null); // 保存最后上传的音频文件ID

  const synthRef = useRef<SpeechSynthesis>(window.speechSynthesis);
  const initialized = useRef(false);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState<{ [key: string]: number }>(
    {},
  );
  const [audioDuration, setAudioDuration] = useState<{ [key: string]: number }>(
    {},
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // 清理所有媒体流的辅助函数
  const cleanupMediaStreams = useCallback(() => {
    // 停止语音合成
    if (synthRef.current) synthRef.current.cancel();

    // 停止 SSE 连接
    sseClient.disconnect();

    // 停止录音
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
    }

    // 停止相机视频流
    if (videoRef.current && videoRef.current.srcObject) {
      (videoRef.current.srcObject as MediaStream)
        .getTracks()
        .forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }

    // 清理音频播放
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    setPlayingAudioId(null);
  }, []);

  const startRecording = useCallback(
    async (currentId?: string) => {
      const targetId = currentId || interviewId;
      if (isExitingRef.current || !targetId) return;

      audioChunksRef.current = [];
      if (synthRef.current) synthRef.current.cancel();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: "audio/webm",
        });
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, {
            type: "audio/webm",
          });
          const userMsg: ChatMessage = {
            role: "user",
            content: "[" + t.audioMessage + "]",
            timestamp: Date.now(),
          };
          setMessages((prev) => [...prev, userMsg]);

          try {
            setState("THINKING");
            const audioFile = new File(
              [audioBlob],
              `audio_${Date.now()}.webm`,
              { type: "audio/webm" },
            );
            const uploadResult = await fileService.uploadFile(2, audioFile);
            await processAIResponse(uploadResult.file_id, targetId);
          } catch (error) {
            console.error("Audio upload or SSE error:", error);
            setState("IDLE");
          }
          stream.getTracks().forEach((t) => t.stop());
        };

        mediaRecorder.start();
        setState("RECORDING");
      } catch (err) {
        console.error("Mic Access Error:", err);
        setState("IDLE");
      }
    },
    [interviewId],
  );

  const speakSentence = useCallback(
    (text: string) => {
      if (!text.trim() || !synthRef.current || isExitingRef.current) return;

      const utterance = new SpeechSynthesisUtterance(text);
      const voices = synthRef.current.getVoices();
      const voice = voices.find((v) =>
        v.lang.startsWith(lang === "zh" ? "zh" : "en"),
      );
      if (voice) utterance.voice = voice;

      utterance.lang = lang === "zh" ? "zh-CN" : "en-US";
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      utterance.onstart = () => setState("SPEAKING");
      utterance.onend = () => {
        if (!synthRef.current.speaking && !isExitingRef.current) {
          startRecording();
        }
      };

      synthRef.current.speak(utterance);
    },
    [lang, startRecording],
  );

  const processAIResponse = async (fileId: string, currentId: string) => {
    setState("THINKING");
    setInterviewerText("");
    if (synthRef.current) synthRef.current.cancel();

    // 保存文件ID以便重试时使用
    lastUploadedFileIdRef.current = fileId;

    const attemptRequest = async (attemptNumber: number): Promise<boolean> => {
      try {
        const token = basicServiceAPIClient.getToken();
        if (!token) throw new Error("No authentication token available");

        let fullText = "";
        let sentenceBuffer = "";
        const sentenceRegex = /[.?!。？！\n]/;

        await sseClient.startInterviewChat(
          currentId,
          fileId,
          token,
          (data: string) => {
            if (state !== "SPEAKING") setState("SPEAKING");
            fullText += data;
            sentenceBuffer += data;
            setInterviewerText(fullText);

            if (sentenceRegex.test(sentenceBuffer)) {
              const parts = sentenceBuffer.split(/([.?!。？！\n])/);
              let remainder = "";
              for (let i = 0; i < parts.length; i += 2) {
                const sentence = parts[i];
                const delimiter = parts[i + 1] || "";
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
            const assistantMessage: ChatMessage = {
              role: "assistant",
              content: fullText,
              timestamp: Date.now(),
            };
            setMessages((prev) => [...prev, assistantMessage]);
            if (!synthRef.current.speaking && !isExitingRef.current) {
              startRecording();
            }
          },
          (error: Error) => {
            console.error("SSE Error:", error);
            throw error;
          },
          (controlData: string) => {
            if (controlData === "interview session finished") {
              cleanupMediaStreams();
              setSessionFinishedModal({ show: true, countdown: 5 });
            }
          },
        );
        return true;
      } catch (err) {
        console.error(`AI Response Error (Attempt ${attemptNumber}):`, err);
        return false;
      }
    };

    for (let attempt = 0; attempt <= retryState.maxAttempts; attempt++) {
      if (attempt > 0) {
        setRetryState((prev) => ({
          ...prev,
          isRetrying: true,
          currentAttempt: attempt,
        }));
      }

      const success = await attemptRequest(attempt);

      if (success) {
        setRetryState({
          isRetrying: false,
          currentAttempt: 0,
          maxAttempts: 3,
          showFailureModal: false,
        });
        return;
      }

      if (attempt < retryState.maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }

    setRetryState((prev) => ({
      ...prev,
      isRetrying: false,
      showFailureModal: true,
    }));
    setState("IDLE");
  };

  useEffect(() => {
    isExitingRef.current = false;
    if (initialized.current) return;
    initialized.current = true;

    navigator.mediaDevices
      .getUserMedia({ video: true, audio: false })
      .then((stream) => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(console.error);

    const initInterview = async () => {
      try {
        // If resuming an existing interview, load chat history
        if (effectiveInterviewId) {
          setIsLoadingHistory(true);
          try {
            // 验证 interview ID 是否有效并加载面试配置
            const interviewResult =
              await interviewService.getInterviewResults(effectiveInterviewId);

            // 将 API 返回的数据转换为 InterviewConfig 格式
            const convertedConfig: LoadedInterviewConfig = {
              type: interviewResult.interview_type === 1 ? "Technical" : "HR",
              preference:
                interviewResult.interview_preference === 1
                  ? "Balanced"
                  : interviewResult.interview_preference === 2
                    ? "Trivia"
                    : "Project-based",
              isStressMode: interviewResult.is_stress_test,
              jobDescription: interviewResult.interview_jd || "",
            };
            setLoadedConfig(convertedConfig);

            // 加载聊天历史记录
            const chatHistory = await interviewService.getChatHistory(
              effectiveInterviewId,
              { page: 1, size: 100 },
            );

            // Convert API chat history to ChatMessage format
            const convertedMessages: ChatMessage[] = (
              chatHistory.list || []
            ).map((msg) => ({
              role: msg.role === 1 ? "user" : "assistant",
              content: msg.content,
              timestamp: new Date(msg.created_at).getTime(),
            }));

            setMessages(convertedMessages);
          } catch (error) {
            console.error(
              "Failed to load chat history or invalid interview ID:",
              error,
            );
            // 如果加载失败，说明 ID 无效，重定向到仪表板
            navigate(ROUTES.DASHBOARD, { replace: true });
            return;
          } finally {
            setIsLoadingHistory(false);
          }
        } else {
          // Create new interview
          const interviewRequest: InterviewCreateRequest = {
            job_description: config.jobDescription,
            interview_type: config.type === "Technical" ? 1 : 2,
            interview_preference:
              config.preference === "Balanced"
                ? 1
                : config.preference === "Trivia"
                  ? 2
                  : 3,
            is_stress_test: config.isStressMode ? 1 : 0,
          };
          const interviewResponse =
            await interviewService.createInterview(interviewRequest);
          setInterviewId(interviewResponse.interview_id);
        }
      } catch (error) {
        console.error("Failed to initialize interview:", error);
        setState("IDLE");
        // 如果创建面试失败，重定向到仪表板
        navigate(ROUTES.DASHBOARD, { replace: true });
      }
    };

    initInterview();

    return () => {
      isExitingRef.current = true;
      cleanupMediaStreams();
    };
  }, [config, effectiveInterviewId, navigate, cleanupMediaStreams]);

  useEffect(() => {
    if (interviewId && !isExitingRef.current && !isLoadingHistory) {
      const timer = setTimeout(() => {
        startRecording(interviewId);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [interviewId, startRecording, isLoadingHistory]);

  useEffect(() => {
    if (dialogScrollRef.current) {
      dialogScrollRef.current.scrollTop = dialogScrollRef.current.scrollHeight;
    }
  }, [interviewerText]);

  useEffect(() => {
    if (transcriptScrollRef.current) {
      transcriptScrollRef.current.scrollTo({
        top: transcriptScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages]);

  const stopRecording = () => {
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
  };

  // 修改此处：点击确认后调用 terminate API
  const handleEarlyExit = async () => {
    if (!interviewId) {
      navigate(ROUTES.DASHBOARD);
      return;
    }

    try {
      isExitingRef.current = true;

      // 清理所有媒体流
      cleanupMediaStreams();

      // 调用 terminate API
      await interviewService.terminateInterview(interviewId);
    } catch (error) {
      console.error("Failed to terminate interview:", error);
    } finally {
      navigate(ROUTES.DASHBOARD);
    }
  };

  // 处理会话结束后跳转到结果页
  const handleSessionFinished = useCallback(async () => {
    // 防止重复调用
    if (isGeneratingResultsRef.current || !interviewId) {
      return;
    }

    isGeneratingResultsRef.current = true;

    try {
      // 清理所有媒体流
      cleanupMediaStreams();

      setState("GENERATING_RESULTS");
      const result = await interviewService.getInterviewResults(interviewId);
      // 使用 navigate 跳转到评估页面
      navigate(ROUTES.EVALUATION(interviewId));
    } catch (error) {
      console.error("Failed to get interview results:", error);
      isGeneratingResultsRef.current = false;
      navigate(ROUTES.DASHBOARD);
    }
  }, [interviewId, navigate, cleanupMediaStreams]);

  // 检测是否为纯数字（file_id）
  const isFileId = (content: string): boolean => {
    return /^\d+$/.test(content.trim());
  };

  // 播放音频消息
  const handlePlayAudio = async (fileId: string) => {
    try {
      // 如果正在播放同一个音频，则暂停
      if (playingAudioId === fileId && audioRef.current) {
        audioRef.current.pause();
        setPlayingAudioId(null);
        return;
      }

      // 如果正在播放其他音频，先停止
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      setLoadingAudioId(fileId);

      // 获取文件下载链接
      const downloadResponse = await fileService.getDownloadURL(fileId);

      // 创建音频元素并播放
      const audio = new Audio(downloadResponse.download_url);
      audioRef.current = audio;

      audio.onloadedmetadata = () => {
        setAudioDuration((prev) => ({ ...prev, [fileId]: audio.duration }));
      };

      audio.onloadeddata = () => {
        setLoadingAudioId(null);
        setPlayingAudioId(fileId);
      };

      audio.ontimeupdate = () => {
        setAudioProgress((prev) => ({ ...prev, [fileId]: audio.currentTime }));
      };

      audio.onended = () => {
        setPlayingAudioId(null);
        setAudioProgress((prev) => ({ ...prev, [fileId]: 0 }));
      };

      audio.onerror = () => {
        setLoadingAudioId(null);
        setPlayingAudioId(null);
        console.error("Failed to play audio");
      };

      await audio.play();
    } catch (error) {
      console.error("Failed to load audio:", error);
      setLoadingAudioId(null);
      setPlayingAudioId(null);
    }
  };

  // 调整音频进度
  const handleSeekAudio = (fileId: string, time: number) => {
    if (audioRef.current && playingAudioId === fileId) {
      audioRef.current.currentTime = time;
      setAudioProgress((prev) => ({ ...prev, [fileId]: time }));
    }
  };

  // 格式化时间显示
  const formatTime = (seconds: number): string => {
    if (!isFinite(seconds) || isNaN(seconds) || seconds < 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // 倒计时逻辑
  useEffect(() => {
    if (!sessionFinishedModal.show) return;

    if (sessionFinishedModal.countdown === 0) {
      handleSessionFinished();
      return;
    }

    const timer = setTimeout(() => {
      setSessionFinishedModal((prev) => ({
        ...prev,
        countdown: prev.countdown - 1,
      }));
    }, 1000);

    return () => clearTimeout(timer);
  }, [sessionFinishedModal, handleSessionFinished]);

  // 独立的音频清理 effect - 在组件卸载时清理（已由 cleanupMediaStreams 处理）
  // 此 effect 已不再需要，因为 cleanupMediaStreams 会处理所有清理工作

  return (
    <div className="fixed inset-0 bg-gray-50 dark:bg-[#0a0a0a] text-gray-900 dark:text-white flex flex-col font-sans overflow-hidden">
      {/* 会话结束提示框 */}
      {sessionFinishedModal.show && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xl z-[100] flex items-center justify-center animate-in fade-in duration-300">
          <div className="bg-white dark:bg-[#0a0a0a] border-2 border-gray-200 dark:border-white/20 rounded-2xl p-12 max-w-xl w-full mx-4 shadow-2xl animate-in zoom-in duration-300">
            <div className="flex flex-col items-center gap-8">
              {/* Icon */}
              <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center border-2 border-green-500/30">
                <CheckCircle2 className="w-10 h-10 text-green-400" />
              </div>

              {/* Content */}
              <div className="text-center space-y-4">
                <h3 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                  {t.interviewSessionFinished}
                </h3>
                <p className="text-gray-500 dark:text-white/50 text-sm font-medium">
                  {sessionFinishedModal.countdown > 0
                    ? t.interviewRedirectCountdown.replace(
                        "{seconds}",
                        sessionFinishedModal.countdown.toString(),
                      )
                    : t.interviewRedirecting}
                </p>
              </div>

              {/* Action Button */}
              <div className="w-full">
                <button
                  onClick={handleSessionFinished}
                  className="w-full px-8 py-4 bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-white/90 text-white dark:text-black font-black text-xs uppercase tracking-[0.2em] rounded-xl transition-all shadow-lg active:scale-95"
                >
                  {t.interviewGoNow}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 重试提示消息 */}
      {retryState.isRetrying && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-yellow-500/10 border-2 border-yellow-500/30 rounded-2xl px-6 py-4 backdrop-blur-xl shadow-2xl flex items-center gap-4">
            <Loader2 className="w-5 h-5 text-yellow-400 animate-spin" />
            <div className="flex flex-col gap-1">
              <span className="text-sm font-black text-yellow-100 tracking-tight">
                {t.apiRetryAttempt
                  .replace("{current}", retryState.currentAttempt.toString())
                  .replace("{max}", retryState.maxAttempts.toString())}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 重试失败模态框 */}
      {retryState.showFailureModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xl z-[100] flex items-center justify-center animate-in fade-in duration-300">
          <div className="bg-white dark:bg-[#0a0a0a] border-2 border-red-500/30 rounded-2xl p-12 max-w-xl w-full mx-4 shadow-2xl animate-in zoom-in duration-300">
            <div className="flex flex-col items-center gap-8">
              {/* Icon */}
              <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center border-2 border-red-500/30">
                <AlertCircle className="w-10 h-10 text-red-400" />
              </div>

              {/* Content */}
              <div className="text-center space-y-4">
                <h3 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                  {t.apiRetryFailed}
                </h3>
                <p className="text-gray-500 dark:text-white/50 text-sm font-medium">
                  {t.apiRetryFailedMessage}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="w-full flex flex-col gap-3">
                <button
                  onClick={async () => {
                    setRetryState({
                      isRetrying: false,
                      currentAttempt: 0,
                      maxAttempts: 3,
                      showFailureModal: false,
                    });
                    // 复用之前上传的音频文件ID进行重试
                    if (interviewId && lastUploadedFileIdRef.current) {
                      await processAIResponse(
                        lastUploadedFileIdRef.current,
                        interviewId,
                      );
                    }
                  }}
                  className="w-full px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs uppercase tracking-[0.2em] rounded-xl transition-all shadow-lg active:scale-95"
                >
                  {t.apiRetryContinue}
                </button>
                <button
                  onClick={() => {
                    navigate(ROUTES.DASHBOARD);
                  }}
                  className="w-full px-8 py-4 bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 text-gray-900 dark:text-white font-black text-xs uppercase tracking-[0.2em] rounded-xl transition-all border border-gray-200 dark:border-white/10 active:scale-95"
                >
                  <div className="flex flex-col items-center gap-1">
                    <span>{t.apiRetryBackHome}</span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header - 移除了右上角的退出按钮 */}
      <div className="h-16 border-b border-gray-200 dark:border-white/10 flex items-center justify-between px-6 bg-white dark:bg-[#0a0a0a] z-50 shadow-lg">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-900 dark:bg-white rounded-xl flex items-center justify-center shadow-lg">
              <Terminal className="w-5 h-5 text-white dark:text-black" />
            </div>
            <span className="text-xl font-black tracking-tighter text-gray-900 dark:text-white">
              {t.title}
              <span className="text-blue-600">.</span>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 ml-4">
            <span className="px-3 py-1 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-full text-[10px] font-black uppercase tracking-widest text-gray-600 dark:text-white/50">
              {getInterviewTypeLabel(activeConfig.type)}
            </span>
            <span className="px-3 py-1 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-full text-[10px] font-black uppercase tracking-widest text-gray-600 dark:text-white/50">
              {getInterviewPreferenceLabel(activeConfig.preference)}
            </span>
            {activeConfig.isStressMode && (
              <span className="px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-full text-[10px] font-black uppercase tracking-widest">
                {t.interviewStressMode}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 px-3 py-1 bg-gray-100 dark:bg-white/5 rounded-full border border-gray-200 dark:border-white/10 ml-4">
            <div
              className={`w-2 h-2 rounded-full ${state !== "IDLE" ? "bg-blue-500 animate-pulse" : "bg-gray-400 dark:bg-gray-500"}`}
            ></div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-600 dark:text-white/60">
              {isLoadingHistory
                ? t.interviewLoadingHistory
                : getRoomStateLabel(state)}
            </span>
          </div>
        </div>
        {/* 右上角退出按钮已移除 */}
      </div>

      <div className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 flex flex-col p-6 gap-6 relative">
          <div className="flex-1 bg-gray-100 dark:bg-white/5 rounded-[3rem] border border-gray-200 dark:border-white/10 flex flex-col items-center justify-center relative overflow-hidden shadow-inner">
            <div className="absolute top-10 left-10 w-56 aspect-video bg-black rounded-[2rem] overflow-hidden border border-gray-300 dark:border-white/20 shadow-2xl z-30 transform hover:scale-105 transition-transform duration-500">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover mirror"
              />
              <div className="absolute top-3 left-3 px-3 py-1 bg-black/40 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-widest text-white/80 border border-white/10">
                {t.you}
              </div>
            </div>

            <div
              className={`absolute inset-0 bg-gradient-to-b from-blue-500/5 via-transparent to-transparent transition-opacity duration-1000 ${state === "THINKING" ? "opacity-100" : "opacity-0"}`}
            ></div>

            <div className="flex flex-col items-center z-10">
              <div className="relative mb-10">
                {state === "RECORDING" && (
                  <div className="absolute inset-0 rounded-full bg-red-500/20 animate-ping"></div>
                )}
                <button
                  onClick={state === "RECORDING" ? stopRecording : () => {}}
                  disabled={state !== "RECORDING"}
                  className={`w-36 h-36 rounded-full flex items-center justify-center transition-all shadow-2xl relative border-4 ${
                    state === "RECORDING"
                      ? "bg-red-500 border-red-400 scale-110 cursor-pointer shadow-red-500/40"
                      : "bg-gray-200 dark:bg-white/5 border-gray-300 dark:border-white/10 cursor-not-allowed opacity-50"
                  }`}
                >
                  {state === "THINKING" || state === "GENERATING_RESULTS" ? (
                    <Loader2 className="w-14 h-14 animate-spin text-gray-400 dark:text-white/40" />
                  ) : state === "RECORDING" ? (
                    <StopCircle className="w-16 h-16 text-white" />
                  ) : state === "SPEAKING" ? (
                    <Volume2 className="w-16 h-16 text-gray-900 dark:text-white animate-pulse" />
                  ) : (
                    <Mic className="w-16 h-16 text-gray-300 dark:text-white/20" />
                  )}
                </button>
              </div>

              <div className="text-center w-full">
                <h2 className="text-3xl font-light tracking-tight text-gray-900 dark:text-white/90">
                  {state === "RECORDING"
                    ? t.stopTalking
                    : state === "THINKING"
                      ? t.thinking
                      : state === "SPEAKING"
                        ? t.interviewerSpeaking
                        : state === "GENERATING_RESULTS"
                          ? t.evaluating
                          : t.initializing}
                </h2>
                <p className="text-gray-500 dark:text-white/30 text-sm mt-2 font-medium">
                  {state === "RECORDING"
                    ? t.stopTalking
                    : state === "SPEAKING"
                      ? t.listeningAnalyzing
                      : ""}
                </p>
              </div>
            </div>

            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 w-full max-w-4xl px-8 z-20 pointer-events-none flex flex-col items-center">
              <div className="bg-white/80 dark:bg-black/60 backdrop-blur-3xl border border-gray-200 dark:border-white/5 py-10 px-12 rounded-[3.5rem] shadow-2xl transition-all duration-700 w-full transform animate-in fade-in slide-in-from-bottom-4 h-[180px] overflow-hidden">
                <div
                  ref={dialogScrollRef}
                  className="w-full h-full overflow-hidden text-center flex flex-col scroll-smooth"
                >
                  <div className="mt-auto">
                    {interviewerText ? (
                      <p className="text-xl md:text-3xl text-gray-900 dark:text-white/95 leading-snug font-light italic tracking-tight py-2">
                        "{interviewerText}"
                      </p>
                    ) : (
                      <p className="text-gray-300 dark:text-white/10 italic font-light tracking-[0.2em] uppercase text-xs pt-8">
                        {t.contextPlaceholder}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="h-16 flex items-center justify-end px-4 z-40 relative">
            {showFinishConfirm ? (
              <div className="flex items-center gap-4 bg-red-50 dark:bg-red-950/50 backdrop-blur-2xl border border-red-200 dark:border-red-500/30 p-3 pl-6 rounded-2xl animate-in fade-in zoom-in duration-200 shadow-2xl max-w-2xl">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-black text-red-900 dark:text-red-100 uppercase tracking-widest flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                    {lang === "zh" ? "提前结束面试" : "Finish Interview Early"}
                  </span>
                  <span className="text-[10px] text-red-700 dark:text-red-200/60 font-medium">
                    {lang === "zh"
                      ? "提前结束面试，不会产生个性化报告，也不会影响现有能力的分数，是否确定？"
                      : "Ending early won't generate a report or affect your current scores. Are you sure?"}
                  </span>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={() => setShowFinishConfirm(false)}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 text-gray-900 dark:text-white rounded-xl text-[10px] font-black uppercase transition-colors border border-gray-200 dark:border-white/10"
                  >
                    {t.back}
                  </button>
                  <button
                    onClick={handleEarlyExit}
                    className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-[10px] font-black uppercase transition-all shadow-lg flex items-center gap-2"
                  >
                    <XCircle className="w-3 h-3" />
                    {lang === "zh" ? "确定结束" : "Confirm End"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowFinishConfirm(true)}
                disabled={state === "GENERATING_RESULTS"}
                className="px-8 py-4 bg-red-600/90 hover:bg-red-500 text-white font-black text-[10px] uppercase tracking-[0.25em] rounded-2xl transition-all shadow-xl shadow-red-600/20 active:scale-95 flex items-center gap-3 cursor-pointer disabled:opacity-50"
              >
                {t.finishInterview}
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Sidebar Transcript */}
        <div className="w-96 border-l border-gray-200 dark:border-white/10 flex flex-col bg-gray-50 dark:bg-black/40 backdrop-blur-md z-30">
          <div className="p-8 border-b border-gray-200 dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-white/5 flex items-center justify-center border border-gray-200 dark:border-white/10">
                <History className="w-5 h-5 text-gray-600 dark:text-white/60" />
              </div>
              <span className="text-xs font-black uppercase tracking-widest text-gray-600 dark:text-white/60">
                {t.liveTranscript}
              </span>
            </div>
            <Sparkles className="w-4 h-4 text-blue-500 opacity-50" />
          </div>
          <div
            ref={transcriptScrollRef}
            className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar"
          >
            {isLoadingHistory ? (
              <div className="text-center py-32 flex flex-col items-center gap-6">
                <Loader2 className="w-16 h-16 animate-spin text-blue-500" />
                <p className="text-sm font-bold uppercase tracking-widest text-gray-400 dark:text-white/40">
                  {lang === "zh"
                    ? "加载历史对话..."
                    : "Loading Chat History..."}
                </p>
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center py-32 opacity-10 flex flex-col items-center gap-6">
                <MessageSquare className="w-16 h-16 text-gray-400 dark:text-white" />
                <p className="text-sm font-bold uppercase tracking-widest text-gray-400 dark:text-white">
                  {t.contextPlaceholder}
                </p>
              </div>
            ) : (
              <>
                {resumeInterviewId && (
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 mb-4 animate-in fade-in slide-in-from-top-4">
                    <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase tracking-widest">
                      <History className="w-4 h-4" />
                      {t.interviewResumedSession}
                    </div>
                  </div>
                )}
                {messages.map((m, i) => {
                  const isAudio = m.role === "user" && isFileId(m.content);
                  const fileId = isAudio ? m.content.trim() : null;
                  const isPlaying = fileId && playingAudioId === fileId;
                  const isLoading = fileId && loadingAudioId === fileId;
                  const currentTime = fileId ? audioProgress[fileId] || 0 : 0;
                  const duration = fileId ? audioDuration[fileId] || 0 : 0;
                  const progress =
                    duration > 0 ? (currentTime / duration) * 100 : 0;

                  return (
                    <div
                      key={i}
                      className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"} animate-in fade-in slide-in-from-top-4`}
                    >
                      {isAudio && fileId ? (
                        <div className="bg-blue-600/90 text-white p-4 rounded-3xl rounded-tr-none shadow-lg shadow-blue-500/20 min-w-[250px] max-w-[320px] space-y-3">
                          <div className="flex items-center gap-4">
                            <button
                              onClick={() => handlePlayAudio(fileId)}
                              disabled={isLoading}
                              className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center hover:scale-110 transition-transform disabled:opacity-50"
                            >
                              {isLoading ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                              ) : isPlaying ? (
                                <Pause className="w-5 h-5 fill-current" />
                              ) : (
                                <Play className="w-5 h-5 fill-current" />
                              )}
                            </button>
                            <div className="flex-1 space-y-1">
                              <div className="flex items-end gap-1 h-6">
                                {[
                                  1, 2, 3, 4, 3, 2, 3, 4, 5, 6, 5, 4, 3, 4, 5,
                                  4, 3, 2, 1,
                                ].map((h, idx) => (
                                  <div
                                    key={idx}
                                    className={`flex-1 bg-white/40 rounded-full transition-all ${isPlaying ? "animate-pulse" : ""}`}
                                    style={{ height: `${h * 15}%` }}
                                  ></div>
                                ))}
                              </div>
                              <div className="flex justify-between items-center text-[10px] font-bold opacity-60">
                                <span>{t.evaluationAudio}</span>
                                <span>
                                  {isLoading
                                    ? t.evaluationLoadingAudio
                                    : isPlaying
                                      ? t.evaluationPlaying
                                      : t.evaluationClickToPlay}
                                </span>
                              </div>
                            </div>
                          </div>
                          {isFinite(duration) && duration > 0 && (
                            <div className="space-y-1">
                              <input
                                type="range"
                                min="0"
                                max={duration}
                                value={currentTime}
                                onChange={(e) =>
                                  handleSeekAudio(
                                    fileId,
                                    parseFloat(e.target.value),
                                  )
                                }
                                className="w-full h-1 bg-white/20 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                                style={{
                                  background: `linear-gradient(to right, white ${progress}%, rgba(255,255,255,0.2) ${progress}%)`,
                                }}
                              />
                              <div className="flex justify-between text-[9px] font-bold opacity-60">
                                <span>{formatTime(currentTime)}</span>
                                <span>{formatTime(duration)}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div
                          className={`max-w-[90%] p-5 rounded-3xl text-sm leading-relaxed border transition-all ${
                            m.role === "assistant"
                              ? "bg-gray-100 dark:bg-white/5 text-gray-900 dark:text-white/80 border-gray-200 dark:border-white/10 rounded-tl-none"
                              : "bg-blue-600/10 text-blue-100 border-blue-500/20 rounded-tr-none"
                          }`}
                        >
                          {m.content}
                        </div>
                      )}
                      <div className="flex items-center gap-2 mt-2 px-1">
                        <span className="text-[9px] text-gray-400 dark:text-white/20 uppercase tracking-widest font-black">
                          {m.role === "assistant" ? t.interviewer : t.you}
                        </span>
                        <span className="text-[9px] text-gray-300 dark:text-white/10">
                          •
                        </span>
                        <span className="text-[9px] text-gray-400 dark:text-white/20 font-bold">
                          {new Date(m.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InterviewRoom;
