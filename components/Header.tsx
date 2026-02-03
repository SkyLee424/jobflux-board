
import React, { useState } from 'react';
import { Terminal, Sun, Moon, Monitor, LogOut, User as UserIcon, ChevronDown, Settings, Cog } from 'lucide-react';
import { useTranslation, useTheme } from '../App';
import { User } from '../types';

interface HeaderProps {
  user: User | null;
  onLogoClick: () => void;
  onLogout: () => void;
  onProfileClick: () => void;
  onConfigurationClick?: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onLogoClick, onLogout, onProfileClick, onConfigurationClick }) => {
  const { lang, setLang, t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100 dark:border-white/10 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-xl transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Left: Logo */}
        <button 
          onClick={onLogoClick}
          className="flex items-center gap-3 group transition-transform active:scale-95"
        >
          <div className="w-10 h-10 bg-black dark:bg-white rounded-xl flex items-center justify-center shadow-lg group-hover:rotate-3 transition-transform">
            <Terminal className="w-5 h-5 text-white dark:text-black" />
          </div>
          <span className="text-xl font-black tracking-tighter dark:text-white">
            {t.title}<span className="text-blue-600">.</span>
          </span>
        </button>

        {/* Right: Settings */}
        <div className="flex items-center gap-4">
          {/* Language Switcher */}
          <div className="hidden sm:flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl border border-gray-200 dark:border-white/10">
            <button 
              onClick={() => setLang('en')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${lang === 'en' ? 'bg-white dark:bg-white/20 shadow-sm text-black dark:text-white' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
            >
              EN
            </button>
            <button 
              onClick={() => setLang('zh')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${lang === 'zh' ? 'bg-white dark:bg-white/20 shadow-sm text-black dark:text-white' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
            >
              中文
            </button>
          </div>

          {/* Theme Switcher */}
          <div className="flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl border border-gray-200 dark:border-white/10 shadow-sm">
            <button 
              onClick={() => setTheme('light')}
              className={`p-1.5 rounded-lg transition-all ${theme === 'light' ? 'bg-white shadow-sm text-orange-500' : 'text-gray-400 hover:text-orange-400'}`}
              title="Light Mode"
            >
              <Sun className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setTheme('dark')}
              className={`p-1.5 rounded-lg transition-all ${theme === 'dark' ? 'bg-white/20 shadow-sm text-blue-400' : 'text-gray-400 hover:text-blue-400'}`}
              title="Dark Mode"
            >
              <Moon className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setTheme('system')}
              className={`p-1.5 rounded-lg transition-all ${theme === 'system' ? 'bg-white dark:bg-white/20 shadow-sm text-purple-400' : 'text-gray-400 hover:text-purple-400'}`}
              title="System Default"
            >
              <Monitor className="w-4 h-4" />
            </button>
          </div>

          {/* User Profile */}
          {user && (
            <div className="relative">
              <button 
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 p-1 pl-3 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl hover:bg-gray-200 dark:hover:bg-white/10 transition-all"
              >
                <span className="text-xs font-bold dark:text-white">{user.username}</span>
                <div className="w-8 h-8 rounded-lg bg-black dark:bg-white flex items-center justify-center">
                  <UserIcon className="w-4 h-4 text-white dark:text-black" />
                </div>
                <ChevronDown className={`w-3 h-3 text-gray-400 transition-transform ${showProfileMenu ? 'rotate-180' : ''}`} />
              </button>

              {showProfileMenu && (
                <div className="absolute top-full right-0 mt-2 min-w-48 max-w-70 w-max bg-white dark:bg-[#1a1a1a] border border-gray-100 dark:border-white/10 rounded-2xl shadow-2xl p-2 animate-in fade-in slide-in-from-top-2 duration-200 overflow-hidden">
                  <button 
                    onClick={() => {
                      onProfileClick();
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl transition-all font-medium"
                  >
                    <Settings className="w-4 h-4 text-gray-400" />
                    {t.profile}
                  </button>
                  {user?.is_admin && onConfigurationClick && (
                    <button 
                      onClick={() => {
                        onConfigurationClick();
                        setShowProfileMenu(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl transition-all font-medium"
                    >
                      <Cog className="w-4 h-4 text-gray-400" />
                      {t.configurationManagement}
                    </button>
                  )}
                  <div className="h-px bg-gray-100 dark:bg-white/5 my-1 mx-2"></div>
                  <button 
                    onClick={() => {
                      onLogout();
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-all font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    {t.logout}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
