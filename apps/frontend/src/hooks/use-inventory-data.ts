import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { inventoryApi, inventoryQueryKeys, type StockMovementPayload } from "../services/inventory-api";
import { productQueryKeys } from "../services/product-api";

export const useInventory = () =>
  useQuery({
    queryKey: inventoryQueryKeys.list(),
    queryFn: ({ signal }) => inventoryApi.list(signal)
  });

export const useMoveStock = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["inventory", "move"],
    mutationFn: (payload: StockMovementPayload) => inventoryApi.move(payload),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: inventoryQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: productQueryKeys.all });
    }
  });
};
