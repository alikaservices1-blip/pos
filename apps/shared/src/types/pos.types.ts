import type { PaymentInput } from "./payment.types";

export type PosCartItem = {
  id: string;
  sku: string;
  barcode?: string | null;
  name: string;
  price: number;
  quantity: number;
  discountAmount: number;
  taxRate: number;
  stock?: number;
};

export type PosCartPayment = PaymentInput & {
  id: string;
};

export type PosCartTotals = {
  subtotal: number;
  itemDiscount: number;
  globalDiscount: number;
  discountTotal: number;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  changeAmount: number;
  dueAmount: number;
};
