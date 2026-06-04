import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createSelectors } from "./store-utils";

type SessionState = {
  deviceName: string;
  lastActiveAt: string | null;
  isHydrated: boolean;
  setHydrated: (isHydrated: boolean) => void;
  touch: () => void;
  setDeviceName: (deviceName: string) => void;
  resetSession: () => void;
};

const defaultDeviceName = () => `${navigator.platform || "Unknown device"} - ${navigator.userAgent.split(" ").slice(0, 2).join(" ")}`;

const sessionStore = create<SessionState>()(
  persist(
    (set) => ({
      deviceName: defaultDeviceName(),
      lastActiveAt: null,
      isHydrated: false,
      setHydrated: (isHydrated) => set({ isHydrated }),
      touch: () => set({ lastActiveAt: new Date().toISOString() }),
      setDeviceName: (deviceName) => set({ deviceName }),
      resetSession: () => set({ lastActiveAt: null })
    }),
    {
      name: "pos-session",
      partialize: (state) => ({ deviceName: state.deviceName, lastActiveAt: state.lastActiveAt }),
      onRehydrateStorage: () => (state) => state?.setHydrated(true)
    }
  )
);

export const useSessionStore = createSelectors(sessionStore);

export const sessionSelectors = {
  deviceName: (state: SessionState) => state.deviceName,
  lastActiveAt: (state: SessionState) => state.lastActiveAt,
  isHydrated: (state: SessionState) => state.isHydrated
};
