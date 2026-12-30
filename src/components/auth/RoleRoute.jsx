import React from "react";
import { Navigate, useLocation, Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { Spinner } from "../ui/Spinner";

export function RoleRoute({ allowedRoles = [], children }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-3">
        <Spinner size="lg" className="text-civic-primary" />
        <p className="text-sm text-slate-500">Verifying role permissions...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    const targetLogin = allowedRoles.includes("officer") || allowedRoles.includes("admin")
      ? "/officer/login"
      : "/login";
    return <Navigate to={targetLogin} state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children ? children : <Outlet />;
}

