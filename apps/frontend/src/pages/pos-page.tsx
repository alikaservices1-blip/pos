import { Barcode, Clock, PackageSearch, RefreshCw, Search, Wifi, WifiOff } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import { useShallow } from "zustand/react/shallow";
import { CartPanel } from "../components/pos/cart-panel";
import { PaymentModal } from "../components/pos/payment-modal";
import { Receipt } from "../components/pos/receipt";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Modal } from "../components/ui/modal";
import { useToast } from "../components/ui/toast";
import { useKeyboardShortcuts } from "../hooks/use-keyboard-shortcuts";
import { type PosProduct, usePosProducts } from "../hooks/use-pos-products";
import { cn, formatCurrency } from "../lib/utils";
import { transactionService } from "../services/transaction-service";
import { calculateCartTotals, useCartStore, type CartItem, type HeldTransaction } from "../stores/cart-store";

const toCartItem = (product: PosProduct) => ({
  id: product.id,
  sku: product.sku,
  barcode: product.barcode,
  name: product.name,
  price: Number(product.sellingPrice),
  taxRate: Number(product.tax?.rate ?? 0),
  stock: product.inventories?.reduce((sum, item) => sum + item.quantity, 0) ?? 0
});

type ProductCardProps = {
  product: PosProduct;
  onAdd: (product: PosProduct) => void;
};

const ProductCard = memo(({ product, onAdd }: ProductCardProps) => {
  const stock = product.inventories?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <button onClick={() => onAdd(product)} className="rounded-lg border bg-card p-4 text-left transition hover:border-primary hover:shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{product.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">{product.sku}</p>
        </div>
        <Barcode className="h-4 w-4 shrink-0 text-muted-foreground" />
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <strong>{formatCurrency(product.sellingPrice)}</strong>
        <span className={stock <= 0 ? "text-destructive" : "text-muted-foreground"}>Stock {stock}</span>
      </div>
      <p className="mt-2 truncate text-xs text-muted-foreground">{product.category?.name ?? "Uncategorized"}</p>
    </button>
  );
});

type RecallListProps = {
  heldTransactions: HeldTransaction[];
  onRecall: (id: string) => void;
};

