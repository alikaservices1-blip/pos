import { prisma } from '../../shared/prisma.js';
import { AlertStatus } from '@prisma/client';
import { logger } from '../../shared/logger.js';

/**
 * Manages low stock alerts and monitoring
 * Monitors inventory levels and triggers alerts when below thresholds
 */
export class LowStockAlertService {
  /**
   * Check and create low stock alerts for an outlet
   */
  async checkLowStock(outletId: string): Promise<number> {
    const inventories = await prisma.inventory.findMany({
      where: { outletId },
      include: { product: true },
    });

    let alertCount = 0;

    for (const inv of inventories) {
      const isLow = inv.quantity <= inv.product.minimumStock;

      // Check if alert already exists
      const existingAlert = await prisma.lowStockAlert.findFirst({
        where: {
          inventoryId: inv.id,
          status: AlertStatus.ACTIVE,
        },
      });

      if (isLow && !existingAlert) {
        // Create new alert
        await prisma.lowStockAlert.create({
          data: {
            inventoryId: inv.id,
            productId: inv.productId,
            outletId,
            threshold: inv.product.minimumStock,
            currentQty: inv.quantity,
            status: AlertStatus.ACTIVE,
            notes: `Stock level ${inv.quantity} is at or below minimum ${inv.product.minimumStock}`,
          },
        });

        alertCount++;

        logger.warn({
          action: 'LOW_STOCK_ALERT',
          productId: inv.productId,
          outletId,
          currentQty: inv.quantity,
          minimumStock: inv.product.minimumStock,
        });
      } else if (!isLow && existingAlert) {
        // Resolve alert if stock is back to normal
        await prisma.lowStockAlert.update({
          where: { id: existingAlert.id },
          data: { status: AlertStatus.RESOLVED },
        });
      }
    }

    return alertCount;
  }

  /**
   * Get active low stock alerts
   */
  async getActiveAlerts(outletId?: string) {
    return prisma.lowStockAlert.findMany({
      where: {
        status: AlertStatus.ACTIVE,
        ...(outletId && { outletId }),
      },
      include: {
        product: { select: { name: true, sku: true, minimumStock: true } },
        inventory: { select: { quantity: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Acknowledge alert
   */
  async acknowledgeAlert(alertId: string): Promise<void> {
    const alert = await prisma.lowStockAlert.findUnique({ where: { id: alertId } });

    if (!alert) throw new Error('Alert not found');

    await prisma.lowStockAlert.update({
      where: { id: alertId },
      data: { status: AlertStatus.ACKNOWLEDGED },
    });

    logger.info({ action: 'ALERT_ACKNOWLEDGE', alertId });
  }

  /**
   * Dismiss alert
   */
  async dismissAlert(alertId: string, reason?: string): Promise<void> {
    const alert = await prisma.lowStockAlert.findUnique({ where: { id: alertId } });

    if (!alert) throw new Error('Alert not found');

    await prisma.lowStockAlert.update({
      where: { id: alertId },
      data: {
        status: AlertStatus.DISMISSED,
        notes: reason ? `Dismissed: ${reason}` : 'Dismissed',
      },
    });

    logger.info({ action: 'ALERT_DISMISS', alertId, reason });
  }

  /**
   * Get critical stock items (stock < 50% of minimum)
   */
  async getCriticalStock(outletId: string) {
    const inventory = await prisma.inventory.findMany({
      where: { outletId },
      include: { product: true },
    });

    return inventory
      .filter((inv: any) => inv.quantity < inv.product.minimumStock * 0.5)
      .map((inv: any) => ({
        productId: inv.productId,
        productName: inv.product.name,
        productSku: inv.product.sku,
        currentQty: inv.quantity,
        minimumStock: inv.product.minimumStock,
        criticalLevel: Math.floor(inv.product.minimumStock * 0.5),
        status: 'CRITICAL',
      }));
  }

  /**
   * Get alert statistics
   */
  async getAlertStats(outletId?: string) {
    const alerts = await prisma.lowStockAlert.findMany({
      where: outletId ? { outletId } : {},
    });

    return {
      total: alerts.length,
      active: alerts.filter((a: any) => a.status === AlertStatus.ACTIVE).length,
      acknowledged: alerts.filter((a: any) => a.status === AlertStatus.ACKNOWLEDGED).length,
      resolved: alerts.filter((a: any) => a.status === AlertStatus.RESOLVED).length,
      dismissed: alerts.filter((a: any) => a.status === AlertStatus.DISMISSED).length,
    };
  }
}

export const lowStockAlertService = new LowStockAlertService();
