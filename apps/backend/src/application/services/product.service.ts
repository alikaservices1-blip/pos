import { StockMovementType, type Prisma } from "@prisma/client";
import { ProductRepository } from "../../infrastructure/repositories/product.repository.js";
import { getPagination, paginated } from "../../interfaces/http/utils/query.js";
import { AppError } from "../../shared/errors.js";
import { prisma } from "../../shared/prisma.js";
import { emitRealtime } from "../../shared/socket.js";

const productRepository = new ProductRepository();
type ProductCreateData = Prisma.ProductUncheckedCreateInput & { initialStock?: number };

export class ProductService {
  async list(query: Record<string, unknown>) {
    const { page, limit, skip } = getPagination(query);
    const search = String(query.search ?? "");
    const categoryId = query.categoryId ? String(query.categoryId) : undefined;
    const where: Prisma.ProductWhereInput = {
      isActive: true,
      ...(categoryId ? { categoryId } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { sku: { contains: search, mode: "insensitive" } },
              { barcode: { contains: search, mode: "insensitive" } }
            ]
          }
        : {})
    };

    const [data, total] = await Promise.all([
      productRepository.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: "desc" },
        include: { category: true, unit: true, tax: true, inventories: { include: { outlet: true } } }
      }),
      productRepository.count(where)
    ]);
    return paginated(data, total, page, limit);
  }

  async create(data: ProductCreateData, options: { outletId?: string | null } = {}) {
    const { initialStock = 0, ...productData } = data;
    const stock = Number(initialStock);

    if (!stock || stock <= 0) {
      const product = await productRepository.create(productData);
      emitRealtime("product:changed", { action: "created", productId: product.id });
      return product;
    }

    const outletId =
      options.outletId ??
      (
        await prisma.outlet.findFirst({
          where: { isActive: true, deletedAt: null },
          orderBy: { createdAt: "asc" },
          select: { id: true }
        })
      )?.id;

    if (!outletId) {
      throw new AppError(422, "Stok awal membutuhkan outlet aktif", "OUTLET_REQUIRED");
    }

    const product = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: productData,
        include: { category: true, unit: true, tax: true, inventories: true }
      });
      const inventory = await tx.inventory.create({
        data: { productId: product.id, outletId, quantity: stock }
      });

      await tx.stockMovement.create({
        data: {
          productId: product.id,
          outletId,
          type: StockMovementType.IN,
          quantity: stock,
          reference: "INITIAL_STOCK",
          notes: "Initial stock from product creation"
        }
      });

      return tx.product.findUniqueOrThrow({
        where: { id: product.id },
        include: { category: true, unit: true, tax: true, inventories: { include: { outlet: true } } }
      });
    });
    emitRealtime("product:changed", { action: "created", productId: product.id });
    emitRealtime("stock:movement", { action: "initial-stock", productId: product.id, outletId });
    return product;
  }

  async update(id: string, data: Prisma.ProductUncheckedUpdateInput) {
    const product = await productRepository.update(id, data);
    emitRealtime("product:changed", { action: "updated", productId: id });
    return product;
  }

  async delete(id: string) {
    const product = await productRepository.delete(id);
    emitRealtime("product:changed", { action: "deleted", productId: id });
    return product;
  }
}
