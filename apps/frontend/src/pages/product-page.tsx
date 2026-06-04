import { Loader2, Pencil, Plus, RefreshCcw, Search, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { ProductForm } from "../components/products/product-form";
import type { ProductFormValues } from "../components/products/product-form-schema";
import { Button } from "../components/ui/button";
import { DataTable } from "../components/ui/data-table";
import { Input } from "../components/ui/input";
import { Modal } from "../components/ui/modal";
import { useToast } from "../components/ui/toast";
import { useDebouncedValue } from "../hooks/use-debounced-value";
import { useCreateProduct, useDeleteProduct, useProductMasters, useProducts, useUpdateProduct } from "../hooks/use-product-data";
import { normalizeError } from "../lib/app-error";
import { formatCurrency } from "../lib/utils";
import type { Product } from "../services/product-api";

export const ProductPage = () => {
  const [open, setOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const toast = useToast();
  const productsQuery = useProducts(debouncedSearch);
  const mastersQuery = useProductMasters();
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();
  const products = productsQuery.data?.data ?? [];
  const categories = mastersQuery.data?.categories ?? [];
  const units = mastersQuery.data?.units ?? [];
  const formError = useMemo(() => {
    const error = editingProduct ? updateMutation.error : createMutation.error;
    return error ? normalizeError(error, "api").userMessage : undefined;
  }, [createMutation.error, editingProduct, updateMutation.error]);

  const buildFormData = useCallback((values: ProductFormValues, options: { includeInitialStock: boolean }) => {
    const formData = new FormData();
    formData.append("sku", values.sku ?? "");
    if (values.barcode) formData.append("barcode", values.barcode);
    formData.append("name", values.name);
    if (values.description) formData.append("description", values.description);
    formData.append("categoryId", values.categoryId);
    formData.append("unitId", values.unitId);
    formData.append("costPrice", String(values.costPrice));
    formData.append("sellingPrice", String(values.sellingPrice));
    formData.append("minimumStock", String(values.minimumStock));
    formData.append("isActive", String(values.isActive));
    if (options.includeInitialStock) formData.append("initialStock", String(values.initialStock));
    if (values.image) formData.append("image", values.image);
    return formData;
  }, []);

  const startCreate = useCallback(() => {
    setEditingProduct(null);
    createMutation.reset();
    updateMutation.reset();
    setOpen(true);
  }, [createMutation, updateMutation]);

  const startEdit = useCallback(
    (product: Product) => {
      setEditingProduct(product);
      createMutation.reset();
      updateMutation.reset();
      setOpen(true);
    },
    [createMutation, updateMutation]
  );

  const closeModal = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) setEditingProduct(null);
      setOpen(nextOpen);
    },
    []
  );

  const remove = useCallback(
    async (product: Product) => {
      const confirmed = window.confirm(`Hapus produk "${product.name}"? Produk akan dinonaktifkan dari daftar POS.`);
      if (!confirmed) return;

      setDeletingProductId(product.id);
      try {
        await deleteMutation.mutateAsync(product.id);
        toast.show({ title: "Produk dihapus", type: "success" });
      } finally {
        setDeletingProductId(null);
      }
    },
    [deleteMutation, toast]
  );

  const columns = useMemo(
    () => [
      { header: "SKU", cell: (row: Product) => row.sku },
      { header: "Nama", cell: (row: Product) => row.name },
      { header: "Kategori", cell: (row: Product) => row.category?.name ?? "-" },
      { header: "Harga", cell: (row: Product) => formatCurrency(row.sellingPrice) },
      { header: "Stock", cell: (row: Product) => row.inventories?.reduce((sum, item) => sum + item.quantity, 0) ?? 0 },
      { header: "Min", cell: (row: Product) => row.minimumStock },
      {
        header: "Aksi",
        headerClassName: "w-28 text-right",
        className: "w-28",
        cell: (row: Product) => (
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="icon" aria-label={`Edit ${row.name}`} onClick={() => startEdit(row)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button type="button" variant="destructive" size="icon" aria-label={`Hapus ${row.name}`} disabled={deletingProductId === row.id} onClick={() => void remove(row)}>
              {deletingProductId === row.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            </Button>
          </div>
        )
      }
    ],
    [deletingProductId, remove, startEdit]
  );

  const create = useCallback(
    async (values: ProductFormValues, optimisticProduct: Product) => {
      const formData = buildFormData(values, { includeInitialStock: true });

      await createMutation.mutateAsync({ formData, optimisticProduct });
      setOpen(false);
      toast.show({ title: "Produk tersimpan", type: "success" });
    },
    [buildFormData, createMutation, toast]
  );

  const update = useCallback(
    async (values: ProductFormValues, optimisticProduct: Product) => {
      if (!editingProduct) return;
      const formData = buildFormData(values, { includeInitialStock: false });

      await updateMutation.mutateAsync({ id: editingProduct.id, formData, optimisticProduct: { ...optimisticProduct, id: editingProduct.id } });
      setOpen(false);
      setEditingProduct(null);
      toast.show({ title: "Produk diperbarui", type: "success" });
    },
    [buildFormData, editingProduct, toast, updateMutation]
  );

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Product Management</h1>
          <p className="text-sm text-muted-foreground">Master produk, barcode, harga, pajak, dan stock minimum.</p>
        </div>
        <Button onClick={startCreate} disabled={mastersQuery.isLoading}>
          <Plus className="h-4 w-4" />Produk
        </Button>
      </div>
      <div className="flex gap-2">
        <Input placeholder="Cari SKU, barcode, atau nama produk" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button variant="secondary" onClick={() => void productsQuery.refetch()} disabled={productsQuery.isFetching} aria-label="Cari produk">
          {productsQuery.isFetching ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
        </Button>
      </div>
      {productsQuery.error ? (
        <div className="rounded-md border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {normalizeError(productsQuery.error, "api").userMessage}
        </div>
      ) : null}
      <DataTable
        data={products}
        columns={columns}
        getRowKey={(row) => row.id}
        virtualize
        isLoading={productsQuery.isLoading}
      />
      <Modal
        title={editingProduct ? "Edit Produk" : "Tambah Produk"}
        description={editingProduct ? "Perbarui identitas produk, harga, kategori, status, dan gambar katalog." : "Lengkapi identitas produk, harga, stok awal, dan gambar katalog."}
        open={open}
        onOpenChange={closeModal}
        disableClose={isSubmitting}
        className="w-[min(1080px,calc(100vw-2rem))] p-5"
      >
        <ProductForm
          categories={categories}
          units={units}
          initialProduct={editingProduct}
          mode={editingProduct ? "edit" : "create"}
          isSubmitting={isSubmitting}
          apiError={formError}
          onSubmit={editingProduct ? update : create}
        />
      </Modal>
    </div>
  );
};
