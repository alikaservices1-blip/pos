import { z } from "zod";
import { PAYMENT_METHODS } from "../types/payment.types";

export const paymentInputSchema = z.object({
  method: z.enum(PAYMENT_METHODS),
  amount: z.coerce.number().positive(),
  reference: z.string().trim().optional()
});

export const checkoutItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().positive(),
  discountAmount: z.coerce.number().nonnegative().optional()
});

export const checkoutPayloadSchema = z.object({
  customerId: z.string().optional(),
  outletId: z.string().optional(),
  globalDiscount: z.coerce.number().nonnegative().default(0),
  status: z.enum(["HOLD", "COMPLETED"]).default("COMPLETED"),
  items: z.array(checkoutItemSchema).min(1),
  payments: z.array(paymentInputSchema).min(1)
});

export const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;
