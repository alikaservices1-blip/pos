import { prisma } from '../../shared/prisma.js';
import { PurchaseOrderStatus } from '@prisma/client';
import { logger } from '../../shared/logger.js';

interface CreatePOPayload {
  supplierId: string;
  outletId: string;
  estimatedDueDate: Date;
  items: {
    productId: string;
    quantity: number;
    unitPrice: number;
  }[];
  notes?: string;
}

interface ReceiveGoodsPayload {
  poId: string;
  items: {
    productId: string;
    receivedQty: number;
    acceptedQty: number;
    rejectedQty?: number;
    batchNumber?: string;
    expirationDate?: Date;
    unitCost: number;
  }[];
  notes?: string;
}

/**
 * Manages purchase order and goods receiving processes
 * Handles PO creation, approval, and receipt tracking
 */
export class PurchaseOrderService {
  /**
   * Create purchase order
   */
  async createPurchaseOrder(payload: CreatePOPayload): Promise<string> {
    const poNumber = `PO-${Date.now()}`;

    const totalAmount = payload.items.reduce((sum, item) => {
      return sum + item.quantity * item.unitPrice;
    }, 0);

    const po = await prisma.purchaseOrder.create({
      data: {
        poNumber,
        status: PurchaseOrderStatus.DRAFT,
        supplierId: payload.supplierId,
        outletId: payload.outletId,
        estimatedDueDate: payload.estimatedDueDate,
        totalAmount: totalAmount.toString(),
        notes: payload.notes,
      },
    });

    // Create PO items
    for (const item of payload.items) {
      const amount = item.quantity * item.unitPrice;
      
      await prisma.purchaseOrderItem.create({
        data: {
          poId: po.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice.toString(),
          amount: amount.toString(),
        },
      });
    }

    logger.info({
      action: 'PO_CREATE',
      poNumber,
      poId: po.id,
      itemCount: payload.items.length,
      totalAmount,
    });

    return poNumber;
  }

  /**
   * Submit purchase order for approval
   */
  async submitPO(poId: string): Promise<void> {
    const po = await prisma.purchaseOrder.findUnique({ where: { id: poId } });

    if (!po) throw new Error('PO not found');
    if (po.status !== PurchaseOrderStatus.DRAFT) {
      throw new Error('Only draft POs can be submitted');
    }

    await prisma.purchaseOrder.update({
      where: { id: poId },
      data: { status: PurchaseOrderStatus.SUBMITTED },
    });

    logger.info({ action: 'PO_SUBMIT', poId, poNumber: po.poNumber });
  }

  /**
   * Confirm purchase order
   */
  async confirmPO(poId: string): Promise<void> {
    const po = await prisma.purchaseOrder.findUnique({ where: { id: poId } });

    if (!po) throw new Error('PO not found');
    if (po.status !== PurchaseOrderStatus.SUBMITTED) {
      throw new Error('Only submitted POs can be confirmed');
    }

    await prisma.purchaseOrder.update({
      where: { id: poId },
      data: { status: PurchaseOrderStatus.CONFIRMED },
    });

    logger.info({ action: 'PO_CONFIRM', poId, poNumber: po.poNumber });
  }

