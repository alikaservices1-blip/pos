import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./shared/env.js";
import { logger } from "./shared/logger.js";
import { errorMiddleware } from "./interfaces/http/middlewares/error.middleware.js";
import { csrfProtection } from "./interfaces/http/middlewares/csrf.middleware.js";
import routes from "./interfaces/http/routes/index.js";

export const createApp = () => {
  const app = express();
  const health = (_req: express.Request, res: express.Response) => res.json({ status: "ok", uptime: process.uptime() });

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.get("/health", health);
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(csrfProtection);
  app.use(compression());
  app.use(pinoHttp({ logger }));
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));
  app.use("/uploads", express.static(env.UPLOAD_DIR));
  app.use("/api", routes);
  app.use(errorMiddleware);

  return app;
};
