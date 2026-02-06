import React from "react";
import { Terminal } from "lucide-react";
import { useTranslation } from "../../App";

export const LoadingSpinner: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-[#0a0a0a] transition-colors duration-300">
      <div className="relative">
        {/* Spinning outer ring */}
        <div className="w-20 h-20 rounded-full border-4 border-gray-100 dark:border-white/10 border-t-black dark:border-t-white animate-spin"></div>

        {/* Logo in center */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 bg-black dark:bg-white rounded-xl flex items-center justify-center shadow-lg">
            <Terminal className="w-6 h-6 text-white dark:text-black" />
          </div>
        </div>
      </div>

      {/* Loading text */}
      <p className="mt-6 text-sm font-medium text-gray-500 dark:text-gray-400 animate-pulse">
        {t.loadingPage}
      </p>
    </div>
  );
};
