import type { Prisma } from "@prisma/client";
import { prisma } from "../../shared/prisma.js";

export class ProductRepository {
  findMany(args: Prisma.ProductFindManyArgs) {
    return prisma.product.findMany(args);
  }

  count(where: Prisma.ProductWhereInput) {
    return prisma.product.count({ where });
  }

  create(data: Prisma.ProductUncheckedCreateInput) {
    return prisma.product.create({ data, include: { category: true, unit: true, tax: true, inventories: true } });
  }

  update(id: string, data: Prisma.ProductUncheckedUpdateInput) {
    return prisma.product.update({ where: { id }, data, include: { category: true, unit: true, tax: true, inventories: true } });
  }

  delete(id: string) {
    return prisma.product.update({ where: { id }, data: { isActive: false } });
  }
}
