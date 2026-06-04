import { useEffect } from "react";
import { normalizeError } from "../../lib/app-error";
import { logger } from "../../lib/logger";
import { notificationManager } from "../../services/notification-manager";

export const GlobalErrorListener = () => {
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      const normalized = normalizeError(event.error ?? event.message, "unknown");
      logger.error(normalized, { source: "window.error", filename: event.filename, lineno: event.lineno, colno: event.colno });
      notificationManager.error(normalized, { key: `window:${normalized.code}:${normalized.message}`, dedupeMs: 5000 });
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const normalized = normalizeError(event.reason, "unknown");
      if (normalized.isCanceled) return;
      logger.error(normalized, { source: "unhandledrejection" });
      notificationManager.error(normalized, { key: `promise:${normalized.code}:${normalized.message}`, dedupeMs: 5000 });
    };

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
    };
  }, []);

  return null;
};
