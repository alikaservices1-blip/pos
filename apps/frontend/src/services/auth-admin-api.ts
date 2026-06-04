import { api } from "./api";

export type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export type OperatorUser = {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  roleId: string;
  outletId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  role?: { id: string; name: string } | null;
  outlet?: { id: string; name: string } | null;
  sessions?: { id: string }[];
};

export type OperatorPayload = {
  name: string;
  email: string;
  password?: string;
  roleId: string;
  outletId?: string | null;
  status?: UserStatus;
};

export type ActiveSession = {
  id: string;
  deviceId?: string | null;
  deviceName?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  lastUsedAt: string;
  expiresAt: string;
  revokedAt?: string | null;
  revokedReason?: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    status: UserStatus;
    role?: { id: string; name: string } | null;
    outlet?: { id: string; name: string } | null;
  };
};

export type OperatorMonitorRow = {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  role?: { id: string; name: string } | null;
  outlet?: { id: string; code?: string; name: string } | null;
  outletId?: string | null;
  isOnline: boolean;
  isOnDuty: boolean;
  activeSessionCount: number;
  lastActiveAt?: string | null;
  currentSession?: {
    id: string;
    deviceName?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    lastUsedAt: string;
    expiresAt: string;
    createdAt: string;
  } | null;
};

export type OperatorMonitorResponse = {
  summary: {
    totalUsers: number;
    activeUsers: number;
    onlineUsers: number;
    onDutyUsers: number;
    outletCount: number;
  };
  operators: OperatorMonitorRow[];
};

export const authAdminQueryKeys = {
  all: ["auth-admin"] as const,
  users: (search = "") => [...authAdminQueryKeys.all, "users", { search }] as const,
  sessions: () => [...authAdminQueryKeys.all, "sessions"] as const,
  operatorStatus: () => [...authAdminQueryKeys.all, "operator-status"] as const
};

export const authAdminApi = {
  async users(search = "", signal?: AbortSignal) {
    const response = await api.get<OperatorUser[]>("/auth/admin/users", { params: { search }, signal });
    return response.data;
  },
  async createUser(payload: OperatorPayload) {
    const response = await api.post<OperatorUser>("/auth/register", payload);
    return response.data;
  },
  async updateUser(id: string, payload: Partial<OperatorPayload>) {
    const response = await api.put<OperatorUser>(`/auth/admin/users/${id}`, payload);
    return response.data;
  },
  async removeUser(id: string) {
    const response = await api.delete<OperatorUser>(`/auth/admin/users/${id}`);
    return response.data;
  },
  async sessions(signal?: AbortSignal) {
    const response = await api.get<ActiveSession[]>("/auth/admin/sessions", { signal });
    return response.data;
  },
  async operatorStatus(signal?: AbortSignal) {
    const response = await api.get<OperatorMonitorResponse>("/auth/admin/operator-status", { signal });
    return response.data;
  },
  async revokeSession(id: string) {
    const response = await api.post(`/auth/admin/sessions/${id}/revoke`);
    return response.data;
  }
};
