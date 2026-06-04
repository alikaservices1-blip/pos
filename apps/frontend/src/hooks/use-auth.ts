import { useMemo } from "react";
import { hasAnyPermission, hasPermission } from "../lib/permissions";
import { useAuthStore } from "../stores/auth-store";

export const useAuth = () => {
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const login = useAuthStore((state) => state.login);
  const logout = useAuthStore((state) => state.logout);

  return useMemo(
    () => ({
      user,
      accessToken,
      isAuthenticated: Boolean(accessToken),
      permissions: user?.permissions ?? [],
      hasPermission: (permission: string) => hasPermission(user?.permissions, permission),
      hasAnyPermission: (permissions: string[]) => hasAnyPermission(user?.permissions, permissions),
      hasRole: (...roles: string[]) => Boolean(user?.role && roles.includes(user.role)),
      login,
      logout
    }),
    [accessToken, login, logout, user]
  );
};
