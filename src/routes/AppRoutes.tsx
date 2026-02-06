import React, { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { User } from "../../types";
import { ProtectedRoute } from "./ProtectedRoute";
import { AdminRoute } from "./AdminRoute";
import MainLayout from "./MainLayout";
import { LoadingSpinner } from "@/src/components/LoadingSpinner";
import { ROUTES } from "@/src/constants/routes";

// Lazy load page components
const Landing = lazy(() => import("@/components/Landing"));
const Auth = lazy(() => import("@/components/Auth"));
const Dashboard = lazy(() => import("@/components/Dashboard"));
const SetupWizard = lazy(() => import("@/components/SetupWizard"));
const InterviewRoom = lazy(() => import("@/components/InterviewRoom"));
const EvaluationDashboard = lazy(
  () => import("@/components/EvaluationDashboard"),
);
const Profile = lazy(() => import("@/components/Profile"));
const SessionsHistory = lazy(() => import("@/components/SessionsHistory"));
const ConfigurationManagement = lazy(
  () => import("@/components/ConfigurationManagement"),
);
const NotFound = lazy(() => import("@/src/components/NotFound"));

interface AppRoutesProps {
  user: User | null;
  onLogin: (user: User, redirectPath?: string | null) => void;
  onLogout: () => void;
  onLogoClick: () => void;
  onProfileClick: () => void;
  onConfigurationClick: () => void;
  onStartNew: () => void;
  onViewResult: (interviewId: string) => Promise<void>;
  onViewAllSessions: () => void;
  onConfigUpdate: (config: any) => void;
  onConfigComplete: (config: any) => void;
  onInterviewFinish: (interviewId: string) => void;
  onBackFromEvaluation: () => void;
  onUpdateUser: (user: User) => void;
  onUpdateResume: (resumeText: string, fileMeta?: any) => void;
  onGetStarted: () => void;
  config: any;
  activeResult: string | null;
}

export const AppRoutes: React.FC<AppRoutesProps> = ({
  user,
  onLogin,
  onLogout,
  onLogoClick,
  onProfileClick,
  onConfigurationClick,
  onStartNew,
  onViewResult,
  onViewAllSessions,
  onConfigUpdate,
  onConfigComplete,
  onInterviewFinish,
  onBackFromEvaluation,
  onUpdateUser,
  onUpdateResume,
  onGetStarted,
  config,
  activeResult,
}) => {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Routes>
        {/* Public Routes */}
        <Route
          path={ROUTES.LANDING}
          element={
            user ? (
              <Navigate to={ROUTES.DASHBOARD} replace />
            ) : (
              <Landing onGetStarted={onGetStarted} />
            )
          }
        />

        <Route
          path={ROUTES.AUTH}
          element={
            user ? (
              <Navigate to={ROUTES.DASHBOARD} replace />
            ) : (
              <Auth onLogin={onLogin} onBack={onLogoClick} />
            )
          }
        />

        {/* Protected Routes with Layout */}
        <Route element={<ProtectedRoute user={user} />}>
          <Route
            element={
              <MainLayout
                user={user}
                onLogout={onLogout}
                onLogoClick={onLogoClick}
                onProfileClick={onProfileClick}
                onConfigurationClick={onConfigurationClick}
              />
            }
          >
            <Route
              path={ROUTES.DASHBOARD}
              element={<Dashboard user={user!} />}
            />

            <Route
              path={ROUTES.SETUP}
              element={
                <SetupWizard
                  initialConfig={config}
                  onUpdate={onConfigUpdate}
                  onComplete={onConfigComplete}
                  onBack={onLogoClick}
                />
              }
            />

            <Route
              path={ROUTES.PROFILE}
              element={
                <Profile
                  user={user!}
                  config={config}
                  onUpdateUser={onUpdateUser}
                  onUpdateResume={onUpdateResume}
                  onBack={onLogoClick}
                />
              }
            />

            <Route
              path={ROUTES.SESSIONS}
              element={
                <SessionsHistory
                  onBack={onLogoClick}
                  onViewResult={onViewResult}
                />
              }
            />

            <Route
              path="/evaluation/:id"
              element={
                <EvaluationDashboard
                  interviewId={activeResult || ""}
                  onBack={onBackFromEvaluation}
                />
              }
            />

            {/* Admin Only Routes */}
            <Route element={<AdminRoute user={user} />}>
              <Route
                path={ROUTES.CONFIGURATION}
                element={<ConfigurationManagement onBack={onLogoClick} />}
              />
            </Route>
          </Route>

          {/* Interview Route without Layout */}
          <Route
            path="/interview/:id?"
            element={
              <InterviewRoom
                config={config}
                onFinish={onInterviewFinish}
                onExit={onLogoClick}
                resumeInterviewId={activeResult}
              />
            }
          />
        </Route>

        {/* 404 Route - Must be last */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};
