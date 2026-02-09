import React from "react";
import { useNavigate } from "react-router-dom";
import { Terminal, LogIn } from "lucide-react";
import { useTranslation } from "@/App";

interface LandingProps {
  onGetStarted: () => void;
}

const Landing: React.FC<LandingProps> = ({ onGetStarted }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate("/auth");
  };

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-300 bg-white dark:bg-[#0a0a0a] text-gray-900 dark:text-gray-100">
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-black dark:bg-white rounded-[2rem] flex items-center justify-center mb-8 rotate-3 hover:rotate-0 transition-transform shadow-2xl">
          <Terminal className="w-10 h-10 text-white dark:text-black" />
        </div>
        <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-6 text-gray-900 dark:text-white">
          {t.title}
          <span className="text-blue-600">.</span>
        </h1>
        <p className="max-w-xl text-xl text-gray-500 dark:text-gray-400 mb-12 leading-relaxed font-light">
          {t.subtitle}
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={handleGetStarted}
            className="px-12 py-5 bg-black dark:bg-white text-white dark:text-black rounded-2xl font-bold text-lg hover:scale-105 transition-all shadow-2xl active:scale-95 flex items-center gap-2"
          >
            {t.getStarted}
            <LogIn className="w-5 h-5" />
          </button>
        </div>
        <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-8 opacity-40">
          <div className="text-[10px] md:text-xs font-bold uppercase tracking-widest">
            {t.stt}
          </div>
          <div className="text-[10px] md:text-xs font-bold uppercase tracking-widest">
            {t.radar}
          </div>
          <div className="text-[10px] md:text-xs font-bold uppercase tracking-widest">
            {t.resume}
          </div>
          <div className="text-[10px] md:text-xs font-bold uppercase tracking-widest">
            {t.stress}
          </div>
        </div>
      </div>

      <footer className="h-24 flex items-center justify-center border-t border-gray-100 dark:border-white/10 bg-white dark:bg-[#0a0a0a] transition-colors">
        <p className="text-xs text-gray-400 font-medium tracking-widest uppercase">
          © {new Date().getFullYear()} {t.title.toUpperCase()} AI INTERVIEW
          ENGINE. ALL RIGHTS RESERVED.
        </p>
      </footer>
    </div>
  );
};

export default Landing;
