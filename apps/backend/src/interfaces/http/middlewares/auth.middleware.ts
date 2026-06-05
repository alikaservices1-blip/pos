import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../../../shared/env.js";
import { AppError } from "../../../shared/errors.js";
import { prisma } from "../../../shared/prisma.js";
import type { AccessTokenPayload } from "../../../application/services/token.service.js";

const getBearerToken = (req: Request) => {
  const header = req.headers.authorization;
  return header?.startsWith("Bearer ") ? header.slice(7) : undefined;
};

export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
  const token = getBearerToken(req);
  if (!token) return next(new AppError(401, "Token tidak ditemukan", "UNAUTHENTICATED"));

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AccessTokenPayload;
    if (payload.type !== "access" || !payload.sid || !payload.jti) throw new AppError(401, "Token tidak valid", "INVALID_TOKEN");

    const [blacklisted, session, user] = await Promise.all([
      prisma.tokenBlacklist.findUnique({ where: { jti: payload.jti } }),
      prisma.authSession.findUnique({ where: { id: payload.sid } }),
      prisma.user.findUnique({
        where: { id: payload.sub },
        include: { role: { include: { permissions: { include: { permission: true } } } } }
      })
    ]);

    if (blacklisted) throw new AppError(401, "Token sudah dicabut", "TOKEN_REVOKED");
    if (!session || session.revokedAt || session.expiresAt <= new Date()) throw new AppError(401, "Session tidak aktif", "SESSION_EXPIRED");
    if (!user || user.status !== "ACTIVE") throw new AppError(401, "User tidak aktif", "UNAUTHENTICATED");

    await prisma.authSession.update({
      where: { id: session.id },
      data: {
        lastUsedAt: new Date(),
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"]
      }
    });

    req.auth = { userId: payload.sub, sessionId: payload.sid, jti: payload.jti };
    req.user = user;
    next();
  } catch (error) {
    next(error instanceof AppError ? error : new AppError(401, "Token tidak valid", "INVALID_TOKEN"));
  }
};

export const authorize = (action: string, subject: string | string[]) => (req: Request, _res: Response, next: NextFunction) => {
  const permissions = req.user?.role.permissions ?? [];
  const subjects = Array.isArray(subject) ? subject : [subject];
  const allowed = permissions.some((item) => {
    const permission = item.permission;
    return (
      (permission.action === "manage" && permission.subject === "all") ||
      (permission.action === action && subjects.includes(permission.subject))
    );
  });
  if (!allowed) return next(new AppError(403, "Akses ditolak", "FORBIDDEN"));
  next();
};

export const requirePermission = authorize;

export const requireRole =
  (...roles: string[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const role = req.user?.role.name;
    if (!role || !roles.includes(role)) return next(new AppError(403, "Role tidak diizinkan", "ROLE_FORBIDDEN"));
    next();
  };
