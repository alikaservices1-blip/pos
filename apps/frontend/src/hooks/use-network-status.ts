import { useEffect, useRef, useSyncExternalStore } from "react";
import { onlineManager, useQueryClient } from "@tanstack/react-query";
import { notificationManager } from "../services/notification-manager";

const subscribe = (callback: () => void) => {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);

  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
};

const getSnapshot = () => navigator.onLine;

export const useNetworkStatus = () => useSyncExternalStore(subscribe, getSnapshot, () => true);

export const useNetworkRecovery = () => {
  const isOnline = useNetworkStatus();
  const queryClient = useQueryClient();
  const hasMountedRef = useRef(false);

  useEffect(() => {
    onlineManager.setOnline(isOnline);

    if (isOnline) {
      if (hasMountedRef.current) {
        notificationManager.success("Back online", "Refreshing the latest data.", { key: "network:online", dedupeMs: 5000 });
        void queryClient.invalidateQueries();
      }
    } else {
      notificationManager.info("Offline mode", "Requests will pause until the connection returns.", { key: "network:offline", dedupeMs: 5000 });
    }

    hasMountedRef.current = true;
  }, [isOnline, queryClient]);

  return isOnline;
};
