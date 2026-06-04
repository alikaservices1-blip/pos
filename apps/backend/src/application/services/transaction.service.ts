import { Prisma } from "@prisma/client";
import { AppError } from "../../shared/errors.js";
import { prisma } from "../../shared/prisma.js";
import { emitRealtime } from "../../shared/socket.js";

type CheckoutItem = { productId: string; quantity: number; discountAmount?: number };
type CheckoutPayment = { method: "CASH" | "CARD" | "QRIS" | "TRANSFER" | "E_WALLET"; amount: number; reference?: string };

export class TransactionService {
  async checkout(input: { cashierId: string; outletId: string; customerId?: string; items: CheckoutItem[]; payments: CheckoutPayment[]; globalDiscount?: number; status?: "HOLD" | "COMPLETED" }) {
    if (!input.items.length) throw new AppError(422, "Keranjang kosong", "EMPTY_CART");

    const products = await prisma.product.findMany({ where: { id: { in: input.items.map((i) => i.productId) } }, include: { tax: true } });
    const productMap = new Map(products.map((product) => [product.id, product]));

    let subtotal = new Prisma.Decimal(0);
    let taxAmount = new Prisma.Decimal(0);
    const itemData = input.items.map((item) => {
      const product = productMap.get(item.productId);
      if (!product) throw new AppError(404, "Produk tidak ditemukan", "PRODUCT_NOT_FOUND");
      const price = product.sellingPrice;
      const gross = price.mul(item.quantity);
      const itemDiscount = new Prisma.Decimal(item.discountAmount ?? 0);
      const taxable = gross.sub(itemDiscount);
      const tax = product.tax ? taxable.mul(product.tax.rate).div(100) : new Prisma.Decimal(0);
      subtotal = subtotal.add(gross);
      taxAmount = taxAmount.add(tax);
      return { productId: item.productId, quantity: item.quantity, price, discountAmount: itemDiscount, taxAmount: tax, total: taxable.add(tax) };
    });

    const discountAmount = new Prisma.Decimal(input.globalDiscount ?? 0).add(itemData.reduce((sum, item) => sum.add(item.discountAmount), new Prisma.Decimal(0)));
    const grandTotal = subtotal.sub(discountAmount).add(taxAmount);
    const paidAmount = input.payments.reduce((sum, payment) => sum.add(payment.amount), new Prisma.Decimal(0));
    const changeAmount = paidAmount.sub(grandTotal);

    const transaction = await prisma.$transaction(async (tx) => {
      const created = await tx.transaction.create({
        data: {
          invoiceNumber: `INV-${Date.now()}`,
          status: input.status ?? "COMPLETED",
          cashierId: input.cashierId,
          outletId: input.outletId,
          customerId: input.customerId,
          subtotal,
          discountAmount,
          taxAmount,
          grandTotal,
          paidAmount,
          changeAmount,
          items: { create: itemData },
          payments: { create: input.payments }
        },
        include: { items: { include: { product: true } }, payments: true, cashier: true, outlet: true }
      });

      if ((input.status ?? "COMPLETED") === "COMPLETED") {
        for (const item of input.items) {
          await tx.inventory.update({
            where: { productId_outletId: { productId: item.productId, outletId: input.outletId } },
            data: { quantity: { decrement: item.quantity } }
          });
          await tx.stockMovement.create({
            data: { productId: item.productId, outletId: input.outletId, type: "SALE", quantity: -item.quantity, reference: created.invoiceNumber }
          });
        }
      }
      return created;
    });

    emitRealtime("transaction:created", transaction);
    emitRealtime("stock:movement", {
      action: "sale",
      transactionId: transaction.id,
      outletId: input.outletId
    });
    return transaction;
  }

  list(query: Record<string, unknown>) {
    const page = Math.max(Number(query.page ?? 1), 1);
    const limit = Math.min(Math.max(Number(query.limit ?? 10), 1), 100);
    return prisma.transaction.findMany({
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: { cashier: true, customer: true, outlet: true, payments: true, items: { include: { product: true } } }
    });
  }
}
