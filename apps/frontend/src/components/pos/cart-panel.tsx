import { Pause, ReceiptText, RotateCcw, Trash2, X } from "lucide-react";
import { memo, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { formatCurrency } from "../../lib/utils";
import { calculateCartTotals, useCartStore, type CartItem } from "../../stores/cart-store";

type CartPanelProps = {
  onPay: () => void;
  onHold: () => void;
  onRecall: () => void;
};

type CartLineProps = {
  item: CartItem;
  onRemove: (id: string) => void;
  onQuantityChange: (id: string, quantity: number) => void;
  onDiscountChange: (id: string, value: number) => void;
};

const CartLine = memo(({ item, onRemove, onQuantityChange, onDiscountChange }: CartLineProps) => (
  <div className="rounded-md border bg-background p-3">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{item.name}</p>
        <p className="text-xs text-muted-foreground">{item.sku} {item.stock !== undefined ? `- Stock ${item.stock}` : ""}</p>
      </div>
      <Button variant="ghost" size="icon" onClick={() => onRemove(item.id)} aria-label={`Remove ${item.name}`}>
        <X className="h-4 w-4" />
      </Button>
    </div>
    <div className="mt-3 grid grid-cols-[104px_1fr] gap-2">
      <div className="flex items-center rounded-md border">
        <button className="h-9 w-9 text-sm font-bold" onClick={() => onQuantityChange(item.id, item.quantity - 1)}>-</button>
        <span className="flex-1 text-center text-sm">{item.quantity}</span>
        <button className="h-9 w-9 text-sm font-bold" onClick={() => onQuantityChange(item.id, item.quantity + 1)}>+</button>
      </div>
      <Input
        type="number"
        min={0}
        value={item.discountAmount || ""}
        placeholder="Line discount"
        onChange={(event) => onDiscountChange(item.id, Number(event.target.value))}
      />
    </div>
    <div className="mt-3 flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{formatCurrency(item.price)} x {item.quantity}</span>
      <strong>{formatCurrency(item.price * item.quantity - item.discountAmount)}</strong>
    </div>
  </div>
));

export const CartPanel = memo(({ onPay, onHold, onRecall }: CartPanelProps) => {
  const { items, payments, globalDiscount, clear, removeItem, updateQuantity, setItemDiscount, setGlobalDiscount } = useCartStore(
    useShallow((state) => ({
      items: state.items,
      payments: state.payments,
      globalDiscount: state.globalDiscount,
      clear: state.clear,
      removeItem: state.removeItem,
      updateQuantity: state.updateQuantity,
      setItemDiscount: state.setItemDiscount,
      setGlobalDiscount: state.setGlobalDiscount
    }))
  );
  const totals = useMemo(() => calculateCartTotals(items, globalDiscount, payments), [globalDiscount, items, payments]);

  return (
    <Card className="flex h-[calc(100vh-100px)] flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b p-4">
        <div>
          <p className="font-semibold">Current Sale</p>
          <p className="text-xs text-muted-foreground">{items.length} item lines</p>
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={onRecall} aria-label="Recall held transaction">
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={clear} aria-label="Clear cart">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-auto p-4">
        {items.length ? (
          items.map((item) => <CartLine key={item.id} item={item} onRemove={removeItem} onQuantityChange={updateQuantity} onDiscountChange={setItemDiscount} />)
        ) : (
          <div className="flex h-full min-h-56 items-center justify-center rounded-lg border border-dashed text-center text-sm text-muted-foreground">
            Scan barcode or select products to start a sale.
          </div>
        )}
      </div>

      <div className="space-y-3 border-t p-4">
        <Input type="number" min={0} placeholder="Global discount" value={globalDiscount || ""} onChange={(event) => setGlobalDiscount(Number(event.target.value))} />
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(totals.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>-{formatCurrency(totals.discountTotal)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>{formatCurrency(totals.taxAmount)}</span></div>
          <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{formatCurrency(totals.grandTotal)}</span></div>
          {payments.length ? <div className="flex justify-between"><span className="text-muted-foreground">Paid</span><span>{formatCurrency(totals.paidAmount)}</span></div> : null}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={onHold} disabled={!items.length}>
            <Pause className="h-4 w-4" />
            Hold
          </Button>
          <Button onClick={onPay} disabled={!items.length}>
            <ReceiptText className="h-4 w-4" />
            Pay
          </Button>
        </div>
      </div>
    </Card>
  );
});
