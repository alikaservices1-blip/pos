import { zodResolver } from "@hookform/resolvers/zod";
import { Barcode, Loader2, RefreshCcw, Save } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { ImageUpload } from "./image-upload";
import { InputCurrency } from "./input-currency";
import { generateSku, productFormSchema, type ProductFormValues } from "./product-form-schema";
import { SelectCategory, SelectUnit } from "./select-category";
import type { MasterOption, Product } from "../../services/product-api";
import { cn } from "../../lib/utils";

type ProductFormProps = {
  categories: MasterOption[];
  units: MasterOption[];
  initialProduct?: Product | null;
  mode?: "create" | "edit";
  isSubmitting?: boolean;
  apiError?: string;
  onSubmit: (values: ProductFormValues, optimisticProduct: Product) => Promise<void> | void;
};

const Field = ({ label, helper, error, children, className }: { label: string; helper?: string; error?: string; children: ReactNode; className?: string }) => (
  <div className={cn("space-y-2", className)}>
    <label className="text-sm font-medium text-foreground">{label}</label>
    {children}
    {helper ? <p className="text-xs text-muted-foreground">{helper}</p> : null}
    {error ? <p className="text-xs text-red-400">{error}</p> : null}
  </div>
);

const stockOf = (product?: Product | null) => product?.inventories?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

