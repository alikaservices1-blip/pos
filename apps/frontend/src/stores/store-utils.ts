import type { StoreApi, UseBoundStore } from "zustand";

type WithSelectors<S> = S extends { getState: () => infer T }
  ? S & { use: { [K in keyof T]: () => T[K] } }
  : never;

export const createSelectors = <S extends UseBoundStore<StoreApi<object>>>(store: S) => {
  const nextStore = store as WithSelectors<typeof store>;
  nextStore.use = {} as WithSelectors<typeof store>["use"];

  for (const key of Object.keys(store.getState())) {
    (nextStore.use as Record<string, unknown>)[key] = () => store((state) => (state as Record<string, unknown>)[key]);
  }

  return nextStore;
};
