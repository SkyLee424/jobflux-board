import React, { useState } from "react";
import {
  User,
  Mail,
  Lock,
  Loader2,
  Terminal,
  Sun,
  Moon,
  Monitor,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation, useTheme } from "@/App";
import { User as UserType } from "@shared/types";
import { authService } from "@features/auth";

interface LandingProps {
  onLogin: (user: UserType, redirectPath?: string | null) => void;
}

const Landing: React.FC<LandingProps> = ({ onLogin }) => {
  const { t, lang, setLang } = useTranslation();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ username: "", password: "", email: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const[fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!form.username.trim()) {
      errors.username = t.errorUsernameRequired || "用户名不能为空";
    } else if (form.username.length < 3) {
      errors.username = t.errorUsernameMinLength || "用户名至少需要3个字符";
    }

    if (!isLogin) {
      if (!form.email.trim()) {
        errors.email = t.errorEmailRequired || "邮箱不能为空";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        errors.email = t.errorEmailInvalid || "请输入有效的邮箱地址";
      }
    }

    if (!form.password) {
      errors.password = t.errorPasswordRequired || "密码不能为空";
    } else if (form.password.length < 6) {
      errors.password = t.errorPasswordMinLength || "密码至少需要6个字符";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      if (isLogin) {
        await authService.login({
          username: form.username,
          password: form.password,
        });

        const userProfile = await authService.getProfile();
        const from = (location.state as any)?.from || "/dashboard";

        onLogin(
          {
            username: userProfile.username,
            email: userProfile.email,
            is_admin: userProfile.is_admin,
          },
          from,
        );

        navigate(from, { replace: true });
      } else {
        await authService.register({
          username: form.username,
          email: form.email,
          password: form.password,
        });

        const userProfile = await authService.getProfile();

        onLogin({
          username: userProfile.username,
          email: userProfile.email,
          is_admin: userProfile.is_admin,
        });

        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : t.errorOperationFailed || "操作失败，请重试";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#050505] text-gray-900 dark:text-gray-100 relative overflow-hidden transition-colors duration-500">
      {/* 统一的背景光晕 (Mesh Gradient) - 打破左右边界的关键 */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-400/20 dark:bg-blue-600/10 rounded-full blur-[120px] mix-blend-multiply dark:mix-blend-screen" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-purple-400/20 dark:bg-purple-600/10 rounded-full blur-[150px] mix-blend-multiply dark:mix-blend-screen" />
        <div className="absolute top-[20%] left-[40%] w-[30%] h-[30%] bg-cyan-400/10 dark:bg-cyan-500/10 rounded-full blur-[100px] mix-blend-multiply dark:mix-blend-screen" />
        {/* 微妙的网格背景增加科技感 */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] dark:opacity-[0.05] mix-blend-overlay"></div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-gray-200/50 dark:border-white/5 bg-white/40 dark:bg-[#050505]/40 backdrop-blur-xl transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Left: Logo */}
          <div className="flex items-center gap-3 group cursor-pointer">
            <div className="w-10 h-10 bg-gradient-to-tr from-gray-900 to-gray-700 dark:from-white dark:to-gray-200 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300">
              <Terminal className="w-5 h-5 text-white dark:text-black" />
            </div>
            <span className="text-xl font-black tracking-tighter dark:text-white">
              {t.title}
              <span className="text-blue-600 dark:text-blue-500">.</span>
            </span>
          </div>

          {/* Right: Settings */}
          <div className="flex items-center gap-4">
            {/* Language Switcher */}
            <div className="hidden sm:flex bg-white/50 dark:bg-white/5 p-1 rounded-xl border border-gray-200/50 dark:border-white/10 backdrop-blur-md">
              <button
                onClick={() => setLang("en")}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${lang === "en" ? "bg-white dark:bg-white/10 shadow-sm text-black dark:text-white" : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"}`}
              >
                EN
              </button>
              <button
                onClick={() => setLang("zh")}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${lang === "zh" ? "bg-white dark:bg-white/10 shadow-sm text-black dark:text-white" : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"}`}
              >
                中文
              </button>
            </div>

            {/* Theme Switcher */}
            <div className="flex bg-white/50 dark:bg-white/5 p-1 rounded-xl border border-gray-200/50 dark:border-white/10 backdrop-blur-md">
              <button
                onClick={() => setTheme("light")}
                className={`p-1.5 rounded-lg transition-all ${theme === "light" ? "bg-white shadow-sm text-orange-500" : "text-gray-500 hover:text-orange-500 dark:text-gray-400"}`}
                title="Light Mode"
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                onClick={() => setTheme("dark")}
                className={`p-1.5 rounded-lg transition-all ${theme === "dark" ? "bg-white/10 shadow-sm text-blue-400" : "text-gray-500 hover:text-blue-500 dark:text-gray-400"}`}
                title="Dark Mode"
              >
                <Moon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setTheme("system")}
                className={`p-1.5 rounded-lg transition-all ${theme === "system" ? "bg-white dark:bg-white/10 shadow-sm text-purple-500 dark:text-purple-400" : "text-gray-500 hover:text-purple-500 dark:text-gray-400"}`}
                title="System Default"
              >
                <Monitor className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content - Max Width Container for Better Integration */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row items-center justify-center p-6 lg:p-12 gap-12 lg:gap-24 relative z-10">
        
        {/* Left Side - Product Introduction */}
        <div className="flex-1 flex flex-col items-center justify-center lg:items-start text-center lg:text-left w-full">
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-black tracking-tighter mb-6 text-gray-900 dark:text-white leading-[1.1]">
            {t.title}
            <span className="text-blue-600">.</span>
          </h1>
          
          <p className="max-w-xl text-lg md:text-xl text-gray-600 dark:text-gray-400 mb-10 leading-relaxed font-light">
            {t.subtitle}
          </p>

          {/* Refined Feature Chips */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
            {[t.stt, t.radar, t.resume, t.stress].map((feature, idx) => (
              <div 
                key={idx} 
                className="px-4 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-gray-200/50 dark:border-white/10 backdrop-blur-sm text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300 flex items-center gap-2"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 dark:bg-blue-400" />
                {feature}
              </div>
            ))}
          </div>
        </div>

        {/* Right Side - Auth Form (Glassmorphism) */}
        <div className="w-full max-w-md lg:w-[480px] shrink-0 animate-in fade-in slide-in-from-right-8 duration-700">
          {/* Glass Card */}
          <div className="bg-white/70 dark:bg-[#111111]/70 backdrop-blur-2xl border border-white/50 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.1)] dark:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.5)] relative overflow-hidden transition-all">
            
            {/* Subtle inner highlight */}
            <div className="absolute inset-0 border border-white/40 dark:border-white/5 rounded-[2.5rem] pointer-events-none" />

            <div className="flex justify-center mb-8 relative">
              <div className="w-16 h-16 bg-gradient-to-tr from-gray-900 to-gray-800 dark:from-white dark:to-gray-200 rounded-2xl flex items-center justify-center shadow-xl">
                <User className="w-8 h-8 text-white dark:text-black" />
              </div>
            </div>

            <h2 className="text-3xl font-bold text-center mb-2 text-gray-900 dark:text-white">
              {isLogin ? t.login : t.register}
            </h2>
            <p className="text-gray-500 dark:text-gray-400 text-center mb-8 text-sm">
              {isLogin
                ? t.loginSubtitle || "Welcome back to your elite training."
                : t.registerSubtitle || "Join the top 1% of prepared candidates."}
            </p>

            {error && (
              <div className="mb-6 p-4 rounded-2xl bg-red-50/80 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm flex items-start gap-3 backdrop-blur-sm">
                <div className="mt-0.5 shrink-0 w-4 h-4 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center text-[10px] font-bold">!</div>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 dark:group-focus-within:text-blue-400 transition-colors" />
                <input
                  type="text"
                  placeholder={t.username}
                  required
                  disabled={isLoading}
                  className={`w-full pl-12 pr-4 py-4 rounded-2xl bg-white/50 dark:bg-black/40 border ${fieldErrors.username ? "border-red-500 focus:border-red-500" : "border-gray-200 dark:border-white/10 focus:border-blue-500 dark:focus:border-blue-400"} focus:bg-white dark:focus:bg-black/60 transition-all outline-none text-sm dark:text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed`}
                  value={form.username}
                  onChange={(e) => {
                    setForm({ ...form, username: e.target.value });
                    setFieldErrors({ ...fieldErrors, username: "" });
                  }}
                />
                {fieldErrors.username && (
                  <p className="mt-1.5 ml-2 text-xs text-red-500 dark:text-red-400">
                    {fieldErrors.username}
                  </p>
                )}
              </div>
              
              {!isLogin && (
                <div className="relative group animate-in fade-in slide-in-from-top-2 duration-300">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 dark:group-focus-within:text-blue-400 transition-colors" />
                  <input
                    type="email"
                    placeholder="Email"
                    required
                    disabled={isLoading}
                    className={`w-full pl-12 pr-4 py-4 rounded-2xl bg-white/50 dark:bg-black/40 border ${fieldErrors.email ? "border-red-500 focus:border-red-500" : "border-gray-200 dark:border-white/10 focus:border-blue-500 dark:focus:border-blue-400"} focus:bg-white dark:focus:bg-black/60 transition-all outline-none text-sm dark:text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed`}
                    value={form.email}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value });
                      setFieldErrors({ ...fieldErrors, email: "" });
                    }}
                  />
                  {fieldErrors.email && (
                    <p className="mt-1.5 ml-2 text-xs text-red-500 dark:text-red-400">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>
              )}
              
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 dark:group-focus-within:text-blue-400 transition-colors" />
                <input
                  type="password"
                  placeholder={t.password}
                  required
                  disabled={isLoading}
                  className={`w-full pl-12 pr-4 py-4 rounded-2xl bg-white/50 dark:bg-black/40 border ${fieldErrors.password ? "border-red-500 focus:border-red-500" : "border-gray-200 dark:border-white/10 focus:border-blue-500 dark:focus:border-blue-400"} focus:bg-white dark:focus:bg-black/60 transition-all outline-none text-sm dark:text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed`}
                  value={form.password}
                  onChange={(e) => {
                    setForm({ ...form, password: e.target.value });
                    setFieldErrors({ ...fieldErrors, password: "" });
                  }}
                />
                {fieldErrors.password && (
                  <p className="mt-1.5 ml-2 text-xs text-red-500 dark:text-red-400">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="group w-full bg-gradient-to-r from-gray-900 to-gray-800 dark:from-white dark:to-gray-200 text-white dark:text-black py-4 rounded-2xl font-bold hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all mt-6 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{isLogin ? "登录中..." : "注册中..."}</span>
                  </>
                ) : (
                  <>
                    <span>{isLogin ? t.login : t.register}</span>
                    <ArrowRight className="w-4 h-4 opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-200/50 dark:border-white/10 text-center relative z-10">
              <button
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError("");
                  setFieldErrors({});
                  setForm({ username: "", password: "", email: "" });
                }}
                disabled={isLoading}
                className="text-sm font-medium text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLogin ? (
                  <>
                    {t.needAccount || "Need an account? "}
                  </>
                ) : (
                  <>
                    {t.alreadyHaveAccount || "Already have an account? "}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-8 flex items-center justify-center border-t border-gray-200/50 dark:border-white/5 bg-transparent backdrop-blur-md relative z-10">
        <p className="text-xs text-gray-400 dark:text-gray-500 font-medium tracking-widest uppercase">
          © {new Date().getFullYear()} {t.title.toUpperCase()} AI INTERVIEW ENGINE. ALL RIGHTS RESERVED.
        </p>
      </footer>
    </div>
  );
};

export default Landing;