const RecallList = memo(({ heldTransactions, onRecall }: RecallListProps) => (
  <div className="space-y-3">
    {heldTransactions.length ? (
      heldTransactions.map((held) => (
        <div key={held.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{held.label}</p>
            <p className="text-xs text-muted-foreground">
              <Clock className="mr-1 inline h-3.5 w-3.5" />
              {new Date(held.createdAt).toLocaleString("id-ID")} - {held.items.length} lines
            </p>
          </div>
          <Button size="sm" onClick={() => onRecall(held.id)}>
            Recall
          </Button>
        </div>
      ))
    ) : (
      <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">No held transactions.</p>
    )}
  </div>
));

export const PosPage = () => {
  const { items, globalDiscount, heldTransactions, addItem, clear, holdCurrent, recallHeld } = useCartStore(
    useShallow((state) => ({
      items: state.items,
      globalDiscount: state.globalDiscount,
      heldTransactions: state.heldTransactions,
      addItem: state.addItem,
      clear: state.clear,
      holdCurrent: state.holdCurrent,
      recallHeld: state.recallHeld
    }))
  );
  const toast = useToast();
  const searchRef = useRef<HTMLInputElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const { filteredProducts, exactBarcodeProduct, query, setQuery, isLoading, isOffline, refresh } = usePosProducts();
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [recallOpen, setRecallOpen] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<unknown>(null);
  const [offlineCount, setOfflineCount] = useState(() => transactionService.listOffline().length);
  const totals = useMemo(() => calculateCartTotals(items, globalDiscount, []), [globalDiscount, items]);
  const print = useReactToPrint({ contentRef: receiptRef });

  const addProduct = useCallback(
    (product: PosProduct) => {
      addItem(toCartItem(product));
      toast.show({ title: "Added to cart", description: product.name, type: "success" });
    },
    [addItem, toast]
  );

  const holdTransaction = useCallback(() => {
    const held = holdCurrent();
    if (held) toast.show({ title: "Transaction held", description: held.label, type: "info" });
  }, [holdCurrent, toast]);

  const clearCart = useCallback(() => {
    if (items.length) clear();
  }, [clear, items.length]);

  useKeyboardShortcuts({
    focusSearch: () => searchRef.current?.focus(),
    openPayment: () => items.length && setPaymentOpen(true),
    holdTransaction,
    clearCart,
    recallTransaction: () => setRecallOpen(true)
  });

  useEffect(() => {
    const normalized = query.trim();
    if (normalized.length >= 6 && exactBarcodeProduct) {
      addProduct(exactBarcodeProduct);
      setQuery("");
    }
  }, [addProduct, exactBarcodeProduct, query, setQuery]);

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (exactBarcodeProduct) {
        addProduct(exactBarcodeProduct);
        setQuery("");
      } else if (filteredProducts[0]) {
        addProduct(filteredProducts[0]);
      }
    }
  };

  const handleCompleted = (transaction: unknown) => {
    setLastTransaction(transaction);
    window.setTimeout(() => print(), 80);
  };

  const syncOffline = async () => {
    try {
      const synced = await transactionService.syncOffline();
      setOfflineCount(transactionService.listOffline().length);
      toast.show({ title: "Offline sync complete", description: `${synced} transaction(s) synced.`, type: "success" });
    } catch {
      toast.show({ title: "Sync failed", description: "API is still unreachable.", type: "error" });
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_430px]">
      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Cashier POS</h1>
            <p className="text-sm text-muted-foreground">Search, scan, hold, recall, split payment, and print receipts.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={cn("inline-flex h-8 items-center gap-2 rounded-md border px-3 font-medium", isOffline ? "text-destructive" : "text-primary")}>
              {isOffline ? <WifiOff className="h-4 w-4" /> : <Wifi className="h-4 w-4" />}
              {isOffline ? "Offline cache" : "Online"}
            </span>
            {offlineCount ? (
              <Button variant="outline" size="sm" onClick={syncOffline}>
                <RefreshCw className="h-4 w-4" />
                Sync {offlineCount}
              </Button>
            ) : null}
          </div>
        </div>

        <Card className="p-4">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchRef}
                autoFocus
                className="pl-9"
                placeholder="Scan barcode or search product by SKU/name"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleSearchKeyDown}
              />
            </div>
            <Button variant="secondary" onClick={() => void refresh()}>
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="rounded-md bg-muted px-2 py-1">F2 Search</span>
            <span className="rounded-md bg-muted px-2 py-1">F4 Hold</span>
            <span className="rounded-md bg-muted px-2 py-1">F8 Pay</span>
            <span className="rounded-md bg-muted px-2 py-1">F9 Recall</span>
          </div>
        </Card>

        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
          {isLoading && !filteredProducts.length
            ? Array.from({ length: 8 }).map((_, index) => <div key={index} className="h-36 animate-pulse rounded-lg border bg-muted" />)
            : filteredProducts.map((product) => <ProductCard key={product.id} product={product} onAdd={addProduct} />)}
        </div>

        {!filteredProducts.length && !isLoading ? (
          <Card className="flex min-h-48 items-center justify-center p-6 text-center text-sm text-muted-foreground">
            <div>
              <PackageSearch className="mx-auto h-8 w-8" />
              <p className="mt-2 font-medium text-foreground">No product found</p>
              <p>Try another keyword or refresh the offline cache.</p>
            </div>
          </Card>
        ) : null}
      </section>

      <aside className="xl:sticky xl:top-20 xl:self-start">
        <CartPanel onPay={() => setPaymentOpen(true)} onHold={holdTransaction} onRecall={() => setRecallOpen(true)} />
      </aside>

      <PaymentModal open={paymentOpen} onOpenChange={setPaymentOpen} onCompleted={handleCompleted} />

      <Modal title="Recall Transaction" description="Continue a held sale from this register." open={recallOpen} onOpenChange={setRecallOpen}>
        <RecallList
          heldTransactions={heldTransactions}
          onRecall={(id) => {
            recallHeld(id);
            setRecallOpen(false);
          }}
        />
      </Modal>

      <Receipt ref={receiptRef} transaction={lastTransaction as never} draftItems={items as CartItem[]} draftTotal={totals.grandTotal} />
    </div>
  );
};
