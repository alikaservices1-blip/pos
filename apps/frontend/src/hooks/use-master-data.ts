import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { masterApi, masterQueryKeys, type MasterEntity, type MasterRecordMap } from "../services/master-api";

export const useMasterList = <T extends MasterEntity>(entity: T, search = "") =>
  useQuery({
    queryKey: masterQueryKeys.list(entity, search),
    queryFn: ({ signal }) => masterApi.list(entity, search, signal),
    placeholderData: keepPreviousData
  });

export const useCreateMaster = <T extends MasterEntity>(entity: T) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["master", entity, "create"],
    mutationFn: (payload: Partial<MasterRecordMap[T]>) => masterApi.create(entity, payload),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [...masterQueryKeys.all, entity] });
    }
  });
};

export const useUpdateMaster = <T extends MasterEntity>(entity: T) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["master", entity, "update"],
    mutationFn: ({ id, payload }: { id: string; payload: Partial<MasterRecordMap[T]> }) => masterApi.update(entity, id, payload),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [...masterQueryKeys.all, entity] });
    }
  });
};

export const useDeleteMaster = <T extends MasterEntity>(entity: T) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["master", entity, "delete"],
    mutationFn: (id: string) => masterApi.remove(entity, id),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [...masterQueryKeys.all, entity] });
    }
  });
};

export const useRolePermissions = (roleId?: string) =>
  useQuery({
    queryKey: roleId ? masterQueryKeys.rolePermissions(roleId) : [...masterQueryKeys.all, "roles", "empty-permissions"],
    queryFn: ({ signal }) => masterApi.rolePermissions(roleId!, signal),
    enabled: Boolean(roleId)
  });

export const useUpdateRolePermissions = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["master", "roles", "permissions", "update"],
    mutationFn: ({ roleId, permissionIds }: { roleId: string; permissionIds: string[] }) => masterApi.updateRolePermissions(roleId, permissionIds),
    onSettled: (_data, _error, variables) => {
      void queryClient.invalidateQueries({ queryKey: masterQueryKeys.list("roles") });
      void queryClient.invalidateQueries({ queryKey: masterQueryKeys.rolePermissions(variables.roleId) });
    }
  });
};
