import { calculateCartTotals, clampMoney, type PaymentMethod, type PosCartItem, type PosCartPayment, type PosCartTotals } from "@pos/shared";
import { create, type StateCreator } from "zustand";
import { persist } from "zustand/middleware";
import { createSelectors } from "./store-utils";

export type CartItem = PosCartItem;
export type CartPayment = PosCartPayment;

export type HeldTransaction = {
  id: string;
  label: string;
  items: CartItem[];
  globalDiscount: number;
  createdAt: string;
};
export type CartTotals = PosCartTotals;

type CartSlice = {
  items: CartItem[];
  payments: CartPayment[];
  globalDiscount: number;
  addItem: (item: Omit<CartItem, "quantity" | "discountAmount">) => void;
  updateQuantity: (id: string, quantity: number) => void;
  setItemDiscount: (id: string, value: number) => void;
  removeItem: (id: string) => void;
  clear: () => void;
  setGlobalDiscount: (value: number) => void;
  addPayment: (payment: Omit<CartPayment, "id">) => void;
  removePayment: (id: string) => void;
  clearPayments: () => void;
  getTotals: () => CartTotals;
};

type HeldTransactionSlice = {
  heldTransactions: HeldTransaction[];
  holdCurrent: (label?: string) => HeldTransaction | null;
  recallHeld: (id: string) => void;
  removeHeld: (id: string) => void;
};

type PosUiSlice = {
  activeRegisterId?: string;
  barcodeBuffer: string;
  setActiveRegisterId: (activeRegisterId?: string) => void;
  setBarcodeBuffer: (barcodeBuffer: string) => void;
};

export type PosState = CartSlice & HeldTransactionSlice & PosUiSlice;

const createCartSlice: StateCreator<PosState, [], [], CartSlice> = (set, get) => ({
  items: [],
  payments: [],
  globalDiscount: 0,
  addItem: (item) =>
    set((state) => {
      const existing = state.items.find((cartItem) => cartItem.id === item.id);
      if (existing) {
        return {
          items: state.items.map((cartItem) => (cartItem.id === item.id ? { ...cartItem, quantity: cartItem.quantity + 1 } : cartItem))
        };
      }
      return { items: [...state.items, { ...item, quantity: 1, discountAmount: 0 }] };
    }),
  updateQuantity: (id, quantity) =>
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? { ...item, quantity } : item)).filter((item) => item.quantity > 0)
    })),
  setItemDiscount: (id, value) =>
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? { ...item, discountAmount: clampMoney(value) } : item))
    })),
  removeItem: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
  clear: () => set({ items: [], payments: [], globalDiscount: 0 }),
  setGlobalDiscount: (globalDiscount) => set({ globalDiscount: clampMoney(globalDiscount) }),
  addPayment: (payment) =>
    set((state) => ({
      payments: [...state.payments, { ...payment, id: crypto.randomUUID(), amount: clampMoney(payment.amount) }]
    })),
  removePayment: (id) => set((state) => ({ payments: state.payments.filter((payment) => payment.id !== id) })),
  clearPayments: () => set({ payments: [] }),
  getTotals: () => calculateCartTotals(get().items, get().globalDiscount, get().payments)
});

const createHeldTransactionSlice: StateCreator<PosState, [], [], HeldTransactionSlice> = (set, get) => ({
  heldTransactions: [],
  holdCurrent: (label) => {
    const state = get();
    if (!state.items.length) return null;
    const held: HeldTransaction = {
      id: crypto.randomUUID(),
      label: label || `Hold ${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`,
      items: state.items,
      globalDiscount: state.globalDiscount,
      createdAt: new Date().toISOString()
    };
    set({ heldTransactions: [held, ...state.heldTransactions], items: [], payments: [], globalDiscount: 0 });
    return held;
  },
  recallHeld: (id) =>
    set((state) => {
      const held = state.heldTransactions.find((transaction) => transaction.id === id);
      if (!held) return state;
      return {
        items: held.items,
        globalDiscount: held.globalDiscount,
        payments: [],
        heldTransactions: state.heldTransactions.filter((transaction) => transaction.id !== id)
      };
    }),
  removeHeld: (id) => set((state) => ({ heldTransactions: state.heldTransactions.filter((transaction) => transaction.id !== id) }))
});

const createPosUiSlice: StateCreator<PosState, [], [], PosUiSlice> = (set) => ({
  activeRegisterId: undefined,
  barcodeBuffer: "",
  setActiveRegisterId: (activeRegisterId) => set({ activeRegisterId }),
  setBarcodeBuffer: (barcodeBuffer) => set({ barcodeBuffer })
});

const posStore = create<PosState>()(
  persist(
    (...args) => ({
      ...createCartSlice(...args),
      ...createHeldTransactionSlice(...args),
      ...createPosUiSlice(...args)
    }),
    {
      name: "pos-register",
      version: 2,
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...(persistedState as Partial<PosState>)
      }),
      partialize: (state) => ({
        items: state.items,
        payments: state.payments,
        globalDiscount: state.globalDiscount,
        heldTransactions: state.heldTransactions,
        activeRegisterId: state.activeRegisterId
      })
    }
  )
);

export const usePosStore = createSelectors(posStore);
export const useCartStore = usePosStore;
export { calculateCartTotals };
export type { PaymentMethod };

export const posSelectors = {
  cartItems: (state: PosState) => state.items,
  payments: (state: PosState) => state.payments,
  heldTransactions: (state: PosState) => state.heldTransactions,
  totals: (state: PosState) => calculateCartTotals(state.items, state.globalDiscount, state.payments),
  cartLineCount: (state: PosState) => state.items.length
};
