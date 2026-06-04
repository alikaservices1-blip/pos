import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authAdminQueryKeys } from "../../services/auth-admin-api";
import { dashboardQueryKeys } from "../../hooks/use-dashboard-data";
import { inventoryQueryKeys } from "../../services/inventory-api";
import { masterQueryKeys } from "../../services/master-api";
import { productQueryKeys } from "../../services/product-api";
import { socket } from "../../services/socket";
import { useAuthStore } from "../../stores/auth-store";

export const RealtimeListener = () => {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);

  useEffect(() => {
    if (!accessToken) {
      socket.disconnect();
      return;
    }

    if (!socket.connected) socket.connect();

    const refreshSalesData = () => {
      void queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: inventoryQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: productQueryKeys.all });
    };

    const refreshProductData = () => {
      void queryClient.invalidateQueries({ queryKey: productQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: inventoryQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all });
    };

    const refreshMasterData = () => {
      void queryClient.invalidateQueries({ queryKey: masterQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: productQueryKeys.masters() });
    };

    const refreshAuthData = () => {
      void queryClient.invalidateQueries({ queryKey: authAdminQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: masterQueryKeys.all });
    };

    socket.on("transaction:created", refreshSalesData);
    socket.on("stock:movement", refreshSalesData);
    socket.on("product:changed", refreshProductData);
    socket.on("master:changed", refreshMasterData);
    socket.on("auth:changed", refreshAuthData);

    return () => {
      socket.off("transaction:created", refreshSalesData);
      socket.off("stock:movement", refreshSalesData);
      socket.off("product:changed", refreshProductData);
      socket.off("master:changed", refreshMasterData);
      socket.off("auth:changed", refreshAuthData);
    };
  }, [accessToken, queryClient]);

  return null;
};

