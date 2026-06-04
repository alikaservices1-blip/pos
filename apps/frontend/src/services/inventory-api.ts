import { api } from "./api";
import type { Product } from "./product-api";
import type { Outlet } from "./master-api";

export type InventoryItem = {
  id: string;
  productId: string;
  outletId: string;
  quantity: number;
  reserved: number;
  updatedAt: string;
  product: Product;
  outlet: Outlet;
};

export type StockMovementType = "IN" | "OUT" | "SALE" | "ADJUSTMENT" | "TRANSFER";

export type StockMovementPayload = {
  productId: string;
  outletId: string;
  type: StockMovementType;
  quantity: number;
  reference?: string;
  notes?: string;
};

export const inventoryQueryKeys = {
  all: ["inventory"] as const,
  list: () => [...inventoryQueryKeys.all, "list"] as const
};

export const inventoryApi = {
  async list(signal?: AbortSignal) {
    const response = await api.get<InventoryItem[]>("/inventory", { signal });
    return response.data;
  },
  async move(payload: StockMovementPayload) {
    const response = await api.post("/inventory/movements", payload);
    return response.data;
  }
};
