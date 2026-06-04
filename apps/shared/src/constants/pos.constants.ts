import { PAYMENT_METHODS } from "../types/payment.types";

export const POS_CONSTANTS = {
  defaultCurrency: "IDR",
  locale: "id-ID",
  maxCartItems: 500,
  maxDiscountPercent: 100,
  barcodeMinLength: 6,
  offlineStorageKey: "pos-offline-transactions",
  productCacheKey: "pos-product-cache",
  paymentMethods: PAYMENT_METHODS
} as const;
