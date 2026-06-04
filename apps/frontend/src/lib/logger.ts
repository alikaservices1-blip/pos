import { normalizeError } from "./app-error";

type LogContext = Record<string, unknown>;

const isProduction = import.meta.env.PROD;

export const logger = {
  info: (message: string, context?: LogContext) => {
    if (!isProduction) console.info(message, context ?? "");
  },
  warn: (message: string, context?: LogContext) => {
    if (!isProduction) console.warn(message, context ?? "");
  },
  error: (error: unknown, context?: LogContext) => {
    const normalized = normalizeError(error, context?.source === "render" ? "render" : "unknown");

    if (!isProduction) {
      console.error(normalized.userMessage, {
        code: normalized.code,
        status: normalized.status,
        source: normalized.source,
        technicalMessage: normalized.technicalMessage,
        details: normalized.details,
        ...context
      });
    }

    // Production logging hook: send this payload to Sentry, Datadog, or your own log collector.
  }
};
