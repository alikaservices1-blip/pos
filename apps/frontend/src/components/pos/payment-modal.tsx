import { CreditCard, Plus, Printer, Trash2, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Modal } from "../ui/modal";
import { formatCurrency } from "../../lib/utils";
import { transactionService } from "../../services/transaction-service";
import { calculateCartTotals, type CartPayment, type PaymentMethod, useCartStore } from "../../stores/cart-store";
import { useToast } from "../ui/toast";

type PaymentModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCompleted: (transaction: unknown) => void;
};

const methods: { value: PaymentMethod; label: string }[] = [
  { value: "CASH", label: "Cash" },
  { value: "QRIS", label: "QRIS" },
  { value: "CARD", label: "Card" },
  { value: "TRANSFER", label: "Transfer" },
  { value: "E_WALLET", label: "E-Wallet" }
];

export const PaymentModal = ({ open, onOpenChange, onCompleted }: PaymentModalProps) => {
  const { items, payments, globalDiscount, addPayment: addCartPayment, removePayment, clear } = useCartStore(
    useShallow((state) => ({
      items: state.items,
      payments: state.payments,
      globalDiscount: state.globalDiscount,
      addPayment: state.addPayment,
      removePayment: state.removePayment,
      clear: state.clear
    }))
  );
  const toast = useToast();
  const totals = useMemo(() => calculateCartTotals(items, globalDiscount, payments), [globalDiscount, items, payments]);
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [amount, setAmount] = useState<number>(0);
  const [reference, setReference] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addPayment = () => {
    const nextAmount = amount || totals.dueAmount;
    if (!nextAmount) return;
    addCartPayment({ method, amount: nextAmount, reference: reference || undefined });
    setAmount(Math.max(0, totals.dueAmount - nextAmount));
    setReference("");
  };

  const checkout = async () => {
    const nextTotals = calculateCartTotals(items, globalDiscount, payments);
    const checkoutPayments: CartPayment[] = payments.length
      ? payments
      : [{ id: crypto.randomUUID(), method, amount: amount || nextTotals.grandTotal, reference: reference || undefined }];

    setIsSubmitting(true);
    try {
      const transaction = await transactionService.checkout({
        status: "COMPLETED",
        globalDiscount,
        items: items.map((item) => ({ id: item.id, quantity: item.quantity, discountAmount: item.discountAmount })),
        payments: checkoutPayments.map(({ method, amount, reference }) => ({ method, amount, reference }))
      });
      toast.show({ title: "Payment completed", description: "Receipt is ready to print.", type: "success" });
      onCompleted(transaction);
      clear();
      onOpenChange(false);
    } catch {
      transactionService.saveOffline({
        status: "COMPLETED",
        globalDiscount,
        items: items.map((item) => ({ id: item.id, quantity: item.quantity, discountAmount: item.discountAmount })),
        payments: checkoutPayments.map(({ method, amount, reference }) => ({ method, amount, reference }))
      });
      toast.show({ title: "Saved offline", description: "Transaction will need sync when API is reachable.", type: "info" });
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal title="Payment" description="Split tender, references, and real-time change calculation." open={open} onOpenChange={onOpenChange} className="w-[min(680px,calc(100vw-2rem))]">
      <div className="grid gap-5 md:grid-cols-[1fr_260px]">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {methods.map((item) => (
              <button
                key={item.value}
                className={`rounded-md border px-3 py-2 text-sm font-medium ${method === item.value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                onClick={() => setMethod(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <Input type="number" min={0} value={amount === 0 ? "" : amount} placeholder="Payment amount (Rp)" onChange={(event) => setAmount(Number(event.target.value) || 0)} />
          <Input value={reference} placeholder="Reference number optional" onChange={(event) => setReference(event.target.value)} />
          <Button variant="secondary" className="w-full" onClick={addPayment}>
            <Plus className="h-4 w-4" />
            Add Payment
          </Button>

          <div className="space-y-2">
            {payments.map((payment) => (
              <div key={payment.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <span className="inline-flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary" />
                  {payment.method}
                </span>
                <div className="flex items-center gap-2">
                  <strong>{formatCurrency(payment.amount)}</strong>
                  <button onClick={() => removePayment(payment.id)} aria-label="Remove payment">
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border bg-background p-4">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(totals.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>-{formatCurrency(totals.discountTotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>{formatCurrency(totals.taxAmount)}</span></div>
            <div className="border-t pt-3">
              <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{formatCurrency(totals.grandTotal)}</span></div>
            </div>
            <div className="flex justify-between"><span className="text-muted-foreground">Paid</span><span>{formatCurrency(totals.paidAmount || amount)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Due</span><span>{formatCurrency(Math.max(0, totals.grandTotal - (totals.paidAmount || amount)))}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Change</span><span>{formatCurrency(Math.max(0, (totals.paidAmount || amount) - totals.grandTotal))}</span></div>
          </div>
          <Button className="mt-5 w-full" onClick={checkout} disabled={isSubmitting || !items.length || (totals.paidAmount || amount) < totals.grandTotal}>
            {navigator.onLine ? <Printer className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
            Complete Sale
          </Button>
        </div>
      </div>
    </Modal>
  );
};
