import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Home } from "lucide-react";
import { useTranslation } from "../../App";

export const NotFound: React.FC = () => {
  const { t } = useTranslation();

  useEffect(() => {
    // Log 404 error for monitoring
    console.error("[NotFound] 404 Error:", {
      path: window.location.pathname,
      timestamp: new Date().toISOString(),
      referrer: document.referrer || "direct",
    });

    // Optional: Send to error tracking service
    // errorTrackingService.log404({
    //   path: window.location.pathname,
    //   timestamp: Date.now(),
    // });
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-white dark:bg-[#0a0a0a] transition-colors duration-300">
      {/* Error Icon */}
      <div className="mb-8 relative">
        <div className="w-24 h-24 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center">
          <AlertCircle className="w-12 h-12 text-gray-400 dark:text-gray-600" />
        </div>
        <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-black dark:bg-white flex items-center justify-center">
          <span className="text-white dark:text-black font-bold text-sm">
            404
          </span>
        </div>
      </div>

      {/* Error Message */}
      <h1 className="text-4xl md:text-6xl font-black mb-4 text-black dark:text-white">
        {t.pageNotFound}
      </h1>
      <p className="text-lg md:text-xl text-gray-500 dark:text-gray-400 mb-12 text-center max-w-md">
        {t.pageNotFoundMessage}
      </p>

      {/* Action Button */}
      <Link
        to="/dashboard"
        className="group flex items-center gap-3 px-8 py-4 bg-black dark:bg-white text-white dark:text-black rounded-xl font-bold hover:scale-105 transition-transform duration-200 shadow-lg"
      >
        <Home className="w-5 h-5" />
        <span>{t.backToDashboard}</span>
      </Link>

      {/* Additional Info */}
      <div className="mt-12 text-sm text-gray-400 dark:text-gray-600">
        <p>Path: {window.location.pathname}</p>
      </div>
    </div>
  );
};

export default NotFound;
