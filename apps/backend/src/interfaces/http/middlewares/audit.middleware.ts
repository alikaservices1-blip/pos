import type { NextFunction, Request, Response } from "express";
import { prisma } from "../../../shared/prisma.js";

export const audit = (action: string, entity: string) => async (req: Request, _res: Response, next: NextFunction) => {
  if (req.user) {
    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action,
        entity,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
        metadata: { params: req.params, query: req.query }
      }
    });
  }
  next();
};
