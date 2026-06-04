import type { Request, Response } from "express";
import { prisma } from "../../../shared/prisma.js";
import { emitRealtime } from "../../../shared/socket.js";

export class InventoryController {
  list = async (_req: Request, res: Response) => {
    res.json(await prisma.inventory.findMany({ include: { product: true, outlet: true }, orderBy: { updatedAt: "desc" } }));
  };

  move = async (req: Request, res: Response) => {
    const { productId, outletId, type, quantity, reference, notes } = req.body;
    const movementQuantity = ["OUT", "SALE"].includes(type) ? -Math.abs(quantity) : Math.abs(quantity);
    const movement = await prisma.$transaction(async (tx) => {
      await tx.inventory.upsert({
        where: { productId_outletId: { productId, outletId } },
        create: { productId, outletId, quantity: movementQuantity },
        update: { quantity: { increment: movementQuantity } }
      });
      return tx.stockMovement.create({ data: { productId, outletId, type, quantity: movementQuantity, reference, notes } });
    });
    emitRealtime("stock:movement", movement);
    res.status(201).json(movement);
  };
}
