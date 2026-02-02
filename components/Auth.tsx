
import React, { useState } from 'react';
import { User, LogIn, Mail, Lock, ChevronLeft } from 'lucide-react';
import { useTranslation } from '../App';
import { User as UserType } from '../types';

interface AuthProps {
  onLogin: (user: UserType) => void;
  onBack: () => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin, onBack }) => {
  const { t } = useTranslation();
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ username: '', password: '', email: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate successful auth
    onLogin({
      username: form.username || "InterviewMaster",
      email: form.email || "demo@jobflux.ai",
    });
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-gray-50 dark:bg-[#0a0a0a]">
      <div className="w-full max-w-md animate-in fade-in zoom-in duration-300 relative">
        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.06)] relative overflow-hidden transition-all">
          {/* Top-left Back Button */}
          <button 
            onClick={onBack}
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
            {isLogin ? "Welcome back to your elite training." : "Join the top 1% of prepared candidates."}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input 
                type="text" 
                placeholder={t.username}
                required
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 focus:bg-white transition-all outline-none text-sm dark:text-white shadow-sm"
                value={form.username}
                onChange={e => setForm({...form, username: e.target.value})}
              />
            </div>
            {!isLogin && (
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                  type="email" 
                  placeholder="Email"
                  required
                  className="w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 focus:bg-white transition-all outline-none text-sm dark:text-white shadow-sm"
                  value={form.email}
                  onChange={e => setForm({...form, email: e.target.value})}
                />
              </div>
            )}
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input 
                type="password" 
                placeholder={t.password}
                required
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 focus:border-blue-500 focus:bg-white transition-all outline-none text-sm dark:text-white shadow-sm"
                value={form.password}
                onChange={e => setForm({...form, password: e.target.value})}
              />
            </div>

            <button 
              type="submit"
              className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-bold hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-gray-200 dark:shadow-none mt-4"
            >
              {isLogin ? t.login : t.register}
            </button>
          </form>

          <div className="mt-8 pt-8 border-t border-gray-100 dark:border-white/10 text-center">
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              {isLogin ? "Need an account? Sign up" : "Already have an account? Log in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
