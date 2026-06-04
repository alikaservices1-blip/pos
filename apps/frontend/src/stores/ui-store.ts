import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createSelectors } from "./store-utils";

type UiState = {
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
};

const uiStore = create<UiState>()(
  persist(
    (set, get) => ({
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      setMobileSidebarOpen: (open) => set((state) => (state.mobileSidebarOpen === open ? state : { mobileSidebarOpen: open })),
      toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed })
    }),
    {
      name: "pos-ui",
      partialize: (state) => ({ sidebarCollapsed: state.sidebarCollapsed })
    }
  )
);

export const useUiStore = createSelectors(uiStore);

export const uiSelectors = {
  sidebar: (state: UiState) => ({
    sidebarCollapsed: state.sidebarCollapsed,
    mobileSidebarOpen: state.mobileSidebarOpen
  })
};
