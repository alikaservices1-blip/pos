import type { ReactNode } from "react";
import { useAuth } from "../../hooks/use-auth";

type PermissionGuardProps = {
  permission?: string;
  anyOf?: string[];
  role?: string | string[];
  fallback?: ReactNode;
  children: ReactNode;
};

export const PermissionGuard = ({ permission, anyOf, role, fallback = null, children }: PermissionGuardProps) => {
  const auth = useAuth();
  const roles = Array.isArray(role) ? role : role ? [role] : [];
  const allowedByPermission = permission ? auth.hasPermission(permission) : true;
  const allowedByAny = anyOf?.length ? auth.hasAnyPermission(anyOf) : true;
  const allowedByRole = roles.length ? auth.hasRole(...roles) : true;

  return allowedByPermission && allowedByAny && allowedByRole ? children : fallback;
};
