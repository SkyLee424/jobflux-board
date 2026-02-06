import React, {
  useState,
  useEffect,
  createContext,
  useContext,
  useMemo,
} from "react";
import SetupWizard from "./components/SetupWizard";
import InterviewRoom from "./components/InterviewRoom";
import EvaluationDashboard from "./components/EvaluationDashboard";
import SessionsHistory from "./components/SessionsHistory";
import Header from "./components/Header";
import Auth from "./components/Auth";
import Dashboard from "./components/Dashboard";
import Profile from "./components/Profile";
import ConfigurationManagement from "./components/ConfigurationManagement";
import {
  InterviewConfig,
  InterviewResult,
  Language,
  Theme,
  User,
  InterviewType,
  InterviewPreference,
} from "./types";
import { translations } from "./translations";
import { Terminal, LogIn } from "lucide-react";
import { ErrorProvider } from "./services/error-context";
import { ErrorManager } from "./services/error-handling";
import { notificationSystem } from "./services/notification-system";
import { NotificationSystem } from "./components/NotificationSystem";
import {
  createRouter,
  type AppPhase as RouterAppPhase,
} from "./services/router";
import { authService } from "./services/auth";
import { resumeService } from "./services/resume";
import { interviewService } from "./services/interview";
import { abilityService } from "./services/ability";
import { configurationService } from "./services/configuration";
import { fileService } from "./services/file";

type AppPhase =
  | "LANDING"
  | "AUTH"
  | "DASHBOARD"
  | "SETUP"
  | "INTERVIEW"
  | "EVALUATION"
  | "PROFILE"
  | "SESSIONS_HISTORY"
  | "CONFIGURATION";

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

