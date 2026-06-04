import { prisma } from '../../shared/prisma.js';
import { LedgerEntryType } from '@prisma/client';
import { logger } from '../../shared/logger.js';

interface AdjustmentItemPayload {
  productId: string;
  adjustmentQty: number; // Can be positive or negative
  reason?: string;
}

interface CreateAdjustmentPayload {
  outletId: string;
  adjustmentDate: Date;
  reason: string;
  items: AdjustmentItemPayload[];
  notes?: string;
}

/**
 * Manages inventory adjustments
 * Handles corrections for damaged, missing, or miscounted stock
 */
export class InventoryAdjustmentService {
  /**
   * Create inventory adjustment
   */
  async createAdjustment(
    payload: CreateAdjustmentPayload,
    approvedBy: string
  ): Promise<string> {
    const adjNumber = `ADJ-${Date.now()}`;

    return prisma.$transaction(async (tx: any) => {
      // Create adjustment record
      const adjustment = await tx.inventoryAdjustment.create({
        data: {
          adjNumber,
          adjustmentDate: payload.adjustmentDate,
          reason: payload.reason,
          type: 'ADJUSTMENT',
          outletId: payload.outletId,
          approvedBy,
          approvalDate: new Date(),
          notes: payload.notes,
        },
      });

      let totalAdjustmentValue = 0;

      // Process each adjustment item
      for (const item of payload.items) {
        const inventory = await tx.inventory.findUnique({
          where: {
            productId_outletId: {
              productId: item.productId,
              outletId: payload.outletId,
            },
          },
        });

        if (!inventory) {
          throw new Error(`Inventory not found for product ${item.productId}`);
        }

        const qtyBefore = inventory.quantity;
        const qtyAfter = qtyBefore + item.adjustmentQty;

        // Validate adjustment doesn't go negative
        if (qtyAfter < 0) {
          throw new Error(
            `Cannot adjust product ${item.productId} to negative quantity. Current: ${qtyBefore}, Adjustment: ${item.adjustmentQty}`
          );
        }

        // Update inventory
        await tx.inventory.update({
          where: { id: inventory.id },
          data: { quantity: qtyAfter },
        });

        // Get product for ledger entry
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        // Record ledger entry
        await tx.inventoryLedger.create({
          data: {
            inventoryId: inventory.id,
            productId: item.productId,
            outletId: payload.outletId,
            type: LedgerEntryType.ADJUSTMENT,
            quantityDelta: item.adjustmentQty,
            quantityBefore: qtyBefore,
            quantityAfter: qtyAfter,
            unitCost: product?.costPrice,
            referenceType: 'INVENTORY_ADJUSTMENT',
            referenceId: adjNumber,
            notes: item.reason,
          },
        });

        // Create adjustment item
        await tx.inventoryAdjustmentItem.create({
          data: {
            adjustmentId: adjustment.id,
            productId: item.productId,
            qtyBefore,
            adjustmentQty: item.adjustmentQty,
            qtyAfter,
            reason: item.reason,
          },
        });

        // Calculate adjustment value for reporting
        if (product) {
          totalAdjustmentValue += item.adjustmentQty * Number(product.costPrice);
        }

        logger.info({
          action: 'ADJUSTMENT_ITEM',
          productId: item.productId,
          outletId: payload.outletId,
          qtyBefore,
          adjustmentQty: item.adjustmentQty,
          qtyAfter,
          reason: item.reason,
        });
      }

      logger.info({
        action: 'ADJUSTMENT_CREATE',
        adjNumber,
        outletId: payload.outletId,
        itemCount: payload.items.length,
        totalValue: totalAdjustmentValue,
        approvedBy,
      });

      return adjNumber;
    });
  }

  /**
   * Get adjustment details
   */
  async getAdjustmentDetails(adjustmentId: string) {
    return prisma.inventoryAdjustment.findUnique({
      where: { id: adjustmentId },
      include: {
        items: {
          include: { product: { select: { name: true, sku: true, costPrice: true } } },
        },
      },
    });
  }

  /**
   * Get adjustments for outlet
   */
  async getOutletAdjustments(outletId: string, fromDate?: Date, toDate?: Date) {
    return prisma.inventoryAdjustment.findMany({
      where: {
        outletId,
        ...(fromDate && toDate && {
          adjustmentDate: {
            gte: fromDate,
            lte: toDate,
          },
        }),
      },
      include: {
        items: { select: { productId: true, adjustmentQty: true } },
      },
      orderBy: { adjustmentDate: 'desc' },
    });
  }

  /**
   * Get adjustment statistics
   */
  async getAdjustmentStats(outletId: string, fromDate: Date, toDate: Date) {
    const items = await prisma.inventoryAdjustmentItem.findMany({
      where: {
        adjustment: {
          outletId,
          adjustmentDate: {
            gte: fromDate,
            lte: toDate,
          },
        },
      },
      include: {
        product: { select: { costPrice: true } },
      },
    });

    const totalAdjustments = items.length;
    const positiveAdjustments = items.filter((i: any) => i.adjustmentQty > 0).length;
    const negativeAdjustments = items.filter((i: any) => i.adjustmentQty < 0).length;
    
    let totalValue = 0;
    let lossValue = 0;
    let gainValue = 0;

    for (const item of items) {
      const itemValue = item.adjustmentQty * Number(item.product.costPrice);
      totalValue += itemValue;
      
      if (item.adjustmentQty > 0) {
        gainValue += itemValue;
      } else {
        lossValue += Math.abs(itemValue);
      }
    }

    return {
      totalAdjustments,
      positiveAdjustments,
      negativeAdjustments,
      totalValue,
      gainValue,
      lossValue,
      netImpact: gainValue - lossValue,
    };
  }

  /**
   * Get damaged/lost items report
   */
  async getDamagedItemsReport(outletId: string, fromDate: Date, toDate: Date) {
    const items = await prisma.inventoryAdjustmentItem.findMany({
      where: {
        adjustmentQty: { lt: 0 },
        adjustment: {
          outletId,
          adjustmentDate: {
            gte: fromDate,
            lte: toDate,
          },
        },
      },
      include: {
        product: { select: { name: true, sku: true, costPrice: true } },
        adjustment: { select: { adjNumber: true, adjustmentDate: true, reason: true } },
      },
    });

    return items.map((item: any) => ({
      adjNumber: item.adjustment.adjNumber,
      adjustmentDate: item.adjustment.adjustmentDate,
      productName: item.product.name,
      productSku: item.product.sku,
      quantity: Math.abs(item.adjustmentQty),
      reason: item.reason || item.adjustment.reason,
      value: Math.abs(item.adjustmentQty) * Number(item.product.costPrice),
    }));
  }
}

export const inventoryAdjustmentService = new InventoryAdjustmentService();