  /**
   * Receive goods
   */
  async receiveGoods(payload: ReceiveGoodsPayload, userId: string): Promise<string> {
    const grNumber = `GR-${Date.now()}`;

    return prisma.$transaction(async (tx: any) => {
      const po = await tx.purchaseOrder.findUnique({
        where: { id: payload.poId },
        include: { items: true, outlet: true },
      });

      if (!po) throw new Error('PO not found');

      // Create goods receiving record
      const gr = await tx.goodsReceiving.create({
        data: {
          grNumber,
          poId: po.id,
          status: 'PENDING',
          outletId: po.outletId,
          receivedDate: new Date(),
          approvedBy: userId,
          notes: payload.notes,
        },
      });

      let totalAccepted = 0;
      let hasRejections = false;

      // Process received items
      for (const item of payload.items) {
        const poItem = po.items.find((pi: any) => pi.productId === item.productId);
        if (!poItem) continue;

        // Create GR item
        await tx.goodsReceivingItem.create({
          data: {
            grId: gr.id,
            productId: item.productId,
            quantity: item.receivedQty,
            acceptedQty: item.acceptedQty,
            rejectedQty: item.rejectedQty || 0,
            batchNumber: item.batchNumber,
            expirationDate: item.expirationDate,
            unitCost: item.unitCost.toString(),
          },
        });

        totalAccepted += item.acceptedQty;

        if (item.rejectedQty && item.rejectedQty > 0) {
          hasRejections = true;
        }

        // If there are accepted items, record stock in
        if (item.acceptedQty > 0) {
          // Get or create inventory
          let inventory = await tx.inventory.findUnique({
            where: {
              productId_outletId: { productId: item.productId, outletId: po.outletId },
            },
          });

          if (!inventory) {
            inventory = await tx.inventory.create({
              data: {
                productId: item.productId,
                outletId: po.outletId,
                quantity: 0,
              },
            });
          }

          const previousQty = inventory.quantity;
          const newQty = previousQty + item.acceptedQty;

          // Update inventory
          await tx.inventory.update({
            where: { id: inventory.id },
            data: { quantity: newQty },
          });

          // Record ledger entry
          const product = await tx.product.findUnique({ where: { id: item.productId } });
          
          await tx.inventoryLedger.create({
            data: {
              inventoryId: inventory.id,
              productId: item.productId,
              outletId: po.outletId,
              type: 'PURCHASE',
              quantityDelta: item.acceptedQty,
              quantityBefore: previousQty,
              quantityAfter: newQty,
              unitCost: item.unitCost.toString(),
              referenceType: 'GOODS_RECEIVING',
              referenceId: grNumber,
            },
          });

          // Create batch if batch number provided
          if (item.batchNumber) {
            await tx.batch.create({
              data: {
                productId: item.productId,
                batchNumber: item.batchNumber,
                trackingType: 'BATCH',
                expirationDate: item.expirationDate,
                quantity: item.acceptedQty,
                receivedDate: new Date(),
                supplier: po.supplier ? (await tx.supplier.findUnique({ where: { id: po.supplierId } }))?.name : undefined,
              },
            });
          }
        }

        // Update PO item received quantity
        await tx.purchaseOrderItem.update({
          where: { id: poItem.id },
          data: { receivedQty: (poItem.receivedQty || 0) + item.receivedQty },
        });
      }

      // Determine GR status
      const grStatus = hasRejections ? 'PARTIAL' : 'COMPLETED';
      
      await tx.goodsReceiving.update({
        where: { id: gr.id },
        data: { status: grStatus },
      });

      // Update PO status
      const allItemsReceived = po.items.every(
        (item: any) => item.receivedQty >= item.quantity
      );

      if (allItemsReceived) {
        await tx.purchaseOrder.update({
          where: { id: po.id },
          data: { status: 'RECEIVED', receivedDate: new Date() },
        });
      } else {
        await tx.purchaseOrder.update({
          where: { id: po.id },
          data: { status: 'PARTIALLY_RECEIVED' },
        });
      }

      logger.info({
        action: 'GOODS_RECEIVING',
        grNumber,
        poId: po.id,
        poNumber: po.poNumber,
        itemCount: payload.items.length,
        totalAccepted,
        userId,
      });

      return grNumber;
    });
  }

  /**
   * Get PO with items
   */
  async getPurchaseOrder(poId: string) {
    return prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: {
        items: {
          include: { product: { select: { name: true, sku: true } } },
        },
        supplier: true,
        outlet: true,
      },
    });
  }

  /**
   * Get supplier POs
   */
  async getSupplierPOs(supplierId: string, status?: PurchaseOrderStatus) {
    return prisma.purchaseOrder.findMany({
      where: {
        supplierId,
        ...(status && { status }),
      },
      include: {
        items: { select: { quantity: true, receivedQty: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Cancel PO
   */
  async cancelPO(poId: string, reason?: string): Promise<void> {
    const po = await prisma.purchaseOrder.findUnique({ where: { id: poId } });

    if (!po) throw new Error('PO not found');
    if (po.status === PurchaseOrderStatus.RECEIVED || po.status === PurchaseOrderStatus.CANCELLED) {
      throw new Error(`Cannot cancel PO with status ${po.status}`);
    }

    await prisma.purchaseOrder.update({
      where: { id: poId },
      data: { status: PurchaseOrderStatus.CANCELLED },
    });

    logger.info({ action: 'PO_CANCEL', poId, poNumber: po.poNumber, reason });
  }
}

export const purchaseOrderService = new PurchaseOrderService();
