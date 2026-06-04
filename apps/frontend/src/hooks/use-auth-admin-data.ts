import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authAdminApi, authAdminQueryKeys, type OperatorPayload } from "../services/auth-admin-api";

export const useOperatorUsers = (search = "") =>
  useQuery({
    queryKey: authAdminQueryKeys.users(search),
    queryFn: ({ signal }) => authAdminApi.users(search, signal),
    placeholderData: keepPreviousData
  });

export const useCreateOperatorUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["auth-admin", "users", "create"],
    mutationFn: (payload: OperatorPayload) => authAdminApi.createUser(payload),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: authAdminQueryKeys.all });
    }
  });
};

export const useUpdateOperatorUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["auth-admin", "users", "update"],
    mutationFn: ({ id, payload }: { id: string; payload: Partial<OperatorPayload> }) => authAdminApi.updateUser(id, payload),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: authAdminQueryKeys.all });
    }
  });
};

export const useDeleteOperatorUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["auth-admin", "users", "delete"],
    mutationFn: (id: string) => authAdminApi.removeUser(id),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: authAdminQueryKeys.all });
    }
  });
};

export const useActiveSessions = () =>
  useQuery({
    queryKey: authAdminQueryKeys.sessions(),
    queryFn: ({ signal }) => authAdminApi.sessions(signal)
  });

export const useOperatorStatus = () =>
  useQuery({
    queryKey: authAdminQueryKeys.operatorStatus(),
    queryFn: ({ signal }) => authAdminApi.operatorStatus(signal),
    refetchInterval: 30_000
  });

export const useRevokeSession = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["auth-admin", "sessions", "revoke"],
    mutationFn: (id: string) => authAdminApi.revokeSession(id),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: authAdminQueryKeys.sessions() });
    }
  });
};
