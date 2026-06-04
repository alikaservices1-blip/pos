import { prisma } from '../../shared/prisma.js';
import { OpnameStatus, LedgerEntryType } from '@prisma/client';
import { logger } from '../../shared/logger.js';

interface StartOpnamePayload {
  outletId: string;
  scheduledDate: Date;
}

interface OpnameItemPayload {
  productId: string;
  countedQty: number;
  notes?: string;
}

interface CompleteOpnamePayload {
  opnameId: string;
  items: OpnameItemPayload[];
}

/**
 * Manages stock opname (physical inventory count) operations
 * Handles counting, variance calculation, and adjustments
 */
export class StockOpnameService {
  /**
   * Start a stock opname session
   */
  async startOpname(payload: StartOpnamePayload, userId: string): Promise<string> {
    const opnameNumber = `OPN-${Date.now()}`;

    const opname = await prisma.stockOpname.create({
      data: {
        opnameNumber,
        outletId: payload.outletId,
        status: OpnameStatus.OPEN,
        scheduledDate: payload.scheduledDate,
        startedDate: new Date(),
        createdBy: userId,
      },
    });

    // Get all inventory items for this outlet
    const inventories = await prisma.inventory.findMany({
      where: { outletId: payload.outletId },
      include: { product: true },
    });

    // Create opname items with system quantities
    for (const inv of inventories) {
      await prisma.stockOpnameItem.create({
        data: {
          opnameId: opname.id,
          productId: inv.productId,
          systemQty: inv.quantity,
          countedQty: 0,
        },
      });
    }

    logger.info({
      action: 'OPNAME_START',
      opnameId: opname.id,
      opnameNumber,
      outletId: payload.outletId,
      userId,
    });

    return opnameNumber;
  }

  /**
   * Update opname item with counted quantity
   */
  async updateOpnameItem(
    opnameId: string,
    productId: string,
    countedQty: number,
    notes?: string
  ): Promise<void> {
    const item = await prisma.stockOpnameItem.findUnique({
      where: { opnameId_productId: { opnameId, productId } },
    });

    if (!item) {
      throw new Error(`Opname item not found for product ${productId}`);
    }

    const variance = countedQty - item.systemQty;

    await prisma.stockOpnameItem.update({
      where: { id: item.id },
      data: {
        countedQty,
        variance,
        notes,
      },
    });

    logger.info({
      action: 'OPNAME_ITEM_UPDATE',
      opnameId,
      productId,
      systemQty: item.systemQty,
      countedQty,
      variance,
    });
  }

  /**
   * Complete opname and create adjustments
   */
  async completeOpname(opnameId: string, approvedBy: string): Promise<void> {
    return prisma.$transaction(async (tx: any) => {
      const opname = await tx.stockOpname.findUnique({
        where: { id: opnameId },
        include: { items: true },
      });

      if (!opname) {
        throw new Error('Opname not found');
      }

      // Create adjustment for variances
      const adjustmentNumber = `ADJ-${Date.now()}`;
      const adjustment = await tx.inventoryAdjustment.create({
        data: {
          adjNumber: adjustmentNumber,
          adjustmentDate: new Date(),
          reason: 'STOCK_OPNAME',
          type: 'OPNAME',
          outletId: opname.outletId,
          approvedBy,
          approvalDate: new Date(),
          notes: `Stock Opname: ${opname.opnameNumber}`,
        },
      });

      // Process each item with variance
      for (const item of opname.items) {
        if (item.variance !== 0) {
          // Get current inventory
          const inventory = await tx.inventory.findUnique({
            where: {
              productId_outletId: { productId: item.productId, outletId: opname.outletId },
            },
          });

          if (!inventory) continue;

          const newQty = inventory.quantity + item.variance;

          // Update inventory
          await tx.inventory.update({
            where: { id: inventory.id },
            data: { quantity: newQty },
          });

          // Create adjustment item
          await tx.inventoryAdjustmentItem.create({
            data: {
              adjustmentId: adjustment.id,
              productId: item.productId,
              qtyBefore: inventory.quantity,
              adjustmentQty: item.variance,
              qtyAfter: newQty,
              reason: `Opname variance: ${item.systemQty} → ${item.countedQty}`,
            },
          });

          // Record ledger entry
          const product = await tx.product.findUnique({ where: { id: item.productId } });
          
          await tx.inventoryLedger.create({
            data: {
              inventoryId: inventory.id,
              productId: item.productId,
              outletId: opname.outletId,
              type: LedgerEntryType.OPNAME,
              quantityDelta: item.variance,
              quantityBefore: inventory.quantity,
              quantityAfter: newQty,
              unitCost: product?.costPrice,
              referenceType: 'STOCK_OPNAME',
              referenceId: opname.opnameNumber,
              notes: `Variance: ${item.countedQty - item.systemQty}`,
            },
          });
        }
      }

      // Mark opname as completed
      await tx.stockOpname.update({
        where: { id: opnameId },
        data: {
          status: OpnameStatus.COMPLETED,
          completedDate: new Date(),
          approvedBy,
        },
      });

      logger.info({
        action: 'OPNAME_COMPLETE',
        opnameId,
        opnameNumber: opname.opnameNumber,
        adjustmentNumber,
        outletId: opname.outletId,
      });
    });
  }

  /**
   * Get opname details
   */
  async getOpnameDetails(opnameId: string) {
    return prisma.stockOpname.findUnique({
      where: { id: opnameId },
      include: {
        items: {
          include: { product: { select: { name: true, sku: true } } },
        },
      },
    });
  }

  /**
   * Get opname variance report
   */
  async getOpnameVariances(opnameId: string) {
    const items = await prisma.stockOpnameItem.findMany({
      where: {
        opnameId,
        variance: { not: 0 },
      },
      include: {
        product: { select: { name: true, sku: true, costPrice: true } },
      },
    });

    return items.map((item: any) => ({
      productId: item.productId,
      productName: item.product.name,
      productSku: item.product.sku,
      systemQty: item.systemQty,
      countedQty: item.countedQty,
      variance: item.variance,
      estimatedValue: item.variance * Number(item.product.costPrice),
    }));
  }
}

export const stockOpnameService = new StockOpnameService();
