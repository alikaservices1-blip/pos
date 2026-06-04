import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createSelectors } from "./store-utils";

type InventoryState = {
  outletId?: string;
  search: string;
  lowStockOnly: boolean;
  categoryId?: string;
  setOutletId: (outletId?: string) => void;
  setSearch: (search: string) => void;
  setLowStockOnly: (lowStockOnly: boolean) => void;
  setCategoryId: (categoryId?: string) => void;
  resetFilters: () => void;
};

const inventoryStore = create<InventoryState>()(
  persist(
    (set) => ({
      outletId: undefined,
      search: "",
      lowStockOnly: false,
      categoryId: undefined,
      setOutletId: (outletId) => set({ outletId }),
      setSearch: (search) => set({ search }),
      setLowStockOnly: (lowStockOnly) => set({ lowStockOnly }),
      setCategoryId: (categoryId) => set({ categoryId }),
      resetFilters: () => set({ outletId: undefined, search: "", lowStockOnly: false, categoryId: undefined })
    }),
    {
      name: "pos-inventory-ui",
      partialize: (state) => ({
        outletId: state.outletId,
        lowStockOnly: state.lowStockOnly,
        categoryId: state.categoryId
      })
    }
  )
);

export const useInventoryStore = createSelectors(inventoryStore);

export const inventorySelectors = {
  filters: (state: InventoryState) => ({
    outletId: state.outletId,
    search: state.search,
    lowStockOnly: state.lowStockOnly,
    categoryId: state.categoryId
  })
};
