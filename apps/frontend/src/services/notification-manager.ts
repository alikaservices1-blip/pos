import { normalizeError, type NormalizedAppError } from "../lib/app-error";
import { useNotificationStore, type ToastMessage } from "../stores/notification-store";

type NotificationOptions = {
  dedupeMs?: number;
  key?: string;
};

const DEFAULT_DEDUPE_MS = 2500;
const NOTIFICATION_POPUPS_ENABLED = false;
const lastNotifications = new Map<string, number>();

const shouldNotify = (key: string, dedupeMs: number) => {
  const now = Date.now();
  const lastShownAt = lastNotifications.get(key);

  if (lastShownAt !== undefined && now - lastShownAt < dedupeMs) return false;

  lastNotifications.set(key, now);
  return true;
};

const notify = (toast: ToastMessage, options: NotificationOptions = {}) => {
  if (!NOTIFICATION_POPUPS_ENABLED) return;

  const key = options.key ?? `${toast.type ?? "info"}:${toast.title}:${toast.description ?? ""}`;
  if (!shouldNotify(key, options.dedupeMs ?? DEFAULT_DEDUPE_MS)) return;
  useNotificationStore.getState().show(toast);
};

const errorTitle = (error: NormalizedAppError) => {
  if (error.code === "OFFLINE") return "Offline mode";
  if (error.code === "AUTH_REQUIRED") return "Session expired";
  if (error.code === "FORBIDDEN") return "Access denied";
  if (error.code === "VALIDATION_ERROR") return "Check your input";
  if (error.code === "RATE_LIMITED") return "Slow down";
  return "Request failed";
};

export const notificationManager = {
  show: notify,
  success: (title: string, description?: string, options?: NotificationOptions) => notify({ title, description, type: "success" }, options),
  info: (title: string, description?: string, options?: NotificationOptions) => notify({ title, description, type: "info" }, options),
  error: (error: unknown, options?: NotificationOptions) => {
    const normalized = normalizeError(error);
    if (normalized.isCanceled) return;
    notify(
      {
        title: errorTitle(normalized),
        description: normalized.userMessage,
        type: "error"
      },
      {
        key: options?.key ?? `${normalized.code}:${normalized.status ?? "none"}:${normalized.userMessage}`,
        dedupeMs: options?.dedupeMs
      }
    );
  }
};
