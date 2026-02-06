import React, { useState } from "react";
import { User, LogIn, Mail, Lock, ChevronLeft, Loader2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "../App";
import { User as UserType } from "../types";
import { authService } from "../services/auth";

interface AuthProps {
  onLogin: (user: UserType, redirectPath?: string | null) => void;
  onBack: () => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin, onBack }) => {
  const { t } = useTranslation();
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
      errors.username = "用户名不能为空";
    } else if (form.username.length < 3) {
      errors.username = "用户名至少需要3个字符";
    }

    // Email validation (only for registration)
    if (!isLogin) {
      if (!form.email.trim()) {
        errors.email = "邮箱不能为空";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        errors.email = "请输入有效的邮箱地址";
      }
    }

    // Password validation
    if (!form.password) {
      errors.password = "密码不能为空";
    } else if (form.password.length < 6) {
      errors.password = "密码至少需要6个字符";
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
        err instanceof Error ? err.message : "操作失败，请重试";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-gray-50 dark:bg-[#0a0a0a]">
      <div className="w-full max-w-md animate-in fade-in zoom-in duration-300 relative">
        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.06)] relative overflow-hidden transition-all">
          {/* Top-left Back Button */}
          <button
            onClick={() => navigate("/")}
            className="absolute top-6 left-6 p-2 rounded-xl text-gray-400 hover:text-black dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-all group"
          >
            <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
          </button>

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
              ? "Welcome back to your elite training."
              : "Join the top 1% of prepared candidates."}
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
                ? "Need an account? Sign up"
                : "Already have an account? Log in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
