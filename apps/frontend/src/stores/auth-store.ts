import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "../services/api";
import { useSessionStore } from "./session-store";
import { createSelectors } from "./store-utils";

type User = { id: string; name: string; email: string; role: string; outlet?: string; outletId?: string; permissions?: string[] };

type AuthState = {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setTokens: (accessToken: string, refreshToken: string) => void;
};

const authStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      refreshUser: async () => {
        if (!get().accessToken) return;
        const { data } = await api.get("/auth/me");
        set({ user: data });
      },
      login: async (email, password) => {
        const deviceName = useSessionStore.getState().deviceName;
        const { data } = await api.post("/auth/login", { email, password, deviceName });
        set({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken });
        useSessionStore.getState().touch();
      },
      logout: async () => {
        if (get().accessToken) await api.post("/auth/logout").catch(() => undefined);
        set({ user: null, accessToken: null, refreshToken: null });
        useSessionStore.getState().resetSession();
      },
      logoutAll: async () => {
        if (get().accessToken) await api.post("/auth/logout-all").catch(() => undefined);
        set({ user: null, accessToken: null, refreshToken: null });
        useSessionStore.getState().resetSession();
      }
    }),
    {
      name: "pos-auth",
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken
      })
    }
  )
);

export const useAuthStore = createSelectors(authStore);

export const authSelectors = {
  isAuthenticated: (state: AuthState) => Boolean(state.accessToken && state.user),
  permissions: (state: AuthState) => state.user?.permissions ?? [],
  outletId: (state: AuthState) => state.user?.outletId
};
