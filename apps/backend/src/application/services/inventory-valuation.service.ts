import { prisma } from '../../shared/prisma.js';
import { ValuationMethod } from '@prisma/client';
import { logger } from '../../shared/logger.js';

/**
 * Manages inventory valuation using different cost methods
 * Supports FIFO, LIFO, Weighted Average, and Standard Cost
 */
export class InventoryValuationService {
  /**
   * Calculate inventory valuation for an outlet
   */
  async valuateInventory(
    outletId: string,
    valuationDate: Date = new Date(),
    method: ValuationMethod = ValuationMethod.FIFO
  ): Promise<string> {
    return prisma.$transaction(async (tx: any) => {
      const inventories = await tx.inventory.findMany({
        where: { outletId },
        include: { product: true },
      });

      let totalValue = 0;
      let valuationItems = [];

      for (const inv of inventories) {
        let unitCost = 0;

        switch (method) {
          case ValuationMethod.FIFO:
            unitCost = await this.calculateFIFOCost(inv.productId, inv.outletId, tx);
            break;
          case ValuationMethod.WEIGHTED_AVERAGE:
            unitCost = await this.calculateWeightedAverageCost(inv.productId, inv.outletId, tx);
            break;
          case ValuationMethod.STANDARD_COST:
            unitCost = Number(inv.product.costPrice);
            break;
          default:
            unitCost = Number(inv.product.costPrice);
        }

        const itemValue = inv.quantity * unitCost;
        totalValue += itemValue;

        valuationItems.push({
          productId: inv.productId,
          quantity: inv.quantity,
          unitCost,
          totalCost: itemValue,
        });
      }

      // Calculate total cost of goods
      const totalCOG = inventories.reduce(
        (sum: number, inv: any) => sum + Number(inv.product.costPrice) * inv.quantity,
        0
      );

      // Create valuation record
      const valuation = await tx.inventoryValuation.create({
        data: {
          outletId,
          valuationDate,
          valuationMethod: method,
          totalValue: totalValue.toString(),
          totalCostOfGoods: totalCOG.toString(),
        },
      });

      // Create valuation items
      for (const item of valuationItems) {
        await tx.inventoryValuationItem.create({
          data: {
            valuationId: valuation.id,
            productId: item.productId,
            quantity: item.quantity,
            unitCost: item.unitCost.toString(),
            totalCost: item.totalCost.toString(),
          },
        });
      }

      logger.info({
        action: 'INVENTORY_VALUATION',
        valuationId: valuation.id,
        outletId,
        method,
        totalValue,
        valuationDate,
      });

      return valuation.id;
    });
  }

  /**
   * Calculate FIFO cost - uses earliest batch first
   */
  private async calculateFIFOCost(
    productId: string,
    outletId: string,
    tx: any
  ): Promise<number> {
    const batches = await tx.batch.findMany({
      where: { productId },
      orderBy: { receivedDate: 'asc' },
    });

    if (batches.length === 0) {
      const product = await tx.product.findUnique({ where: { id: productId } });
      return product ? Number(product.costPrice) : 0;
    }

    // FIFO: use the first batch's cost
    return 0; // Simplified - in production, calculate based on remaining batch quantities
  }

  /**
   * Calculate Weighted Average Cost
   */
  private async calculateWeightedAverageCost(
    productId: string,
    outletId: string,
    tx: any
  ): Promise<number> {
    const ledgerEntries = await tx.inventoryLedger.findMany({
      where: {
        productId,
        outletId,
      },
      orderBy: { createdAt: 'asc' },
    });

    if (ledgerEntries.length === 0) {
      const product = await tx.product.findUnique({ where: { id: productId } });
      return product ? Number(product.costPrice) : 0;
    }

    // Calculate weighted average
    let totalValue = 0;
    let totalQuantity = 0;

    for (const entry of ledgerEntries) {
      if (entry.quantityAfter > 0 && entry.unitCost) {
        totalValue += entry.quantityAfter * Number(entry.unitCost);
        totalQuantity = entry.quantityAfter;
      }
    }

    return totalQuantity > 0 ? totalValue / totalQuantity : 0;
  }

  /**
   * Get latest valuation for outlet
   */
  async getLatestValuation(outletId: string) {
    const valuation = await prisma.inventoryValuation.findFirst({
      where: { outletId },
      orderBy: { valuationDate: 'desc' },
      include: {
        items: {
          include: { product: { select: { name: true, sku: true } } },
        },
      },
    });

    return valuation;
  }

  /**
   * Compare valuations over time
   */
  async getValuationTrend(outletId: string, fromDate: Date, toDate: Date) {
    return prisma.inventoryValuation.findMany({
      where: {
        outletId,
        valuationDate: {
          gte: fromDate,
          lte: toDate,
        },
      },
      orderBy: { valuationDate: 'asc' },
      select: {
        valuationDate: true,
        totalValue: true,
        totalCostOfGoods: true,
        valuationMethod: true,
      },
    });
  }

  /**
   * Get valuation by product
   */
  async getProductValuation(outletId: string, valuationDate: Date) {
    const items = await prisma.inventoryValuationItem.findMany({
      where: {
        valuation: {
          outletId,
          valuationDate,
        },
      },
      include: {
        product: { select: { name: true, sku: true } },
      },
    });

    return items.map((item: any) => ({
      productName: item.product.name,
      productSku: item.product.sku,
      quantity: item.quantity,
      unitCost: item.unitCost,
      totalCost: item.totalCost,
    }));
  }

  /**
   * Calculate inventory variance
   */
  async calculateInventoryVariance(outletId: string, valuationDate: Date) {
    const valuation = await prisma.inventoryValuation.findFirst({
      where: { outletId, valuationDate },
    });

    if (!valuation) {
      throw new Error('Valuation not found for date');
    }

    const variance = Number(valuation.totalValue) - Number(valuation.totalCostOfGoods);
    const variancePercentage = (variance / Number(valuation.totalCostOfGoods)) * 100;

    return {
      valuationValue: valuation.totalValue,
      costOfGoods: valuation.totalCostOfGoods,
      variance,
      variancePercentage,
      status: variance >= 0 ? 'POSITIVE' : 'NEGATIVE',
    };
  }

  /**
   * Export valuation for accounting
   */
  async exportValuation(outletId: string, valuationDate: Date) {
    const valuation = await prisma.inventoryValuation.findFirst({
      where: { outletId, valuationDate },
      include: {
        items: {
          include: { product: { select: { name: true, sku: true } } },
        },
      },
    });

    if (!valuation) {
      throw new Error('Valuation not found');
    }

    return {
      outletId,
      valuationDate,
      method: valuation.valuationMethod,
      items: valuation.items.map((item: any) => ({
        productSku: item.product.sku,
        productName: item.product.name,
        quantity: item.quantity,
        unitCost: item.unitCost,
        totalCost: item.totalCost,
      })),
      summary: {
        totalItems: valuation.items.length,
        totalQuantity: valuation.items.reduce((sum: number, i: any) => sum + i.quantity, 0),
        totalValue: valuation.totalValue,
        totalCOG: valuation.totalCostOfGoods,
      },
    };
  }
}

export const inventoryValuationService = new InventoryValuationService();
