import React, { useState, useRef, useEffect } from "react";
import { Camera, Mic, CheckCircle2, AlertCircle } from "lucide-react";
import Visualizer from "./Visualizer";
import { useTranslation } from "@/App";

interface HardwareCheckProps {
  onNext: () => void;
  onBack: () => void;
}

const HardwareCheck: React.FC<HardwareCheckProps> = ({ onNext, onBack }) => {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const initHardware = async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        setStream(s);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
      } catch (err) {
        setError(
          "Could not access camera or microphone. Please check permissions.",
        );
      }
    };

    initHardware();

    return () => {
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="max-w-4xl mx-auto py-12 px-6">
      <div className="mb-8">
        <h2 className="text-3xl font-bold mb-2 dark:text-white">
          {t.deviceCheck}
        </h2>
        <p className="text-gray-500 dark:text-gray-400">{t.deviceSub}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Camera className="w-5 h-5 text-gray-400" />
            <h3 className="font-semibold text-lg dark:text-white">
              {t.cameraFeed}
            </h3>
          </div>
          <div className="aspect-video bg-gray-100 dark:bg-black/40 rounded-xl overflow-hidden mb-6 relative">
            {error ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-red-500 p-4 text-center">
                <AlertCircle className="w-8 h-8 mb-2" />
                <p className="text-sm">{error}</p>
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

        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Mic className="w-5 h-5 text-gray-400" />
            <h3 className="font-semibold text-lg dark:text-white">
              {t.micSensitivity}
            </h3>
          </div>
          <div className="bg-gray-50 dark:bg-black/20 p-6 rounded-xl border border-gray-100 dark:border-white/5 mb-6 flex flex-col justify-center items-center aspect-video shadow-inner">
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

      <div className="flex justify-between items-center">
        <button
          onClick={onBack}
          className="px-8 py-3 rounded-xl border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors font-medium dark:text-white"
        >
          {t.back}
        </button>
        <button
          onClick={onNext}
          disabled={!!error}
          className="px-10 py-3 bg-black dark:bg-white text-white dark:text-black rounded-xl hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-gray-200 dark:shadow-none"
        >
          {t.enterRoom}
        </button>
      </div>
    </div>
  );
};

export default HardwareCheck;