const App: React.FC = () => {
  const [phase, setPhase] = useState<AppPhase>("LANDING");
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("jobflux-user");
    return saved ? JSON.parse(saved) : null;
  });
  const [history, setHistory] = useState<InterviewResult[]>(() => {
    const saved = localStorage.getItem("jobflux-history");
    return saved ? JSON.parse(saved) : [];
  });

  const [config, setConfig] = useState<InterviewConfig>(() => {
    const saved = localStorage.getItem("jobflux-config");
    return saved ? JSON.parse(saved) : DEFAULT_CONFIG;
  });
  const [activeResult, setActiveResult] = useState<string | null>(null);
  const [previousPhase, setPreviousPhase] = useState<AppPhase>("DASHBOARD");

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

  // Create router and error manager instances
  const router = useMemo(() => createRouter(phase, setPhase), [phase]);
  const errorManager = useMemo(() => {
    const manager = new ErrorManager(router, notificationSystem);
    ErrorManager.setInstance(manager);
    return manager;
  }, [router]);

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

  // Update router's current phase when phase changes
  useEffect(() => {
    if (router && "updateCurrentPhase" in router) {
      (router as any).updateCurrentPhase(phase);
    }
  }, [phase, router]);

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
      if (phase === "LANDING" || phase === "AUTH") setPhase("DASHBOARD");
    } else {
      localStorage.removeItem("jobflux-user");
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem("jobflux-history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem("jobflux-config", JSON.stringify(config));
  }, [config]);

  const handleLogin = (u: User, redirectPath?: string | null) => {
    setUser(u);

    // Handle redirect after login
    if (redirectPath) {
      // Convert path string to phase
      const pathToPhase = (path: string): AppPhase => {
        const normalized = path.toLowerCase().replace(/^\//, "");

        switch (normalized) {
          case "dashboard":
            return "DASHBOARD";
          case "setup":
            return "SETUP";
          case "interview":
            return "INTERVIEW";
          case "evaluation":
            return "EVALUATION";
          case "profile":
            return "PROFILE";
          case "sessions":
          case "history":
          case "sessions-history":
            return "SESSIONS_HISTORY";
          case "configuration":
          case "config":
            return "CONFIGURATION";
          default:
            return "DASHBOARD";
        }
      };

      const targetPhase = pathToPhase(redirectPath);
      setPhase(targetPhase);
    }
    // If no redirect path, the useEffect will handle setting phase to DASHBOARD
  };
  const handleLogout = () => {
    setUser(null);
    setPhase("LANDING");
    setConfig(DEFAULT_CONFIG);
  };

  const handleStartSetup = () => {
    if (user) setPhase("SETUP");
    else setPhase("AUTH");
  };

  const handleConfigUpdate = (updatedConfig: InterviewConfig) => {
    setConfig(updatedConfig);
  };

  const handleConfigComplete = (finalConfig: InterviewConfig) => {
    setConfig(finalConfig);
    setPhase("INTERVIEW");
  };

  const handleInterviewFinish = (interviewId: string) => {
    setActiveResult(interviewId);
    setPhase("EVALUATION");
  };

  const handleViewResult = async (interviewId: string, status?: number) => {
    setPreviousPhase(phase);
    setActiveResult(interviewId);

    // If status is 1 (In Progress), go to interview room to resume
    if (status === 1) {
      setPhase("INTERVIEW");
    } else {
      setPhase("EVALUATION");
    }
  };

  const handleBackFromEvaluation = () => {
    setPhase(
      previousPhase === "SESSIONS_HISTORY" ? "SESSIONS_HISTORY" : "DASHBOARD",
    );
  };

  const handleGoDashboard = () => setPhase("DASHBOARD");
  const handleGoProfile = () => setPhase("PROFILE");
  const handleGoConfiguration = () => setPhase("CONFIGURATION");

  const handleUpdateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  const handleUpdateResume = (
    newResumeText: string,
    fileMeta?: Partial<InterviewConfig>,
  ) => {
    setConfig((prev) => ({
      ...prev,
      resumeText: newResumeText,
      ...fileMeta,
    }));
  };

  const handleViewAllSessions = () => setPhase("SESSIONS_HISTORY");

  return (
    <ErrorProvider errorManager={errorManager}>
      <LanguageContext.Provider value={{ lang, setLang, t }}>
        <ThemeContext.Provider value={{ theme, setTheme }}>
          <div className="min-h-screen flex flex-col transition-colors duration-300 bg-white dark:bg-[#0a0a0a] text-gray-900 dark:text-gray-100">
            {phase !== "INTERVIEW" && (
              <Header
                user={user}
                onLogoClick={() =>
                  user ? setPhase("DASHBOARD") : setPhase("LANDING")
                }
                onLogout={handleLogout}
                onProfileClick={handleGoProfile}
                onConfigurationClick={handleGoConfiguration}
              />
            )}

            <main className="flex-1 flex flex-col">
              {phase === "LANDING" && (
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
                      onClick={handleStartSetup}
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
              )}

              {phase === "AUTH" && (
                <Auth
                  onLogin={handleLogin}
                  onBack={() => setPhase("LANDING")}
                />
              )}

              {phase === "DASHBOARD" && user && (
                <Dashboard
                  user={user}
                  onStartNew={() => setPhase("SETUP")}
                  onViewResult={handleViewResult}
                  onViewAllSessions={handleViewAllSessions}
                />
              )}

              {phase === "SESSIONS_HISTORY" && (
                <SessionsHistory
                  onBack={handleGoDashboard}
                  onViewResult={handleViewResult}
                />
              )}

              {phase === "SETUP" && (
                <SetupWizard
                  initialConfig={config}
                  onUpdate={handleConfigUpdate}
                  onComplete={handleConfigComplete}
                  onBack={handleGoDashboard}
                />
              )}

              {phase === "INTERVIEW" && (
                <InterviewRoom
                  config={config}
                  onFinish={handleInterviewFinish}
                  onExit={handleGoDashboard}
                  resumeInterviewId={activeResult}
                />
              )}

              {phase === "EVALUATION" && activeResult && (
                <EvaluationDashboard
                  interviewId={activeResult}
                  onBack={handleBackFromEvaluation}
                />
              )}

              {phase === "PROFILE" && user && (
                <Profile
                  user={user}
                  config={config}
                  onUpdateUser={handleUpdateUser}
                  onUpdateResume={handleUpdateResume}
                  onBack={handleGoDashboard}
                />
              )}

              {phase === "CONFIGURATION" && user?.is_admin && (
                <ConfigurationManagement onBack={handleGoDashboard} />
              )}
            </main>

            {phase !== "INTERVIEW" && (
              <footer className="h-24 flex items-center justify-center border-t border-gray-100 dark:border-white/10 bg-white dark:bg-[#0a0a0a] transition-colors">
                <p className="text-xs text-gray-400 font-medium tracking-widest uppercase">
                  © 2025 {t.title.toUpperCase()} AI INTERVIEW ENGINE. ALL RIGHTS
                  RESERVED.
                </p>
              </footer>
            )}

            {/* Notification System */}
            <NotificationSystem />
          </div>
        </ThemeContext.Provider>
      </LanguageContext.Provider>
    </ErrorProvider>
  );
};

export default App;
