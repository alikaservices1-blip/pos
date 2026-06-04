import { forwardRef } from "react";
import { formatCurrency } from "../../lib/utils";
import type { CartItem } from "../../stores/cart-store";

type ReceiptTransaction = {
  invoiceNumber?: string;
  createdAt?: string;
  cashier?: { name?: string };
  outlet?: { name?: string; address?: string | null };
  items?: { product?: { name?: string; sku?: string }; quantity: number; price: string | number; discountAmount?: string | number; total?: string | number }[];
  subtotal?: string | number;
  discountAmount?: string | number;
  taxAmount?: string | number;
  grandTotal?: string | number;
  paidAmount?: string | number;
  changeAmount?: string | number;
};

type ReceiptProps = {
  transaction?: ReceiptTransaction | null;
  draftItems?: CartItem[];
  draftTotal?: number;
};

export const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(({ transaction, draftItems = [], draftTotal = 0 }, ref) => {
  const items = transaction?.items ?? draftItems.map((item) => ({ product: { name: item.name, sku: item.sku }, quantity: item.quantity, price: item.price, discountAmount: item.discountAmount, total: item.price * item.quantity - item.discountAmount }));
  const grandTotal = Number(transaction?.grandTotal ?? draftTotal);

  return (
    <div ref={ref} className="receipt-print hidden bg-white p-4 text-black print:block">
      <div className="text-center">
        <h2 className="text-sm font-bold">{transaction?.outlet?.name ?? "ALIKA POS"}</h2>
        <p className="text-[10px]">{transaction?.outlet?.address ?? "Retail Operations"}</p>
      </div>
      <div className="my-3 border-y border-dashed border-black py-2 text-[10px]">
        <p>Invoice: {transaction?.invoiceNumber ?? "DRAFT"}</p>
        <p>Date: {transaction?.createdAt ? new Date(transaction.createdAt).toLocaleString("id-ID") : new Date().toLocaleString("id-ID")}</p>
        <p>Cashier: {transaction?.cashier?.name ?? "-"}</p>
      </div>
      <div className="space-y-1">
        {items.map((item, index) => (
          <div key={`${item.product?.sku}-${index}`} className="text-[11px]">
            <p className="font-semibold">{item.product?.name}</p>
            <div className="flex justify-between">
              <span>{item.quantity} x {formatCurrency(item.price)}</span>
              <span>{formatCurrency(item.total ?? Number(item.price) * item.quantity)}</span>
            </div>
            {Number(item.discountAmount ?? 0) > 0 ? <p>Disc -{formatCurrency(item.discountAmount ?? 0)}</p> : null}
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1 border-t border-dashed border-black pt-2 text-[11px]">
        <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(transaction?.subtotal ?? grandTotal)}</span></div>
        <div className="flex justify-between"><span>Discount</span><span>{formatCurrency(transaction?.discountAmount ?? 0)}</span></div>
        <div className="flex justify-between"><span>Tax</span><span>{formatCurrency(transaction?.taxAmount ?? 0)}</span></div>
        <div className="flex justify-between text-sm font-bold"><span>Total</span><span>{formatCurrency(grandTotal)}</span></div>
        <div className="flex justify-between"><span>Paid</span><span>{formatCurrency(transaction?.paidAmount ?? grandTotal)}</span></div>
        <div className="flex justify-between"><span>Change</span><span>{formatCurrency(transaction?.changeAmount ?? 0)}</span></div>
      </div>
      <p className="mt-4 text-center text-[10px]">Thank you for shopping.</p>
    </div>
  );
});

Receipt.displayName = "Receipt";
