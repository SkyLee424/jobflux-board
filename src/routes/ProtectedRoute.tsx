import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { User } from "../shared/types";

interface ProtectedRouteProps {
  user: User | null;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ user }) => {
  const location = useLocation();

  if (!user) {
    // Save current path for redirect after login
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  return <Outlet />;
};
