import { prisma } from '../../shared/prisma.js';
import { StockMovementType, LedgerEntryType } from '@prisma/client';
import { logger } from '../../shared/logger.js';

interface StockInPayload {
  productId: string;
  outletId: string;
  quantity: number;
  reference?: string;
  notes?: string;
}

interface StockOutPayload {
  productId: string;
  outletId: string;
  quantity: number;
  reference?: string;
  notes?: string;
}

interface StockTransferPayload {
  fromOutletId: string;
  toOutletId: string;
  items: {
    productId: string;
    quantity: number;
  }[];
  reference?: string;
  notes?: string;
}

/**
 * Manages stock movements and inventory transactions
 * Ensures transactional integrity for all stock operations
 */
export class StockMovementService {
  /**
   * Record stock in (purchase, return, etc.)
   */
  async stockIn(payload: StockInPayload, userId: string): Promise<void> {
    return prisma.$transaction(async (tx: any) => {
      const { productId, outletId, quantity, reference, notes } = payload;

      // Get product to validate
      const product = await tx.product.findUnique({
        where: { id: productId },
      });

      if (!product) {
        throw new Error(`Product ${productId} not found`);
      }

      // Get or create inventory record
      let inventory = await tx.inventory.findUnique({
        where: { productId_outletId: { productId, outletId } },
      });

      if (!inventory) {
        inventory = await tx.inventory.create({
          data: {
            productId,
            outletId,
            quantity: 0,
            reserved: 0,
          },
        });
      }

      const previousQty = inventory.quantity;
      const newQty = previousQty + quantity;

      // Update inventory
      await tx.inventory.update({
        where: { id: inventory.id },
        data: { quantity: newQty },
      });

      // Record stock movement
      await tx.stockMovement.create({
        data: {
          productId,
          outletId,
          type: StockMovementType.IN,
          quantity,
          reference,
          notes,
        },
      });

      // Record inventory ledger entry
      await tx.inventoryLedger.create({
        data: {
          inventoryId: inventory.id,
          productId,
          outletId,
          type: LedgerEntryType.PURCHASE,
          quantityDelta: quantity,
          quantityBefore: previousQty,
          quantityAfter: newQty,
          unitCost: product.costPrice,
          referenceType: 'STOCK_IN',
          referenceId: reference,
          notes,
        },
      });

      // Log action
      logger.info({
        action: 'STOCK_IN',
        productId,
        outletId,
        quantity,
        previousQty,
        newQty,
        userId,
      });
    });
  }

  /**
   * Record stock out (sale, damage, etc.)
   */
  async stockOut(payload: StockOutPayload, userId: string): Promise<void> {
    return prisma.$transaction(async (tx: any) => {
      const { productId, outletId, quantity, reference, notes } = payload;

      const inventory = await tx.inventory.findUnique({
        where: { productId_outletId: { productId, outletId } },
      });

      if (!inventory) {
        throw new Error(`Inventory not found for product ${productId} at outlet ${outletId}`);
      }

      if (inventory.quantity < quantity) {
        throw new Error(`Insufficient stock. Available: ${inventory.quantity}, Requested: ${quantity}`);
      }

      const previousQty = inventory.quantity;
      const newQty = previousQty - quantity;

      // Update inventory
      await tx.inventory.update({
        where: { id: inventory.id },
        data: { quantity: newQty },
      });

      // Record stock movement
      await tx.stockMovement.create({
        data: {
          productId,
          outletId,
          type: StockMovementType.OUT,
          quantity: -quantity,
          reference,
          notes,
        },
      });

      // Record inventory ledger entry
      const product = await tx.product.findUnique({ where: { id: productId } });
      
      await tx.inventoryLedger.create({
        data: {
          inventoryId: inventory.id,
          productId,
          outletId,
          type: LedgerEntryType.SALE,
          quantityDelta: -quantity,
          quantityBefore: previousQty,
          quantityAfter: newQty,
          unitCost: product?.costPrice,
          referenceType: 'STOCK_OUT',
          referenceId: reference,
          notes,
        },
      });

      logger.info({
        action: 'STOCK_OUT',
        productId,
        outletId,
        quantity,
        previousQty,
        newQty,
        userId,
      });
    });
  }

  /**
   * Transfer stock between outlets
   */
  async transferStock(payload: StockTransferPayload, userId: string): Promise<string> {
    const transferNumber = `TRF-${Date.now()}`;

    return prisma.$transaction(async (tx: any) => {
      const { fromOutletId, toOutletId, items, reference, notes } = payload;

      // Create transfer request record
      const transfer = await tx.inventoryTransferRequest.create({
        data: {
          transferNumber,
          fromOutletId,
          toOutletId,
          status: 'PENDING',
          requestDate: new Date(),
          notes,
        },
      });

      // Process each item
      for (const item of items) {
        const { productId, quantity } = item;

        // Stock out from source
        await this.stockOut(
          {
            productId,
            outletId: fromOutletId,
            quantity,
            reference: transferNumber,
            notes: `Transfer OUT to ${toOutletId}`,
          },
          userId
        );

        // Stock in to destination
        await this.stockIn(
          {
            productId,
            outletId: toOutletId,
            quantity,
            reference: transferNumber,
            notes: `Transfer IN from ${fromOutletId}`,
          },
          userId
        );

        // Record transfer item
        await tx.inventoryTransferItem.create({
          data: {
            transferId: transfer.id,
            productId,
            requestedQty: quantity,
            sentQty: quantity,
            receivedQty: quantity,
          },
        });
      }

      // Mark transfer as completed
      await tx.inventoryTransferRequest.update({
        where: { id: transfer.id },
        data: {
          status: 'COMPLETED',
          sentDate: new Date(),
          receivedDate: new Date(),
        },
      });

      logger.info({
        action: 'STOCK_TRANSFER',
        transferNumber,
        fromOutletId,
        toOutletId,
        itemCount: items.length,
        userId,
      });

      return transferNumber;
    });
  }

  /**
   * Validate stock availability
   */
  async validateStock(productId: string, outletId: string, quantity: number): Promise<boolean> {
    const inventory = await prisma.inventory.findUnique({
      where: { productId_outletId: { productId, outletId } },
    });

    return inventory ? inventory.quantity >= quantity : false;
  }

  /**
   * Get stock level
   */
  async getStockLevel(productId: string, outletId: string) {
    return prisma.inventory.findUnique({
      where: { productId_outletId: { productId, outletId } },
      include: {
        product: {
          select: {
            sku: true,
            name: true,
            minimumStock: true,
          },
        },
      },
    });
  }

  /**
   * Get stock movement history
   */
  async getStockMovementHistory(
    productId: string,
    outletId: string,
    fromDate: Date,
    toDate: Date,
    limit: number = 100
  ) {
    return prisma.stockMovement.findMany({
      where: {
        productId,
        outletId,
        createdAt: {
          gte: fromDate,
          lte: toDate,
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Get inventory ledger
   */
  async getInventoryLedger(
    productId: string,
    outletId: string,
    fromDate: Date,
    toDate: Date,
    limit: number = 100
  ) {
    return prisma.inventoryLedger.findMany({
      where: {
        productId,
        outletId,
        createdAt: {
          gte: fromDate,
          lte: toDate,
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}

export const stockMovementService = new StockMovementService();
