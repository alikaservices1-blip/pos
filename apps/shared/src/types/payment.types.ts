export const PAYMENT_METHODS = ["CASH", "CARD", "QRIS", "TRANSFER", "E_WALLET"] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED" | "PARTIALLY_REFUNDED";

export type PaymentInput = {
  method: PaymentMethod;
  amount: number;
  reference?: string;
};
