import { Navigate, Outlet, useLocation } from "react-router-dom";
import { hasPermission } from "../lib/permissions";
import { useAuthStore } from "../stores/auth-store";
import { menuItems } from "./menu-access";

type ProtectedRouteProps = {
  permission?: string;
  role?: string | string[];
};

export const ProtectedRoute = ({ permission, role }: ProtectedRouteProps) => {
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();
  if (!accessToken) return <Navigate to="/login" replace />;

  const roles = Array.isArray(role) ? role : role ? [role] : [];
  const allowedByPermission = hasPermission(user?.permissions, permission);
  const allowedByRole = roles.length ? Boolean(user?.role && roles.includes(user.role)) : true;
  const firstAllowedPath = menuItems.find((item) =>
    hasPermission(user?.permissions, item.permission)
  )?.to;

  if (allowedByPermission && allowedByRole) return <Outlet />;
  if (firstAllowedPath && firstAllowedPath !== location.pathname) {
    return <Navigate to={firstAllowedPath} replace />;
  }

  return (
    <div className="rounded-md border bg-card p-6 text-sm text-muted-foreground">
      Tidak ada menu yang dapat diakses untuk role ini. Hubungi admin untuk
      mengatur hak akses.
    </div>
  );
};
