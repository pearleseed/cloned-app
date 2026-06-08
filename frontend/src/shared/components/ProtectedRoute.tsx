import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/shared/contexts/AuthContext";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  requireProject?: boolean;
}

export const ProtectedRoute = ({ requireProject = false }: ProtectedRouteProps) => {
  const { isAuthenticated, isLoading, currentProjectId } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireProject && !currentProjectId) {
    return <Navigate to="/select-project" replace />;
  }

  return <Outlet />;
};
