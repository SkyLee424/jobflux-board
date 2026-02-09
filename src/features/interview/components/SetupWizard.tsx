import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight,
  ChevronLeft,
  Target,
  AlertTriangle,
  Camera,
  Mic,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  InterviewType,
  InterviewPreference,
  InterviewConfig,
} from "@shared/types";
import { useTranslation } from "@/App";
import Visualizer from "./Visualizer";

interface SetupWizardProps {
  initialConfig: InterviewConfig;
  onUpdate: (config: InterviewConfig) => void;
  onComplete: (config: InterviewConfig) => void;
  onBack: () => void;
}

const SetupWizard: React.FC<SetupWizardProps> = ({
  initialConfig,
  onUpdate,
  onComplete,
  onBack,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [config, setConfig] = useState<InterviewConfig>(initialConfig);

  // Hardware state for Step 3
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [hwError, setHwError] = useState<string | null>(null);

  // Sync internal state with prop changes
  useEffect(() => {
    setConfig(initialConfig);
  }, [initialConfig]);

  // Handle hardware initialization when reaching step 3
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    if (step === 3) {
      const initHardware = async () => {
        try {
          const s = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
          });
          activeStream = s;
          setStream(s);
          if (videoRef.current) {
            videoRef.current.srcObject = s;
          }
        } catch (err) {
          setHwError(
            "Could not access camera or microphone. Please check permissions.",
          );
        }
      };
      initHardware();
    } else {
      // Cleanup stream if moving away from step 3
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        setStream(null);
      }
    }

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [step]);

  const updateConfig = (updates: Partial<InterviewConfig>) => {
    const newConfig = { ...config, ...updates };
    setConfig(newConfig);
    onUpdate(newConfig);
  };

  const nextStep = () => setStep(step + 1);
  const prevStep = () => setStep(step - 1);

  return (
    <div className="w-full max-w-7xl mx-auto py-10 px-6 md:px-10 space-y-8 animate-in fade-in duration-500">
      {/* Top Navigation & Header */}
      <div className="space-y-6">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-black dark:hover:text-white transition-colors group"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          {t.back}
        </button>

        <div className="flex flex-col gap-2">
          <div className="flex gap-2 mb-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${step >= i ? "bg-black dark:bg-white shadow-[0_0_8px_rgba(0,0,0,0.1)]" : "bg-gray-200 dark:bg-white/10"}`}
              ></div>
            ))}
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            {step === 3 ? t.deviceCheck : t.configureSession}
          </h1>
          <p className="text-gray-400 text-sm font-medium uppercase tracking-widest">
            {step === 3 ? t.deviceSub : t.configureSubtitle}
          </p>
        </div>
      </div>

      <div className="min-h-[400px]">
        {step === 1 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <section>
              <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-4">
                {t.jobDescription}
              </label>
              <textarea
                value={config.jobDescription}
                onChange={(e) =>
                  updateConfig({ jobDescription: e.target.value })
                }
                placeholder={t.jobPlaceholder}
                className="w-full h-72 p-6 rounded-2xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:border-blue-500 dark:focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 transition-all text-sm leading-relaxed outline-none shadow-sm dark:text-white"
              />
            </section>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <section className="space-y-5">
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">
                  {t.interviewType}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {Object.values(InterviewType).map((tType) => (
                    <button
                      key={tType}
                      onClick={() => updateConfig({ type: tType })}
                      className={`p-5 rounded-xl border transition-all text-xs font-bold ${config.type === tType ? "border-black bg-black text-white dark:bg-white dark:text-black dark:border-white shadow-lg scale-[1.02]" : "border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 hover:border-blue-500/50 dark:text-white shadow-sm"}`}
                    >
                      {tType === InterviewType.TECHNICAL
                        ? t.interviewTypeTechnicalLabel
                        : t.interviewTypeHRLabel}
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-5">
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">
                  {t.focusArea}
                </label>
                <div className="flex flex-col gap-3">
                  {Object.values(InterviewPreference).map((pref) => {
                    const getPreferenceLabel = (
                      preference: InterviewPreference,
                    ) => {
                      switch (preference) {
                        case InterviewPreference.TRIVIA:
                          return t.interviewPreferenceTrivia;
                        case InterviewPreference.PROJECT:
                          return t.interviewPreferenceProject;
                        case InterviewPreference.BALANCED:
                          return t.interviewPreferenceBalanced;
                        default:
                          return preference;
                      }
                    };

                    return (
                      <button
                        key={pref}
                        onClick={() => updateConfig({ preference: pref })}
                        className={`p-5 rounded-xl border text-left transition-all text-xs font-bold flex items-center justify-between ${config.preference === pref ? "border-black bg-black text-white dark:bg-white dark:text-black dark:border-white shadow-lg" : "border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 hover:border-blue-500/50 dark:text-white shadow-sm"}`}
                      >
                        {getPreferenceLabel(pref)}
                        {config.preference === pref && (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            <section className="bg-gray-50/50 dark:bg-white/5 rounded-3xl p-8 border border-gray-200 dark:border-white/10 shadow-md">
              <div className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-xl text-red-600 dark:text-red-400 border border-red-200 dark:border-none shadow-sm">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-lg font-black dark:text-white mb-0.5">
                      {t.stressMode}
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium max-w-xs">
                      {t.stressSub}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    updateConfig({ isStressMode: !config.isStressMode })
                  }
                  className={`w-14 h-8 rounded-full transition-all relative flex-shrink-0 ${config.isStressMode ? "bg-red-500 shadow-lg shadow-red-500/20" : "bg-gray-300 dark:bg-white/20"}`}
                >
                  <div
                    className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full transition-all shadow-md ${config.isStressMode ? "translate-x-6" : ""}`}
                  ></div>
                </button>
              </div>
            </section>
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-4 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl p-6 shadow-md transition-all flex flex-col">
              <div className="flex items-center gap-2 mb-4">
                <Camera className="w-5 h-5 text-gray-400" />
                <h3 className="font-semibold text-lg dark:text-white">
                  {t.cameraFeed}
                </h3>
              </div>
              <div className="aspect-video bg-gray-100 dark:bg-black/40 rounded-xl overflow-hidden mb-6 relative border border-gray-200 dark:border-none">
                {hwError ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-red-500 p-4 text-center">
                    <AlertCircle className="w-8 h-8 mb-2" />
                    <p className="text-sm">{hwError}</p>
                  </div>
                ) : (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover mirror"
                  />
                )}
              </div>
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-medium mt-auto">
                <CheckCircle2 className="w-4 h-4" />
                {t.cameraDetected}
              </div>
            </div>

            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl p-6 shadow-md transition-all flex flex-col">
              <div className="flex items-center gap-2 mb-4">
                <Mic className="w-5 h-5 text-gray-400" />
                <h3 className="font-semibold text-lg dark:text-white">
                  {t.micSensitivity}
                </h3>
              </div>
              <div className="bg-gray-50 dark:bg-black/20 p-6 rounded-xl border border-gray-200 dark:border-white/5 mb-6 flex flex-col justify-center items-center aspect-video shadow-inner">
                <div className="w-full flex-1 flex items-center justify-center">
                  <Visualizer stream={stream} active={!!stream} />
                </div>
                <p className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400 font-medium">
                  {t.speakNow}
                </p>
              </div>
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm font-medium mt-auto">
                <CheckCircle2 className="w-4 h-4" />
                {t.micActive}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Footer */}
      <div className="flex justify-between items-center pt-8 border-t border-gray-200 dark:border-white/10">
        <div>
          {step > 1 && (
            <button
              onClick={prevStep}
              className="px-6 py-3 text-gray-500 dark:text-gray-400 font-bold hover:text-black dark:hover:text-white transition-colors text-sm"
            >
              {t.back}
            </button>
          )}
        </div>

        {step < 3 ? (
          <button
            onClick={nextStep}
            disabled={step === 1 && !config.jobDescription}
            className="bg-black dark:bg-white text-white dark:text-black px-10 py-4 rounded-xl flex items-center gap-3 font-black text-xs uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl disabled:opacity-50 disabled:scale-100"
          >
            {step === 1 ? t.nextStrategy : t.deviceCheck}
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => {
              onComplete(config);
              navigate("/interview");
            }}
            disabled={!!hwError}
            className="bg-black dark:bg-white text-white dark:text-black px-12 py-4 rounded-xl font-black text-xs uppercase tracking-[0.15em] hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl flex items-center gap-3 disabled:opacity-50"
          >
            {t.launchInterview}
            <Target className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default SetupWizard;
