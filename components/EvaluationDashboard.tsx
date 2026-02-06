import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
} from "recharts";
import { EvaluationMetrics } from "../types";
import { RADAR_KEYS } from "../constants";
import {
  Award,
  Zap,
  AlertTriangle,
  Lightbulb,
  ChevronLeft,
  Quote,
  MessageSquare,
  Clock,
  Headphones,
  Play,
  Briefcase,
  Loader2,
  Pause,
} from "lucide-react";
import { useTranslation } from "../App";
import {
  interviewService,
  InterviewResult,
  ChatHistoryMessage,
} from "../services/interview";
import { fileService } from "../services/file";

interface EvaluationDashboardProps {
  interviewId?: string;
  onBack?: () => void;
}

const EvaluationDashboard: React.FC<EvaluationDashboardProps> = ({
  interviewId: propInterviewId,
  onBack: propOnBack,
}) => {
  const { id: urlInterviewId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Use URL parameter if available, otherwise fall back to prop
  const interviewId = urlInterviewId || propInterviewId;

  // Handle back navigation
  const handleBack = () => {
    if (propOnBack) {
      propOnBack();
    } else {
      navigate(-1);
    }
  };
  const { t, lang } = useTranslation();
  const [result, setResult] = useState<InterviewResult | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatHistoryMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [jobDescription, setJobDescription] = useState<string>("");
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState<{ [key: string]: number }>(
    {},
  );
  const [audioDuration, setAudioDuration] = useState<{ [key: string]: number }>(
    {},
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    // Validate interview ID
    if (!interviewId) {
      console.error("No interview ID provided");
      navigate("/dashboard", { replace: true });
      return;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });

    const loadInterviewData = async () => {
      try {
        setIsLoading(true);
        const [resultData, chatData] = await Promise.all([
          interviewService.getInterviewResults(interviewId),
          interviewService.getChatHistory(interviewId, { page: 1, size: 100 }),
        ]);
        setResult(resultData);
        setChatHistory(chatData.list || []);
        // Job description would need to be stored separately or retrieved from interview config
        // For now, we'll leave it empty as the API doesn't return it in results
      } catch (error) {
        console.error("Failed to load interview data:", error);
        // Redirect to dashboard on error
        navigate("/dashboard", { replace: true });
      } finally {
        setIsLoading(false);
      }
    };

    loadInterviewData();

    // Cleanup audio on unmount
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
        audioRef.current = null;
      }
      setPlayingAudioId(null);
      setLoadingAudioId(null);
    };
  }, [interviewId, navigate]);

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
    if (isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // 独立的音频清理 effect - 在组件卸载时清理
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
        audioRef.current = null;
      }
    };
  }, []);

  if (isLoading || !result) {
    return (
      <div className="w-full max-w-7xl mx-auto py-10 px-6 md:px-10 flex items-center justify-center min-h-screen">
        <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
      </div>
    );
  }

  // Convert API dimension scores to EvaluationMetrics format
  const convertToMetrics = (
    radarData: Array<{ dimension_id: number; score: number }>,
  ): EvaluationMetrics => {
    const metrics: any = { details: {} };
    (radarData || []).forEach((item) => {
      const dimensionKey = RADAR_KEYS[item.dimension_id - 1]?.key;
      if (dimensionKey) {
        metrics[dimensionKey] = item.score;
      }
    });
    return metrics as EvaluationMetrics;
  };

  const metrics = convertToMetrics(result.radar_data_snapshot || []);

  const radarData = RADAR_KEYS.map((rk) => ({
    subject: t[rk.key as keyof typeof t] || rk.label,
    A: metrics[rk.key as keyof EvaluationMetrics] as number,
    fullMark: 10,
  }));

  const getGrade = (score: number) => {
    if (score >= 90) return "S";
    if (score >= 80) return "A";
    if (score >= 70) return "B";
    if (score >= 60) return "C";
    return "D";
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case "S":
        return "text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-none";
      case "A":
        return "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-none";
      case "B":
        return "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-none";
      case "C":
        return "text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-100 dark:border-none";
      default:
        return "text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-none";
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto py-10 px-6 md:px-10 space-y-8 animate-in fade-in duration-500">
      <div className="space-y-6">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-black dark:hover:text-white transition-colors group"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          {t.back}
        </button>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight dark:text-white">
              {t.performanceAnalytics}
            </h1>
            <p className="text-gray-400 text-sm font-medium mt-1 uppercase tracking-widest">
              {t.analyticsSub}
            </p>
          </div>
        </div>
      </div>

      {/* Target Job Description Card */}
      {result.interview_jd && (
        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-200 dark:border-none flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-blue-500" />
            </div>
            <h3 className="text-xl font-bold dark:text-white uppercase tracking-wider">
              {t.jobDescription}
            </h3>
          </div>
          <div className="max-h-48 overflow-y-auto pr-4 custom-scrollbar">
            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed font-medium whitespace-pre-wrap">
              {result.interview_jd}
            </p>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md">
        <div className="flex flex-col lg:flex-row items-center gap-12">
          <div className="flex-1 w-full h-[400px]">
            <div className="flex items-center gap-2 mb-6">
              <Zap className="w-5 h-5 text-blue-500" />
              <h3 className="text-lg font-bold dark:text-white uppercase tracking-wider">
                {t.competencyProfile}
              </h3>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                <PolarGrid stroke="#e5e7eb" className="dark:opacity-10" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: "#94a3b8", fontSize: 12, fontWeight: 500 }}
                />
                <Radar
                  name="Score"
                  dataKey="A"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.15}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="w-full lg:w-80 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-col gap-3">
            {RADAR_KEYS.map((rk) => {
              const score = metrics[
                rk.key as keyof EvaluationMetrics
              ] as number;
              const grade = getGrade(score);
              return (
                <div
                  key={rk.key}
                  className="flex items-center justify-between p-4 rounded-2xl bg-gray-50/50 dark:bg-white/5 border border-gray-200 dark:border-white/5 transition-transform hover:scale-[1.02] shadow-sm"
                >
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {t[rk.key as keyof typeof t] || rk.label}
                  </span>
                  <span
                    className={`w-10 h-10 flex items-center justify-center rounded-xl font-black text-lg ${getGradeColor(grade)} shadow-sm`}
                  >
                    {grade}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-indigo-600 dark:bg-indigo-500 text-white rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-8 opacity-10 transform translate-x-4 -translate-y-4 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-700">
          <Quote className="w-48 h-48" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <Award className="w-8 h-8 text-indigo-200" />
            <h3 className="text-2xl font-bold tracking-tight">
              {t.comprehensiveEvaluation}
            </h3>
          </div>
          <p className="text-xl md:text-2xl font-light leading-relaxed text-indigo-50">
            "{result.overall_feedback}"
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md">
          <h3 className="text-xl font-bold mb-8 flex items-center gap-3 dark:text-white">
            <div className="w-10 h-10 rounded-2xl bg-green-500/10 border border-green-200 dark:border-none flex items-center justify-center">
              <Zap className="w-5 h-5 text-green-500" />
            </div>
            {t.strengths}
          </h3>
          <ul className="space-y-5">
            {result.strengths && result.strengths.length > 0 ? (
              (result.strengths || []).map((s, i) => (
                <li
                  key={i}
                  className="flex gap-4 text-gray-700 dark:text-gray-300 items-start"
                >
                  <div className="w-6 h-6 rounded-full bg-green-500/10 flex-shrink-0 flex items-center justify-center text-green-500 font-bold text-xs mt-0.5 shadow-sm border border-green-200 dark:border-none">
                    ✓
                  </div>
                  <span className="leading-relaxed font-medium">{s}</span>
                </li>
              ))
            ) : (
              <li className="text-gray-400 italic">
                No strengths recorded yet.
              </li>
            )}
          </ul>
        </div>

        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md">
          <h3 className="text-xl font-bold mb-8 flex items-center gap-3 dark:text-white">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/10 border border-orange-200 dark:border-none flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
            </div>
            {t.weaknesses}
          </h3>
          <ul className="space-y-5">
            {result.weaknesses && result.weaknesses.length > 0 ? (
              (result.weaknesses || []).map((w, i) => (
                <li
                  key={i}
                  className="flex gap-4 text-gray-700 dark:text-gray-300 items-start"
                >
                  <div className="w-6 h-6 rounded-full bg-orange-500/10 flex-shrink-0 flex items-center justify-center text-orange-500 font-bold text-xs mt-0.5 shadow-sm border border-orange-200 dark:border-none">
                    !
                  </div>
                  <span className="leading-relaxed font-medium">{w}</span>
                </li>
              ))
            ) : (
              <li className="text-gray-400 italic">
                No weaknesses recorded yet.
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="bg-gray-50/50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-md">
        <h3 className="text-2xl font-bold mb-10 flex items-center gap-3 dark:text-white">
          <Lightbulb className="w-7 h-7 text-yellow-500" />
          {t.improvementPlan}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {result.improvement_suggestions &&
          result.improvement_suggestions.length > 0 ? (
            (result.improvement_suggestions || []).map((s, i) => (
              <div
                key={i}
                className="bg-white dark:bg-black/40 p-6 rounded-3xl border border-gray-200 dark:border-white/10 shadow-sm hover:border-blue-500 dark:hover:border-blue-400 transition-colors group"
              >
                <div className="flex gap-4">
                  <span className="text-blue-500 font-black text-2xl opacity-20 group-hover:opacity-100 transition-opacity">
                    {(i + 1).toString().padStart(2, "0")}
                  </span>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed font-medium">
                    {s}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center text-gray-400 italic py-8">
              No improvement suggestions available yet.
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] shadow-md overflow-hidden flex flex-col h-[900px]">
        <div className="flex items-center justify-between p-8 md:p-10 pb-6 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-black dark:bg-white rounded-2xl flex items-center justify-center shadow-lg">
              <MessageSquare className="w-6 h-6 text-white dark:text-black" />
            </div>
            <div>
              <h3 className="text-2xl font-bold dark:text-white">
                {t.sessionTranscriptTitle}
              </h3>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">
                {t.sessionTranscriptSub}
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 bg-gray-50 dark:bg-white/5 px-4 py-2 rounded-full border border-gray-200 dark:border-white/5">
            <Headphones className="w-4 h-4 text-blue-500" />
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">
              {t.voiceArchived}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-8 md:px-10 pb-8 custom-scrollbar">
          <div
            className={`${chatHistory && chatHistory.length > 0 ? "space-y-8" : "h-full flex items-center justify-center"} max-w-5xl mx-auto`}
          >
            {chatHistory && chatHistory.length > 0 ? (
              (chatHistory || []).map((msg, idx) => {
                const isAudio = msg.role === 1 && isFileId(msg.content);
                const fileId = isAudio ? msg.content.trim() : null;
                const isPlaying = fileId && playingAudioId === fileId;
                const isLoadingAudio = fileId && loadingAudioId === fileId;
                const currentTime = fileId ? audioProgress[fileId] || 0 : 0;
                const duration = fileId ? audioDuration[fileId] || 0 : 0;
                const progress =
                  duration > 0 ? (currentTime / duration) * 100 : 0;

                return (
                  <div
                    key={idx}
                    className={`flex flex-col ${msg.role === 1 ? "items-end" : "items-start"} gap-2`}
                  >
                    <div className="flex items-center gap-2 mb-1 px-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                        {msg.role === 1 ? t.you : t.interviewer}
                      </span>
                      <div className="w-1 h-1 rounded-full bg-gray-300 dark:bg-white/20"></div>
                      <Clock className="w-3 h-3 text-gray-300" />
                      <span className="text-[10px] font-bold text-gray-300">
                        {new Date(msg.created_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    {msg.role === 1 ? (
                      // User message - check if it's a file_id
                      isAudio && fileId ? (
                        <div className="bg-blue-600 text-white p-4 pr-12 rounded-2xl rounded-tr-none shadow-lg shadow-blue-500/20 min-w-[250px] sm:min-w-[300px] max-w-[320px] space-y-3">
                          <div className="flex items-center gap-5">
                            <button
                              onClick={() => handlePlayAudio(fileId)}
                              disabled={isLoadingAudio}
                              className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center hover:scale-110 transition-transform disabled:opacity-50"
                            >
                              {isLoadingAudio ? (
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
                                ].map((h, i) => (
                                  <div
                                    key={i}
                                    className={`flex-1 bg-white/40 rounded-full transition-all ${isPlaying ? "animate-pulse" : ""}`}
                                    style={{ height: `${h * 15}%` }}
                                  ></div>
                                ))}
                              </div>
                              <div className="flex justify-between items-center text-[10px] font-bold opacity-60">
                                <span>Audio</span>
                                <span>
                                  {isLoadingAudio
                                    ? lang === "zh"
                                      ? "加载中..."
                                      : "Loading..."
                                    : isPlaying
                                      ? lang === "zh"
                                        ? "播放中"
                                        : "Playing"
                                      : lang === "zh"
                                        ? "点击播放"
                                        : "Click to play"}
                                </span>
                              </div>
                            </div>
                          </div>
                          {duration > 0 && (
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
                        <div className="bg-blue-600 text-white p-6 rounded-2xl rounded-tr-none shadow-lg shadow-blue-500/20 max-w-[90%] md:max-w-[80%] leading-relaxed text-sm font-medium">
                          {msg.content}
                        </div>
                      )
                    ) : (
                      <div className="bg-gray-100 dark:bg-white/5 text-gray-800 dark:text-gray-200 p-6 rounded-2xl rounded-tl-none border border-gray-200 dark:border-white/10 shadow-sm max-w-[90%] md:max-w-[80%] leading-relaxed text-sm font-medium">
                        {msg.content}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-center flex flex-col items-center opacity-30">
                <MessageSquare className="w-12 h-12 mb-4" />
                <p className="text-sm italic">{t.noHistory}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EvaluationDashboard;
