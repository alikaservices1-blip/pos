export const hasPermission = (
  userPermissions: string[] | undefined,
  permission?: string
) => {
  if (!permission) return true;
  const permissions = userPermissions ?? [];
  return permissions.includes("manage:all") || permissions.includes(permission);
};

export const hasAnyPermission = (
  userPermissions: string[] | undefined,
  permissions: string[]
) => permissions.some((permission) => hasPermission(userPermissions, permission));

