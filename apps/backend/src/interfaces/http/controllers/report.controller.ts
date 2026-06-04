import type { Request, Response } from "express";
import { prisma } from "../../../shared/prisma.js";

export class ReportController {
  salesDaily = async (_req: Request, res: Response) => {
    const data = await prisma.transaction.findMany({ where: { status: "COMPLETED" }, orderBy: { createdAt: "desc" }, include: { cashier: true, payments: true } });
    res.json(data);
  };

  salesByCashier = async (_req: Request, res: Response) => {
    const data = await prisma.transaction.groupBy({ by: ["cashierId"], _sum: { grandTotal: true }, _count: { id: true } });
    const users = await prisma.user.findMany({ where: { id: { in: data.map((d) => d.cashierId) } } });
    res.json(data.map((row) => ({ cashier: users.find((user) => user.id === row.cashierId), total: row._sum.grandTotal, count: row._count.id })));
  };

  profitLoss = async (_req: Request, res: Response) => {
    const items = await prisma.transactionItem.findMany({ include: { product: true } });
    const revenue = items.reduce((sum, item) => sum + Number(item.total), 0);
    const cogs = items.reduce((sum, item) => sum + Number(item.product.costPrice) * item.quantity, 0);
    res.json({ revenue, cogs, grossProfit: revenue - cogs });
  };

  stockMovement = async (_req: Request, res: Response) => {
    res.json(await prisma.stockMovement.findMany({ include: { product: true, outlet: true }, orderBy: { createdAt: "desc" } }));
  };
}
