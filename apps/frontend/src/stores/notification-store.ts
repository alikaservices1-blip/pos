import { create } from "zustand";
import { createSelectors } from "./store-utils";

export type ToastMessage = { title: string; description?: string; type?: "success" | "error" | "info" };
export type Toast = ToastMessage & { id: string };

type NotificationState = {
  toasts: Toast[];
  show: (toast: ToastMessage) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const TOAST_DEDUPE_MS = 750;
const NOTIFICATION_POPUPS_ENABLED = false;
const createToastKey = (toast: ToastMessage) => `${toast.type ?? "info"}:${toast.title}:${toast.description ?? ""}`;
const recentToastTimes = new Map<string, number>();

const notificationStore = create<NotificationState>((set, get) => ({
  toasts: [],
  show: (toast) => {
    if (!NOTIFICATION_POPUPS_ENABLED) return;

    const key = createToastKey(toast);
    const now = Date.now();
    const lastShownAt = recentToastTimes.get(key) ?? 0;
    const isVisible = get().toasts.some((visibleToast) => createToastKey(visibleToast) === key);

    if (isVisible || now - lastShownAt < TOAST_DEDUPE_MS) return;

    const id = crypto.randomUUID();
    recentToastTimes.set(key, now);
    set({ toasts: [...get().toasts, { ...toast, id }] });
    window.setTimeout(() => get().remove(id), 3500);
  },
  remove: (id) => set({ toasts: get().toasts.filter((toast) => toast.id !== id) }),
  clear: () => set({ toasts: [] })
}));

export const useNotificationStore = createSelectors(notificationStore);

export const notificationSelectors = {
  toasts: (state: NotificationState) => state.toasts,
  toastCount: (state: NotificationState) => state.toasts.length
};
