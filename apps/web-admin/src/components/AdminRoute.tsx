import { Navigate } from "react-router-dom";
import type { PublicUserDto } from "@scs/shared-types";

interface AdminRouteProps {
  user: PublicUserDto | null;
  children: React.ReactNode;
}

export function AdminRoute({ user, children }: AdminRouteProps) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    return (
      <div className="forbidden-state" role="alert" aria-live="polite">
        <div>
          <h3>Access Denied</h3>
          <p>This area is restricted to administrators only.</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
