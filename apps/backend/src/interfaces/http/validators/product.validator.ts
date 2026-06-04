import { z } from "zod";

const booleanFromForm = z.preprocess((value) => {
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}, z.boolean());

const productBodySchema = z.object({
  sku: z.string().min(2),
  barcode: z.string().optional(),
  name: z.string().min(2),
  description: z.string().optional(),
  costPrice: z.coerce.number().nonnegative(),
  sellingPrice: z.coerce.number().nonnegative(),
  minimumStock: z.coerce.number().int().nonnegative().default(0),
  isActive: booleanFromForm.default(true),
  categoryId: z.string(),
  supplierId: z.string().optional(),
  unitId: z.string(),
  taxId: z.string().optional()
});

export const productCreateSchema = z.object({
  body: productBodySchema.extend({
    initialStock: z.coerce.number().int().nonnegative().default(0),
  })
});

export const productUpdateSchema = z.object({
  body: productBodySchema.partial()
});
