import type { Request, Response } from "express";
import { TransactionService } from "../../../application/services/transaction.service.js";

const transactionService = new TransactionService();

export class TransactionController {
  checkout = async (req: Request, res: Response) => {
    const outletId = req.body.outletId ?? req.user?.outletId;
    res.status(201).json(await transactionService.checkout({ ...req.body, outletId, cashierId: req.user!.id }));
  };

  list = async (req: Request, res: Response) => res.json(await transactionService.list(req.query));
}
