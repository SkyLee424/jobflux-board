import React, {
  useState,
  useEffect,
  createContext,
  useContext,
  useMemo,
} from "react";
import { BrowserRouter, useNavigate } from "react-router-dom";
import {
  InterviewConfig,
  InterviewResult,
  Language,
  Theme,
  User,
  InterviewType,
  InterviewPreference,
} from "@shared/types";
import { translations } from "@shared/constants/translations";
import { ErrorProvider } from "@shared/contexts/error-context";
import { ErrorManager } from "@shared/services/error-handling";
import { notificationSystem } from "@shared/services/notification-system";
import { NotificationSystem } from "@shared/components/NotificationSystem";
import { authService } from "@features/auth";
import { resumeService } from "@features/resume/services/resume-service";
import { interviewService } from "@features/interview/services/interview-service";
import { abilityService } from "@features/ability/services/ability-service";
import { configurationService } from "@features/configuration/services/configuration-service";
import { fileService } from "@shared/services/file-service";
import { AppRoutes } from "@/routes";

const LanguageContext = createContext<{
  lang: Language;
  setLang: (l: Language) => void;
  t: typeof translations.en;
}>({ lang: "en", setLang: () => {}, t: translations.en });

const ThemeContext = createContext<{
  theme: Theme;
  setTheme: (t: Theme) => void;
}>({ theme: "system", setTheme: () => {} });

export const useTranslation = () => useContext(LanguageContext);
export const useTheme = () => useContext(ThemeContext);

const DEFAULT_CONFIG: InterviewConfig = {
  type: InterviewType.TECHNICAL,
  preference: InterviewPreference.BALANCED,
  isStressMode: false,
  jobDescription: "",
  resumeId: undefined,
  resumeText: "",
  resumeFileName: "",
  resumeFileType: "",
  resumeFileData: "",
};

const AppContent: React.FC = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("jobflux-user");
    return saved ? JSON.parse(saved) : null;
  });

  const [config, setConfig] = useState<InterviewConfig>(() => {
    const saved = localStorage.getItem("jobflux-config");
    return saved ? JSON.parse(saved) : DEFAULT_CONFIG;
  });
  const [activeResult, setActiveResult] = useState<string | null>(null);

  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem("jobflux-lang") as Language;
    if (saved) return saved;
    // Detect browser language and map to supported types
    const browserLang = navigator.language.toLowerCase();
    return browserLang.startsWith("zh") ? "zh" : "en";
  });

  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem("jobflux-theme") as Theme) || "system",
  );

  const t = translations[lang];

  // Create error manager instance
  const errorManager = useMemo(() => {
    const manager = new ErrorManager(
      {
        push: () => {},
        replace: () => {},
        getCurrentPath: () => "/dashboard",
        saveCurrentPath: () => {},
        getRedirectPath: () => null,
        clearRedirectPath: () => {},
      },
      notificationSystem,
    );
    ErrorManager.setInstance(manager);
    return manager;
  }, []);

  // Update all service instances with the error manager
  useEffect(() => {
    if (errorManager) {
      // Update all service instances with the error manager
      authService.setErrorManager(errorManager);
      resumeService.setErrorManager(errorManager);
      interviewService.setErrorManager(errorManager);
      abilityService.setErrorManager(errorManager);
      configurationService.setErrorManager(errorManager);
      fileService.setErrorManager(errorManager);

      console.log("ErrorManager initialized and set for all services");
    }
  }, [errorManager]);

  useEffect(() => {
    localStorage.setItem("jobflux-lang", lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem("jobflux-theme", theme);
    const root = window.document.documentElement;

    const applyTheme = (isDark: boolean) => {
      if (isDark) root.classList.add("dark");
      else root.classList.remove("dark");
    };

    if (theme === "system") {
      const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
      applyTheme(systemDark.matches);
      const listener = (e: MediaQueryListEvent) => applyTheme(e.matches);
      systemDark.addEventListener("change", listener);
      return () => systemDark.removeEventListener("change", listener);
    } else {
      applyTheme(theme === "dark");
    }
  }, [theme]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("jobflux-user", JSON.stringify(user));
    } else {
      localStorage.removeItem("jobflux-user");
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem("jobflux-config", JSON.stringify(config));
  }, [config]);

  const handleLogin = (u: User, redirectPath?: string | null) => {
    setUser(u);
    // Navigation to redirectPath or /dashboard is handled by Auth component
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setConfig(DEFAULT_CONFIG);
    navigate("/");
  };

  const handleStartSetup = () => {
    navigate("/setup");
  };

  const handleConfigUpdate = (updatedConfig: InterviewConfig) => {
    setConfig(updatedConfig);
  };

  const handleConfigComplete = (finalConfig: InterviewConfig) => {
    setConfig(finalConfig);
    navigate("/interview");
  };

  const handleInterviewFinish = (interviewId: string) => {
    setActiveResult(interviewId);
    navigate(`/evaluation/${interviewId}`);
  };

  const handleViewResult = async (interviewId: string) => {
    setActiveResult(interviewId);
    navigate(`/evaluation/${interviewId}`);
  };

  const handleBackFromEvaluation = () => {
    navigate("/dashboard");
  };

  const handleGoDashboard = () => {
    if (user) {
      navigate("/dashboard");
    } else {
      navigate("/");
    }
  };

  const handleGoProfile = () => {
    navigate("/profile");
  };

  const handleGoConfiguration = () => {
    navigate("/configuration");
  };

  const handleUpdateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  const handleUpdateResume = (
    newResumeText: string,
    fileMeta?: Partial<InterviewConfig>,
  ) => {
    setConfig((prev: InterviewConfig) => ({
      ...prev,
      resumeText: newResumeText,
      ...fileMeta,
    }));
  };

  const handleViewAllSessions = () => {
    navigate("/sessions");
  };

  return (
    <ErrorProvider errorManager={errorManager}>
      <LanguageContext.Provider value={{ lang, setLang, t }}>
        <ThemeContext.Provider value={{ theme, setTheme }}>
          <AppRoutes
            user={user}
            onLogin={handleLogin}
            onLogout={handleLogout}
            onLogoClick={handleGoDashboard}
            onProfileClick={handleGoProfile}
            onConfigurationClick={handleGoConfiguration}
            onStartNew={handleStartSetup}
            onViewResult={handleViewResult}
            onViewAllSessions={handleViewAllSessions}
            onConfigUpdate={handleConfigUpdate}
            onConfigComplete={handleConfigComplete}
            onInterviewFinish={handleInterviewFinish}
            onBackFromEvaluation={handleBackFromEvaluation}
            onUpdateUser={handleUpdateUser}
            onUpdateResume={handleUpdateResume}
            onGetStarted={handleStartSetup}
            config={config}
            activeResult={activeResult}
          />
          {/* Notification System */}
          <NotificationSystem />
        </ThemeContext.Provider>
      </LanguageContext.Provider>
    </ErrorProvider>
  );
};

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
};

export default App;
