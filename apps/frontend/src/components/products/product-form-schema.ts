import { z } from "zod";

const imageSchema = z
  .instanceof(File)
  .optional()
  .refine((file) => !file || file.size <= 3 * 1024 * 1024, "Ukuran gambar maksimal 3MB.")
  .refine((file) => !file || ["image/jpeg", "image/png", "image/webp"].includes(file.type), "Gunakan JPG, PNG, atau WebP.");

export const productFormSchema = z
  .object({
    autoGenerateSku: z.boolean().default(true),
    sku: z.string().trim().optional(),
    barcode: z.string().trim().optional(),
    name: z.string().trim().min(2, "Nama produk minimal 2 karakter."),
    categoryId: z.string().min(1, "Pilih kategori produk."),
    unitId: z.string().min(1, "Pilih satuan penjualan."),
    costPrice: z.number().nonnegative("Harga modal tidak boleh negatif."),
    sellingPrice: z.number().positive("Harga jual harus lebih dari 0."),
    initialStock: z.number().int("Stok awal harus bilangan bulat.").nonnegative("Stok awal tidak boleh negatif."),
    minimumStock: z.number().int("Minimum stok harus bilangan bulat.").nonnegative("Minimum stok tidak boleh negatif."),
    image: imageSchema,
    description: z.string().trim().max(500, "Deskripsi maksimal 500 karakter.").optional(),
    isActive: z.boolean().default(true)
  })
  .superRefine((value, ctx) => {
    if (!value.autoGenerateSku && !value.sku?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sku"], message: "SKU wajib diisi atau aktifkan auto-generate." });
    }

    if (value.sellingPrice < value.costPrice) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sellingPrice"], message: "Harga jual sebaiknya tidak lebih rendah dari modal." });
    }
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const generateSku = () => `SKU-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
