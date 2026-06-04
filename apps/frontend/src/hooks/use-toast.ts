import { useCallback, useMemo, useRef } from "react";
import { type ToastMessage } from "../components/ui/toast";
import { useNotificationStore } from "../stores/notification-store";

export type { ToastMessage };

/**
 * Enhanced toast hook with duplicate prevention
 * Prevents the same toast from showing multiple times within a debounce window
 */
export const useToast = (debounceMs: number = 500) => {
  const showToast = useNotificationStore((state) => state.show);
  const removeToast = useNotificationStore((state) => state.remove);
  const lastToastsRef = useRef<Map<string, number>>(new Map());

  const createKey = useCallback((toast: ToastMessage): string => `${toast.type ?? "info"}:${toast.title}:${toast.description ?? ""}`, []);

  const show = useCallback(
    (toast: ToastMessage) => {
      const key = createKey(toast);
      const now = Date.now();
      const lastTime = lastToastsRef.current.get(key) ?? 0;

      // Only show if debounce window has passed
      if (now - lastTime >= debounceMs) {
        lastToastsRef.current.set(key, now);
        showToast(toast);
      }
    },
    [createKey, debounceMs, showToast]
  );

  return useMemo(
    () => ({
      show,
      remove: removeToast
    }),
    [removeToast, show]
  );
};
