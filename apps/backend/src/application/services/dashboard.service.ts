import { Prisma, type PaymentMethod, type TransactionStatus } from "@prisma/client";
import { prisma } from "../../shared/prisma.js";

type DashboardFilters = {
  days?: number;
  outletId?: string | null;
};

type RevenueRow = {
  date: Date;
  total: Prisma.Decimal | number | string | null;
  transactionCount: number | bigint | null;
};

type LowStockRow = {
  inventoryId: string;
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  minimumStock: number;
  outletId: string;
  outletName: string;
};

const toNumber = (value: Prisma.Decimal | number | string | bigint | null | undefined) => Number(value ?? 0);

const clampDays = (days?: number) => Math.min(Math.max(Number.isFinite(days ?? NaN) ? Number(days) : 7, 1), 90);

const startOfDay = (date: Date) => {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
};

const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const formatDateKey = (date: Date) => date.toISOString().slice(0, 10);

const getRanges = (days?: number) => {
  const requestedDays = clampDays(days);
  const today = startOfDay(new Date());
  const rangeStart = addDays(today, -(requestedDays - 1));
  const rangeEnd = addDays(today, 1);

  return { days: requestedDays, today, rangeStart, rangeEnd };
};

export class DashboardService {
  async salesSummary(filters: DashboardFilters = {}) {
    const { today, rangeEnd } = getRanges(filters.days);
    const where: Prisma.TransactionWhereInput = {
      status: "COMPLETED",
      createdAt: { gte: today, lt: rangeEnd },
      ...(filters.outletId ? { outletId: filters.outletId } : {})
    };

    const [sales, itemCount] = await Promise.all([
      prisma.transaction.aggregate({
        where,
        _sum: {
          subtotal: true,
          discountAmount: true,
          taxAmount: true,
          grandTotal: true
        },
        _count: { _all: true }
      }),
      prisma.transactionItem.aggregate({
        where: { transaction: where },
        _sum: { quantity: true }
      })
    ]);

    const transactionCount = sales._count._all;
    const netSales = toNumber(sales._sum.grandTotal);

    return {
      grossSales: toNumber(sales._sum.subtotal),
      discountAmount: toNumber(sales._sum.discountAmount),
      taxAmount: toNumber(sales._sum.taxAmount),
      netSales,
      transactionCount,
      itemCount: itemCount._sum.quantity ?? 0,
      averageBasket: transactionCount ? netSales / transactionCount : 0
    };
  }

  async transactionSummary(filters: DashboardFilters = {}) {
    const { today, rangeEnd } = getRanges(filters.days);
    const where: Prisma.TransactionWhereInput = {
      createdAt: { gte: today, lt: rangeEnd },
      ...(filters.outletId ? { outletId: filters.outletId } : {})
    };

    const [statusCounts, recentTransactions] = await Promise.all([
      prisma.transaction.groupBy({
        by: ["status"],
        where,
        _count: { _all: true }
      }),
      prisma.transaction.findMany({
        where,
        take: 8,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          invoiceNumber: true,
          status: true,
          grandTotal: true,
          paidAmount: true,
          createdAt: true,
          cashier: { select: { id: true, name: true } },
          outlet: { select: { id: true, name: true } },
          payments: { select: { method: true, amount: true } }
        }
      })
    ]);

    const byStatus = {
      HOLD: 0,
      COMPLETED: 0,
      VOID: 0,
      REFUNDED: 0
    } satisfies Record<TransactionStatus, number>;

    for (const item of statusCounts) byStatus[item.status] = item._count._all;

