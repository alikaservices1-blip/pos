import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../../shared/errors.js";

const cookieName = "pos_csrf";
const publicUnsafePaths = new Set(["/api/auth/login", "/api/auth/refresh", "/api/auth/forgot-password"]);
const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export const csrfProtection = (req: Request, res: Response, next: NextFunction) => {
  const existingToken = req.cookies?.[cookieName] as string | undefined;
  const csrfToken = existingToken ?? crypto.randomBytes(32).toString("base64url");
  if (!existingToken) {
    res.cookie(cookieName, csrfToken, {
      httpOnly: false,
      sameSite: "strict",
      secure: req.secure,
      path: "/"
    });
  }

  if (safeMethods.has(req.method) || publicUnsafePaths.has(req.path)) return next();

  const headerToken = req.headers["x-csrf-token"];
  if (headerToken !== csrfToken) return next(new AppError(403, "CSRF token tidak valid", "INVALID_CSRF_TOKEN"));
  next();
};
