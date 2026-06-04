import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../../../shared/errors.js";
import { logger } from "../../../shared/logger.js";

export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    return res.status(422).json({
      message: "Validasi gagal",
      errors: error.flatten()
    });
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ message: error.message, code: error.code });
  }

  logger.error(error);
  return res.status(500).json({ message: "Internal server error", code: "INTERNAL_ERROR" });
};
