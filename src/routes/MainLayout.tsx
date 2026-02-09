import React from "react";
import { Outlet } from "react-router-dom";
import Header from "@shared/components/Header";
import { useTranslation } from "@/App";

interface MainLayoutProps {
  user: any;
  onLogout: () => void;
  onLogoClick: () => void;
  onProfileClick: () => void;
  onConfigurationClick: () => void;
}

const MainLayout: React.FC<MainLayoutProps> = ({
  user,
  onLogout,
  onLogoClick,
  onProfileClick,
  onConfigurationClick,
}) => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-300 bg-white dark:bg-[#0a0a0a] text-gray-900 dark:text-gray-100">
      <Header
        user={user}
        onLogoClick={onLogoClick}
        onLogout={onLogout}
        onProfileClick={onProfileClick}
        onConfigurationClick={onConfigurationClick}
      />

      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>

      <footer className="h-24 flex items-center justify-center border-t border-gray-100 dark:border-white/10 bg-white dark:bg-[#0a0a0a] transition-colors">
        <p className="text-xs text-gray-400 font-medium tracking-widest uppercase">
          © {new Date().getFullYear()} {t.title.toUpperCase()} AI INTERVIEW
          ENGINE. ALL RIGHTS RESERVED.
        </p>
      </footer>
    </div>
  );
};

export default MainLayout;