    return {
      total: Object.values(byStatus).reduce((sum, count) => sum + count, 0),
      completed: byStatus.COMPLETED,
      hold: byStatus.HOLD,
      void: byStatus.VOID,
      refunded: byStatus.REFUNDED,
      recentTransactions: recentTransactions.map((transaction) => ({
        ...transaction,
        grandTotal: toNumber(transaction.grandTotal),
        paidAmount: toNumber(transaction.paidAmount),
        payments: transaction.payments.map((payment) => ({
          method: payment.method,
          amount: toNumber(payment.amount)
        }))
      }))
    };
  }

  async lowStockProducts(filters: DashboardFilters = {}) {
    const outletFilter = filters.outletId ? Prisma.sql`AND i."outletId" = ${filters.outletId}` : Prisma.empty;
    const [rows, countRows] = await Promise.all([
      prisma.$queryRaw<LowStockRow[]>`
        SELECT
          i.id AS "inventoryId",
          p.id AS "productId",
          p.sku,
          p.name,
          i.quantity,
          p."minimumStock",
          o.id AS "outletId",
          o.name AS "outletName"
        FROM inventories i
        INNER JOIN products p ON p.id = i."productId"
        INNER JOIN outlets o ON o.id = i."outletId"
        WHERE p."isActive" = true
          AND p."deletedAt" IS NULL
          AND i.quantity <= p."minimumStock"
          ${outletFilter}
        ORDER BY (i.quantity - p."minimumStock") ASC, p.name ASC
        LIMIT 25
      `,
      prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*)::bigint AS count
        FROM inventories i
        INNER JOIN products p ON p.id = i."productId"
        WHERE p."isActive" = true
          AND p."deletedAt" IS NULL
          AND i.quantity <= p."minimumStock"
          ${outletFilter}
      `
    ]);

    return {
      count: toNumber(countRows[0]?.count),
      products: rows
    };
  }

  async revenueChart(filters: DashboardFilters = {}) {
    const { days, rangeStart, rangeEnd } = getRanges(filters.days);
    const outletFilter = filters.outletId ? Prisma.sql`AND "outletId" = ${filters.outletId}` : Prisma.empty;
    const rows = await prisma.$queryRaw<RevenueRow[]>`
      SELECT
        date_trunc('day', "createdAt")::date AS date,
        COALESCE(SUM("grandTotal"), 0) AS total,
        COUNT(*)::int AS "transactionCount"
      FROM transactions
      WHERE status = 'COMPLETED'
        AND "createdAt" >= ${rangeStart}
        AND "createdAt" < ${rangeEnd}
        ${outletFilter}
      GROUP BY 1
      ORDER BY 1 ASC
    `;

    const byDate = new Map(rows.map((row) => [formatDateKey(row.date), row]));

    return Array.from({ length: days }, (_, index) => {
      const date = addDays(rangeStart, index);
      const key = formatDateKey(date);
      const row = byDate.get(key);

      return {
        date: key,
        total: toNumber(row?.total),
        transactionCount: toNumber(row?.transactionCount)
      };
    });
  }

  async topSellingProducts(filters: DashboardFilters = {}) {
    const { rangeStart, rangeEnd } = getRanges(filters.days);
    const topProducts = await prisma.transactionItem.groupBy({
      by: ["productId"],
      where: {
        transaction: {
          status: "COMPLETED",
          createdAt: { gte: rangeStart, lt: rangeEnd },
          ...(filters.outletId ? { outletId: filters.outletId } : {})
        }
      },
      _sum: { quantity: true, total: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5
    });

    const products = await prisma.product.findMany({
      where: { id: { in: topProducts.map((item) => item.productId) } },
      select: { id: true, sku: true, name: true, sellingPrice: true }
    });
    const productMap = new Map(products.map((product) => [product.id, product]));

    return topProducts.map((item) => {
      const product = productMap.get(item.productId);

      return {
        product: product
          ? {
              ...product,
              sellingPrice: toNumber(product.sellingPrice)
            }
          : null,
        quantity: item._sum.quantity ?? 0,
        total: toNumber(item._sum.total)
      };
    });
  }

  async paymentDistribution(filters: DashboardFilters = {}) {
    const { today, rangeEnd } = getRanges(filters.days);
    const rows = await prisma.payment.groupBy({
      by: ["method"],
      where: {
        createdAt: { gte: today, lt: rangeEnd },
        transaction: {
          status: "COMPLETED",
          ...(filters.outletId ? { outletId: filters.outletId } : {})
        }
      },
      _sum: { amount: true },
      _count: { amount: true },
      orderBy: { _sum: { amount: "desc" } }
    });

    const totalAmount = rows.reduce((sum, row) => sum + toNumber(row._sum?.amount), 0);

    return rows.map((row) => {
      const amount = toNumber(row._sum?.amount);

      return {
        method: row.method as PaymentMethod,
        amount,
        count: row._count?.amount ?? 0,
        percentage: totalAmount ? (amount / totalAmount) * 100 : 0
      };
    });
  }

  async overview(filters: DashboardFilters = {}) {
    const [salesSummary, transactionSummary, lowStockProducts, revenueChart, topSellingProducts, paymentDistribution] = await Promise.all([
      this.salesSummary(filters),
      this.transactionSummary(filters),
      this.lowStockProducts(filters),
      this.revenueChart(filters),
      this.topSellingProducts(filters),
      this.paymentDistribution(filters)
    ]);

    return {
      salesSummary,
      transactionSummary,
      lowStockProducts,
      revenueChart,
      topSellingProducts,
      paymentDistribution
    };
  }
}

export const dashboardService = new DashboardService();
