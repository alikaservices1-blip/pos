import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createSelectors } from "./store-utils";

type ThemeState = {
  dark: boolean;
  toggle: () => void;
  sync: () => void;
};

const themeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      dark: false,
      toggle: () => {
        set({ dark: !get().dark });
        get().sync();
      },
      sync: () => document.documentElement.classList.toggle("dark", get().dark)
    }),
    { name: "pos-theme", onRehydrateStorage: () => (state) => setTimeout(() => state?.sync()) }
  )
);

export const useThemeStore = createSelectors(themeStore);

export const themeSelectors = {
  theme: (state: ThemeState) => ({ dark: state.dark, toggle: state.toggle })
};
