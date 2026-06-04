import { z } from "zod";

export const checkoutSchema = z.object({
  body: z.object({
    customerId: z.string().optional(),
    outletId: z.string().optional(),
    globalDiscount: z.coerce.number().nonnegative().default(0),
    status: z.enum(["HOLD", "COMPLETED"]).default("COMPLETED"),
    items: z.array(z.object({ productId: z.string(), quantity: z.number().int().positive(), discountAmount: z.number().nonnegative().optional() })).min(1),
    payments: z.array(z.object({ method: z.enum(["CASH", "CARD", "QRIS", "TRANSFER", "E_WALLET"]), amount: z.number().positive(), reference: z.string().optional() })).min(1)
  })
});
