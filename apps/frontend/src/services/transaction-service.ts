import { API_ENDPOINTS, POS_CONSTANTS, type CheckoutItemInput, type CheckoutPayload, type OfflineTransaction } from "@pos/shared";
import { api } from "./api";
import type { CartItem, CartPayment } from "../stores/cart-store";

type CheckoutDraftItem = Pick<CartItem, "id" | "quantity" | "discountAmount">;
type CheckoutDraftPayload = Omit<CheckoutPayload, "items" | "payments"> & {
  items: CheckoutDraftItem[];
  payments: Omit<CartPayment, "id">[];
};

const normalizeCheckoutItems = (items: CheckoutDraftItem[] | CheckoutItemInput[]): CheckoutItemInput[] =>
  items.map((item) => ({
    productId: "productId" in item ? item.productId : item.id,
    quantity: item.quantity,
    discountAmount: item.discountAmount
  }));

const readOfflineTransactions = (): OfflineTransaction[] => {
  try {
    return JSON.parse(localStorage.getItem(POS_CONSTANTS.offlineStorageKey) ?? "[]") as OfflineTransaction[];
  } catch {
    return [];
  }
};

const writeOfflineTransactions = (transactions: OfflineTransaction[]) => {
  localStorage.setItem(POS_CONSTANTS.offlineStorageKey, JSON.stringify(transactions));
};

export const transactionService = {
  async checkout(payload: CheckoutDraftPayload | OfflineTransaction) {
    const { data } = await api.post(API_ENDPOINTS.transactions.checkout, {
      ...payload,
      items: normalizeCheckoutItems(payload.items)
    });
    return data;
  },

  saveOffline(payload: CheckoutDraftPayload) {
    const offlineTransaction: OfflineTransaction = {
      ...payload,
      items: normalizeCheckoutItems(payload.items),
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString()
    };
    writeOfflineTransactions([offlineTransaction, ...readOfflineTransactions()]);
    return offlineTransaction;
  },

  listOffline() {
    return readOfflineTransactions();
  },

  removeOffline(id: string) {
    writeOfflineTransactions(readOfflineTransactions().filter((transaction) => transaction.id !== id));
  },

  async syncOffline() {
    const pending = readOfflineTransactions();
    const synced: string[] = [];

    for (const transaction of pending) {
      await this.checkout(transaction);
      synced.push(transaction.id);
    }

    writeOfflineTransactions(pending.filter((transaction) => !synced.includes(transaction.id)));
    return synced.length;
  }
};