export const ProductForm = ({ categories, units, initialProduct, mode = "create", isSubmitting = false, apiError, onSubmit }: ProductFormProps) => {
  const barcodeRef = useRef<HTMLInputElement | null>(null);
  const defaultSku = useMemo(() => generateSku(), []);
  const defaultValues = useMemo<ProductFormValues>(
    () => ({
      autoGenerateSku: mode === "create",
      sku: initialProduct?.sku ?? defaultSku,
      barcode: initialProduct?.barcode ?? "",
      name: initialProduct?.name ?? "",
      categoryId: initialProduct?.category?.id ?? "",
      unitId: initialProduct?.unit?.id ?? "",
      costPrice: Number(initialProduct?.costPrice ?? 0),
      sellingPrice: Number(initialProduct?.sellingPrice ?? 0),
      initialStock: stockOf(initialProduct),
      minimumStock: initialProduct?.minimumStock ?? 10,
      description: initialProduct?.description ?? "",
      isActive: initialProduct?.isActive ?? true
    }),
    [defaultSku, initialProduct, mode]
  );
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues
  });
  const autoGenerateSku = form.watch("autoGenerateSku");
  const barcodeField = form.register("barcode");

  useEffect(() => {
    form.reset(defaultValues);
  }, [defaultValues, form]);

  useEffect(() => {
    if (mode === "create" && autoGenerateSku) form.setValue("sku", generateSku(), { shouldDirty: true, shouldValidate: true });
  }, [autoGenerateSku, form, mode]);

  const submit = form.handleSubmit((values) => {
    const category = categories.find((item) => item.id === values.categoryId);
    const unit = units.find((item) => item.id === values.unitId);
    const optimisticProduct: Product = {
      id: initialProduct?.id ?? `optimistic-${crypto.randomUUID()}`,
      sku: values.sku ?? "",
      barcode: values.barcode,
      name: values.name,
      description: values.description,
      costPrice: String(values.costPrice),
      sellingPrice: String(values.sellingPrice),
      minimumStock: values.minimumStock,
      isActive: values.isActive,
      category,
      unit,
      imageUrl: initialProduct?.imageUrl,
      inventories: [{ quantity: mode === "edit" ? stockOf(initialProduct) : values.initialStock }]
    };

    return onSubmit(values, optimisticProduct);
  });

  return (
    <form onSubmit={submit} className="space-y-5">
      {apiError ? <div className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{apiError}</div> : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <div className="rounded-md border bg-background/40 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="SKU" helper="Aktifkan auto-generate untuk standar kode internal." error={form.formState.errors.sku?.message}>
                <div className="flex gap-2">
                  <Input {...form.register("sku")} disabled={isSubmitting || autoGenerateSku} className={cn(form.formState.errors.sku && "border-red-500")} />
                  <Button type="button" variant="secondary" size="icon" disabled={isSubmitting} aria-label="Generate SKU baru" onClick={() => form.setValue("sku", generateSku(), { shouldDirty: true, shouldValidate: true })}>
                    <RefreshCcw className="h-4 w-4" />
                  </Button>
                </div>
                {mode === "create" ? (
                  <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <input type="checkbox" className="h-4 w-4 rounded border" {...form.register("autoGenerateSku")} disabled={isSubmitting} />
                    Auto-generate SKU
                  </label>
                ) : null}
              </Field>

              <Field label="Barcode" helper="Scanner USB biasanya mengisi barcode lalu menekan Enter otomatis." error={form.formState.errors.barcode?.message}>
                <div className="flex gap-2">
                  <Input
                    {...barcodeField}
                    ref={(node) => {
                      barcodeField.ref(node);
                      barcodeRef.current = node;
                    }}
                    disabled={isSubmitting}
                    placeholder="Scan atau ketik barcode"
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.preventDefault();
                    }}
                  />
                  <Button type="button" variant="secondary" size="icon" disabled={isSubmitting} aria-label="Fokus input barcode" onClick={() => barcodeRef.current?.focus()}>
                    <Barcode className="h-4 w-4" />
                  </Button>
                </div>
              </Field>

              <Field label="Nama Produk" helper="Gunakan nama yang mudah dikenali kasir." error={form.formState.errors.name?.message} className="sm:col-span-2">
                <Input {...form.register("name")} disabled={isSubmitting} placeholder="Contoh: Kopi Susu Gula Aren" className={cn(form.formState.errors.name && "border-red-500")} autoFocus />
              </Field>
            </div>
          </div>

          <div className="rounded-md border bg-background/40 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="categoryId"
                render={({ field, fieldState }) => <SelectCategory options={categories} value={field.value} onChange={field.onChange} error={fieldState.error?.message} disabled={isSubmitting} />}
              />
              <Controller
                control={form.control}
                name="unitId"
                render={({ field, fieldState }) => <SelectUnit options={units} value={field.value} onChange={field.onChange} error={fieldState.error?.message} disabled={isSubmitting} />}
              />
            </div>
          </div>

          <div className="rounded-md border bg-background/40 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="costPrice"
                render={({ field, fieldState }) => (
                  <Field label="Harga Modal" helper="Dipakai untuk margin dan valuasi inventory." error={fieldState.error?.message}>
                    <InputCurrency value={field.value} onValueChange={field.onChange} disabled={isSubmitting} error={Boolean(fieldState.error)} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="sellingPrice"
                render={({ field, fieldState }) => (
                  <Field label="Harga Jual" helper="Harga yang tampil di kasir POS." error={fieldState.error?.message}>
                    <InputCurrency value={field.value} onValueChange={field.onChange} disabled={isSubmitting} error={Boolean(fieldState.error)} />
                  </Field>
                )}
              />
              <Field label={mode === "edit" ? "Stok Saat Ini" : "Stok Awal"} helper={mode === "edit" ? "Perubahan stok dilakukan dari modul Inventory agar audit stock tetap rapi." : "Masuk ke outlet aktif bila tersedia."} error={form.formState.errors.initialStock?.message}>
                <Input type="number" min={0} step={1} {...form.register("initialStock", { valueAsNumber: true })} disabled={isSubmitting || mode === "edit"} className={cn(form.formState.errors.initialStock && "border-red-500")} />
              </Field>
              <Field label="Minimum Stok" helper="Ambang peringatan stok rendah." error={form.formState.errors.minimumStock?.message}>
                <Input type="number" min={0} step={1} {...form.register("minimumStock", { valueAsNumber: true })} disabled={isSubmitting} className={cn(form.formState.errors.minimumStock && "border-red-500")} />
              </Field>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Controller control={form.control} name="image" render={({ field, fieldState }) => <ImageUpload value={field.value} existingUrl={initialProduct?.imageUrl} onChange={field.onChange} error={fieldState.error?.message} disabled={isSubmitting} />} />
          <Field label="Status" helper="Produk nonaktif disimpan tetapi tidak tampil di POS.">
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant={form.watch("isActive") ? "default" : "secondary"} disabled={isSubmitting} onClick={() => form.setValue("isActive", true)}>
                Aktif
              </Button>
              <Button type="button" variant={!form.watch("isActive") ? "default" : "secondary"} disabled={isSubmitting} onClick={() => form.setValue("isActive", false)}>
                Nonaktif
              </Button>
            </div>
          </Field>
          <Field label="Deskripsi" helper="Catatan internal seperti varian, rasa, atau instruksi display." error={form.formState.errors.description?.message}>
            <textarea
              {...form.register("description")}
              disabled={isSubmitting}
              rows={5}
              className="w-full resize-none rounded-md border bg-background px-3 py-2 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-primary"
              placeholder="Opsional"
            />
          </Field>
        </div>
      </div>

      <div className="sticky bottom-0 -mx-5 -mb-5 flex flex-col gap-2 border-t bg-card/95 p-5 backdrop-blur sm:flex-row sm:items-center sm:justify-end">
        <p className="text-xs text-muted-foreground sm:mr-auto">Tekan Tab untuk berpindah field. Modal tidak bisa ditutup saat proses simpan berjalan.</p>
        <Button type="submit" disabled={isSubmitting || form.formState.isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {mode === "edit" ? "Update Produk" : "Simpan Produk"}
        </Button>
      </div>
    </form>
  );
};
