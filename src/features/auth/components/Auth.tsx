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
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation, useTheme } from "@/App";
import { User as UserType } from "@shared/types";
import { authService } from "@features/auth";

interface AuthProps {
  onLogin: (user: UserType, redirectPath?: string | null) => void;
  onBack: () => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin, onBack }) => {
  const { t, lang, setLang } = useTranslation();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ username: "", password: "", email: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Form validation
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Username validation
    if (!form.username.trim()) {
      errors.username = t.errorUsernameRequired || "用户名不能为空";
    } else if (form.username.length < 3) {
      errors.username = t.errorUsernameMinLength || "用户名至少需要3个字符";
    }

    // Email validation (only for registration)
    if (!isLogin) {
      if (!form.email.trim()) {
        errors.email = t.errorEmailRequired || "邮箱不能为空";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        errors.email = t.errorEmailInvalid || "请输入有效的邮箱地址";
      }
    }

    // Password validation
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

    // Validate form
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      if (isLogin) {
        // Login
        const authResponse = await authService.login({
          username: form.username,
          password: form.password,
        });

        // Get user profile after successful login
        const userProfile = await authService.getProfile();

        // Get redirect path from location state (set by ProtectedRoute)
        const from = (location.state as any)?.from || "/dashboard";

        // Call onLogin with user data
        onLogin(
          {
            username: userProfile.username,
            email: userProfile.email,
            is_admin: userProfile.is_admin,
          },
          from,
        );

        // Navigate to the original destination or dashboard
        navigate(from, { replace: true });
      } else {
        // Register
        const authResponse = await authService.register({
          username: form.username,
          email: form.email,
          password: form.password,
        });

        // Get user profile after successful registration
        const userProfile = await authService.getProfile();

        // Call onLogin with user data (no redirect for registration)
        onLogin({
          username: userProfile.username,
          email: userProfile.email,
          is_admin: userProfile.is_admin,
        });

        // Navigate to dashboard after registration
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      // Handle error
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
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-[#0a0a0a]">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-gray-100 dark:border-white/10 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-xl transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Left: Logo */}
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-3 group transition-transform active:scale-95"
          >
            <div className="w-10 h-10 bg-black dark:bg-white rounded-xl flex items-center justify-center shadow-lg group-hover:rotate-3 transition-transform">
              <Terminal className="w-5 h-5 text-white dark:text-black" />
            </div>
            <span className="text-xl font-black tracking-tighter dark:text-white">
              {t.title}
              <span className="text-blue-600">.</span>
            </span>
          </button>

          {/* Right: Settings */}
          <div className="flex items-center gap-4">
            {/* Language Switcher */}
            <div className="hidden sm:flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl border border-gray-200 dark:border-white/10">
              <button
                onClick={() => setLang("en")}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${lang === "en" ? "bg-white dark:bg-white/20 shadow-sm text-black dark:text-white" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"}`}
              >
                EN
              </button>
              <button
                onClick={() => setLang("zh")}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${lang === "zh" ? "bg-white dark:bg-white/20 shadow-sm text-black dark:text-white" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"}`}
              >
                中文
              </button>
            </div>

            {/* Theme Switcher */}
            <div className="flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl border border-gray-200 dark:border-white/10 shadow-sm">
              <button
                onClick={() => setTheme("light")}
                className={`p-1.5 rounded-lg transition-all ${theme === "light" ? "bg-white shadow-sm text-orange-500" : "text-gray-400 hover:text-orange-400"}`}
                title="Light Mode"
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                onClick={() => setTheme("dark")}
                className={`p-1.5 rounded-lg transition-all ${theme === "dark" ? "bg-white/20 shadow-sm text-blue-400" : "text-gray-400 hover:text-blue-400"}`}
                title="Dark Mode"
              >
                <Moon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setTheme("system")}
                className={`p-1.5 rounded-lg transition-all ${theme === "system" ? "bg-white dark:bg-white/20 shadow-sm text-purple-400" : "text-gray-400 hover:text-purple-400"}`}
                title="System Default"
              >
                <Monitor className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md animate-in fade-in zoom-in duration-300 relative">
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.06)] relative overflow-hidden transition-all">
            <div className="flex justify-center mb-8">
              <div className="w-16 h-16 bg-black dark:bg-white rounded-2xl flex items-center justify-center shadow-lg">
                <User className="w-8 h-8 text-white dark:text-black" />
              </div>
            </div>

            <h2 className="text-3xl font-bold text-center mb-2 dark:text-white">
              {isLogin ? t.login : t.register}
            </h2>
            <p className="text-gray-500 dark:text-gray-400 text-center mb-8 text-sm">
              {isLogin
                ? t.loginSubtitle || "Welcome back to your elite training."
                : t.registerSubtitle ||
                  "Join the top 1% of prepared candidates."}
            </p>

            {/* Global error message */}
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder={t.username}
                  required
                  disabled={isLoading}
                  className={`w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 dark:bg-black/20 border ${
                    fieldErrors.username
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-200 dark:border-white/10 focus:border-blue-500"
                  } focus:bg-white transition-all outline-none text-sm dark:text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed`}
                  value={form.username}
                  onChange={(e) => {
                    setForm({ ...form, username: e.target.value });
                    setFieldErrors({ ...fieldErrors, username: "" });
                  }}
                />
                {fieldErrors.username && (
                  <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                    {fieldErrors.username}
                  </p>
                )}
              </div>
              {!isLogin && (
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    placeholder="Email"
                    required
                    disabled={isLoading}
                    className={`w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 dark:bg-black/20 border ${
                      fieldErrors.email
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-200 dark:border-white/10 focus:border-blue-500"
                    } focus:bg-white transition-all outline-none text-sm dark:text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed`}
                    value={form.email}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value });
                      setFieldErrors({ ...fieldErrors, email: "" });
                    }}
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>
              )}
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  placeholder={t.password}
                  required
                  disabled={isLoading}
                  className={`w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 dark:bg-black/20 border ${
                    fieldErrors.password
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-200 dark:border-white/10 focus:border-blue-500"
                  } focus:bg-white transition-all outline-none text-sm dark:text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed`}
                  value={form.password}
                  onChange={(e) => {
                    setForm({ ...form, password: e.target.value });
                    setFieldErrors({ ...fieldErrors, password: "" });
                  }}
                />
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-bold hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-gray-200 dark:shadow-none mt-4 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
              >
                {isLoading && <Loader2 className="w-5 h-5 animate-spin" />}
                {isLoading
                  ? isLogin
                    ? "登录中..."
                    : "注册中..."
                  : isLogin
                    ? t.login
                    : t.register}
              </button>
            </form>

            <div className="mt-8 pt-8 border-t border-gray-100 dark:border-white/10 text-center">
              <button
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError("");
                  setFieldErrors({});
                  setForm({ username: "", password: "", email: "" });
                }}
                disabled={isLoading}
                className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLogin
                  ? t.needAccount || "Need an account? Sign up"
                  : t.alreadyHaveAccount || "Already have an account? Log in"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="h-24 flex items-center justify-center border-t border-gray-100 dark:border-white/10 bg-white dark:bg-[#0a0a0a] transition-colors">
        <p className="text-xs text-gray-400 font-medium tracking-widest uppercase">
          © {new Date().getFullYear()} {t.title.toUpperCase()} AI INTERVIEW
          ENGINE. ALL RIGHTS RESERVED.
        </p>
      </footer>
    </div>
  );
};

export default Auth;
