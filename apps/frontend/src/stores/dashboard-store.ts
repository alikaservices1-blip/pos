import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createSelectors } from "./store-utils";

export type DashboardRange = 1 | 7 | 30;

type DashboardState = {
  rangeDays: DashboardRange;
  outletId?: string;
  realtimeEnabled: boolean;
  setRangeDays: (rangeDays: DashboardRange) => void;
  setOutletId: (outletId?: string) => void;
  setRealtimeEnabled: (realtimeEnabled: boolean) => void;
};

const dashboardStore = create<DashboardState>()(
  persist(
    (set) => ({
      rangeDays: 7,
      outletId: undefined,
      realtimeEnabled: true,
      setRangeDays: (rangeDays) => set({ rangeDays }),
      setOutletId: (outletId) => set({ outletId }),
      setRealtimeEnabled: (realtimeEnabled) => set({ realtimeEnabled })
    }),
    {
      name: "pos-dashboard-ui",
      partialize: (state) => ({
        rangeDays: state.rangeDays,
        outletId: state.outletId,
        realtimeEnabled: state.realtimeEnabled
      })
    }
  )
);

export const useDashboardStore = createSelectors(dashboardStore);

export const dashboardSelectors = {
  filters: (state: DashboardState) => ({ days: state.rangeDays, outletId: state.outletId }),
  rangeDays: (state: DashboardState) => state.rangeDays,
  realtimeEnabled: (state: DashboardState) => state.realtimeEnabled
};
