import type { PaymentInput, PosCartItem, PosCartTotals } from "../types";

export const clampMoney = (value: number) => Math.max(0, Number.isFinite(value) ? value : 0);

export const calculateCartTotals = (
  items: PosCartItem[],
  globalDiscount: number,
  payments: PaymentInput[] = []
): PosCartTotals => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemDiscount = items.reduce((sum, item) => sum + item.discountAmount, 0);
  const normalizedGlobalDiscount = clampMoney(globalDiscount);
  const discountTotal = itemDiscount + normalizedGlobalDiscount;
  const taxableAmount = Math.max(0, subtotal - discountTotal);
  const taxAmount = items.reduce((sum, item) => {
    const lineGross = item.price * item.quantity;
    const lineTaxable = Math.max(0, lineGross - item.discountAmount);
    return sum + (lineTaxable * item.taxRate) / 100;
  }, 0);
  const grandTotal = Math.max(0, taxableAmount + taxAmount);
  const paidAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);

  return {
    subtotal,
    itemDiscount,
    globalDiscount: normalizedGlobalDiscount,
    discountTotal,
    taxableAmount,
    taxAmount,
    grandTotal,
    paidAmount,
    changeAmount: Math.max(0, paidAmount - grandTotal),
    dueAmount: Math.max(0, grandTotal - paidAmount)
  };
};
