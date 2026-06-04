import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Boxes, RefreshCcw, Search, SlidersHorizontal } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { DataTable } from "../components/ui/data-table";
import { Input } from "../components/ui/input";
import { Modal } from "../components/ui/modal";
import { useToast } from "../components/ui/toast";
import { useInventory, useMoveStock } from "../hooks/use-inventory-data";
import { useMasterList } from "../hooks/use-master-data";
import { useProducts } from "../hooks/use-product-data";
import { formatCurrency } from "../lib/utils";
import type { InventoryItem, StockMovementType } from "../services/inventory-api";

const movementTypes: Array<{ label: string; value: StockMovementType }> = [
  { label: "Stock Masuk", value: "IN" },
  { label: "Stock Keluar", value: "OUT" },
  { label: "Adjustment", value: "ADJUSTMENT" },
  { label: "Transfer", value: "TRANSFER" }
];

export const InventoryPage = () => {
  const [search, setSearch] = useState("");
  const [openMovement, setOpenMovement] = useState(false);
  const [movement, setMovement] = useState({ productId: "", outletId: "", type: "IN" as StockMovementType, quantity: 1, reference: "", notes: "" });
  const inventoryQuery = useInventory();
  const productsQuery = useProducts("");
  const outletsQuery = useMasterList("outlets");
  const moveStock = useMoveStock();
  const toast = useToast();

  const inventory = inventoryQuery.data ?? [];
  const filteredInventory = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return inventory;

    return inventory.filter((item) =>
      [item.product?.sku, item.product?.barcode, item.product?.name, item.outlet?.name].some((value) => value?.toLowerCase().includes(keyword))
    );
  }, [inventory, search]);

  const stats = useMemo(() => {
    const totalQty = inventory.reduce((sum, item) => sum + item.quantity, 0);
    const lowStock = inventory.filter((item) => item.quantity <= Number(item.product?.minimumStock ?? 0)).length;
    const stockValue = inventory.reduce((sum, item) => sum + item.quantity * Number(item.product?.costPrice ?? 0), 0);
    const outlets = new Set(inventory.map((item) => item.outletId)).size;

    return [
      { label: "Total Stock", value: String(totalQty), icon: Boxes },
      { label: "Low Stock", value: String(lowStock), icon: AlertTriangle },
      { label: "Nilai Persediaan", value: formatCurrency(stockValue), icon: ArrowUpFromLine },
      { label: "Outlet Aktif", value: String(outlets), icon: ArrowDownToLine }
    ];
  }, [inventory]);

  const columns = useMemo(
    () => [
      { header: "SKU", cell: (row: InventoryItem) => row.product?.sku ?? "-" },
      { header: "Produk", cell: (row: InventoryItem) => <span className="font-medium">{row.product?.name ?? "-"}</span> },
      { header: "Outlet", cell: (row: InventoryItem) => row.outlet?.name ?? "-" },
      { header: "Stock", cell: (row: InventoryItem) => row.quantity, className: "font-semibold" },
      { header: "Reserved", cell: (row: InventoryItem) => row.reserved ?? 0 },
      { header: "Minimum", cell: (row: InventoryItem) => row.product?.minimumStock ?? 0 },
      {
        header: "Status",
        cell: (row: InventoryItem) => {
          const isLow = row.quantity <= Number(row.product?.minimumStock ?? 0);
          return <span className={`rounded-md px-2 py-1 text-xs font-semibold ${isLow ? "bg-red-500/10 text-red-300" : "bg-primary/10 text-primary"}`}>{isLow ? "LOW" : "OK"}</span>;
        }
      }
    ],
    []
  );

  const submitMovement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await moveStock.mutateAsync({
      productId: movement.productId,
      outletId: movement.outletId,
      type: movement.type,
      quantity: Number(movement.quantity),
      reference: movement.reference || undefined,
      notes: movement.notes || undefined
    });
    setOpenMovement(false);
    setMovement((current) => ({ ...current, quantity: 1, reference: "", notes: "" }));
    toast.show({ title: "Mutasi stock tersimpan", type: "success" });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inventory Control</h1>
          <p className="text-sm text-muted-foreground">Pantau saldo persediaan, minimum stock, reserved stock, dan mutasi antar outlet.</p>
        </div>
        <Button onClick={() => setOpenMovement(true)}>
          <SlidersHorizontal className="h-4 w-4" />Mutasi Stock
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <Card key={item.label} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">{item.label}</p>
                <p className="mt-2 truncate text-2xl font-bold">{item.value}</p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <item.icon className="h-5 w-5" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="flex gap-2">
        <Input placeholder="Cari SKU, barcode, produk, atau outlet" value={search} onChange={(event) => setSearch(event.target.value)} />
        <Button variant="secondary" onClick={() => void inventoryQuery.refetch()} disabled={inventoryQuery.isFetching} aria-label="Refresh inventory">
          {inventoryQuery.isFetching ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
        </Button>
      </div>

      <DataTable data={filteredInventory} columns={columns} getRowKey={(row) => row.id} isLoading={inventoryQuery.isLoading} empty="Belum ada data inventory" />

      <Modal title="Mutasi Stock" description="Catat stock masuk, keluar, koreksi, atau transfer outlet." open={openMovement} onOpenChange={setOpenMovement}>
        <form className="space-y-4" onSubmit={submitMovement}>
          <label className="block text-sm font-medium">
            Produk
            <select className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" required value={movement.productId} onChange={(event) => setMovement((current) => ({ ...current, productId: event.target.value }))}>
              <option value="">Pilih produk</option>
              {(productsQuery.data?.data ?? []).map((product) => (
                <option key={product.id} value={product.id}>{product.sku} - {product.name}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Outlet
            <select className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" required value={movement.outletId} onChange={(event) => setMovement((current) => ({ ...current, outletId: event.target.value }))}>
              <option value="">Pilih outlet</option>
              {(outletsQuery.data?.data ?? []).map((outlet) => (
                <option key={outlet.id} value={outlet.id}>{outlet.name}</option>
              ))}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Tipe
              <select className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" value={movement.type} onChange={(event) => setMovement((current) => ({ ...current, type: event.target.value as StockMovementType }))}>
                {movementTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Qty
              <Input className="mt-2" type="number" min={1} required value={movement.quantity} onChange={(event) => setMovement((current) => ({ ...current, quantity: Number(event.target.value) }))} />
            </label>
          </div>
          <Input placeholder="Referensi dokumen" value={movement.reference} onChange={(event) => setMovement((current) => ({ ...current, reference: event.target.value }))} />
          <Input placeholder="Catatan" value={movement.notes} onChange={(event) => setMovement((current) => ({ ...current, notes: event.target.value }))} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpenMovement(false)}>Batal</Button>
            <Button type="submit" disabled={moveStock.isPending}>{moveStock.isPending ? "Menyimpan..." : "Simpan"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
