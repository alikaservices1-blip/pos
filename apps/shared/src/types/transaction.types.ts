import type { PaymentInput } from "./payment.types";

export type TransactionStatus = "HOLD" | "COMPLETED" | "VOID" | "REFUNDED";

export type CheckoutStatus = Extract<TransactionStatus, "HOLD" | "COMPLETED">;

export type CheckoutItemInput = {
  productId: string;
  quantity: number;
  discountAmount?: number;
};

export type CheckoutPayload = {
  status: CheckoutStatus;
  customerId?: string;
  outletId?: string;
  globalDiscount: number;
  items: CheckoutItemInput[];
  payments: PaymentInput[];
};

export type OfflineTransaction = CheckoutPayload & {
  id: string;
  createdAt: string;
};
