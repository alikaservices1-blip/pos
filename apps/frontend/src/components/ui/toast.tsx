import { useMemo } from "react";
import { useNotificationStore, type ToastMessage } from "../../stores/notification-store";

export type { ToastMessage };

export const useToast = () => {
  const show = useNotificationStore((state) => state.show);
  const remove = useNotificationStore((state) => state.remove);

  return useMemo(() => ({ show, remove }), [remove, show]);
};

export const ToastViewport = () => {
  return null;
};
