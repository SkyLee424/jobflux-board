import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { User } from "../shared/types";

interface AdminRouteProps {
  user: User | null;
}

export const AdminRoute: React.FC<AdminRouteProps> = ({ user }) => {
  if (!user?.is_admin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};
