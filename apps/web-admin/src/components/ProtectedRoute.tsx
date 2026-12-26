import { Navigate, useLocation } from "react-router-dom";
import type { PublicUserDto } from "@scs/shared-types";

interface ProtectedRouteProps {
  user: PublicUserDto | null;
  children: React.ReactNode;
}

export function ProtectedRoute({ user, children }: ProtectedRouteProps) {
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
