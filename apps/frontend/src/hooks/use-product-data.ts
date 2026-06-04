import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { productApi, productQueryKeys, type PaginatedResponse, type Product } from "../services/product-api";

type CreateProductVariables = {
  formData: FormData;
  optimisticProduct: Product;
};

type UpdateProductVariables = {
  id: string;
  formData: FormData;
  optimisticProduct: Product;
};

export const useProducts = (search: string) =>
  useQuery({
    queryKey: productQueryKeys.list(search),
    queryFn: ({ signal }) => productApi.list(search, signal),
    placeholderData: keepPreviousData
  });

export const useProductMasters = () =>
  useQuery({
    queryKey: productQueryKeys.masters(),
    queryFn: ({ signal }) => productApi.masters(signal),
    staleTime: 10 * 60_000
  });

export const useCreateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["products", "create"],
    mutationFn: ({ formData }: CreateProductVariables) => productApi.create(formData),
    onMutate: async ({ optimisticProduct }) => {
      await queryClient.cancelQueries({ queryKey: productQueryKeys.lists() });
      const previousLists = queryClient.getQueriesData<PaginatedResponse<Product>>({ queryKey: productQueryKeys.lists() });

      queryClient.setQueriesData<PaginatedResponse<Product>>({ queryKey: productQueryKeys.lists() }, (old) =>
        old ? { ...old, data: [optimisticProduct, ...old.data] } : old
      );

      return { previousLists, optimisticId: optimisticProduct.id };
    },
    onError: (_error, _variables, context) => {
      context?.previousLists.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSuccess: (created, _variables, context) => {
      queryClient.setQueriesData<PaginatedResponse<Product>>({ queryKey: productQueryKeys.lists() }, (old) =>
        old ? { ...old, data: old.data.map((product) => (product.id === context?.optimisticId ? created : product)) } : old
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: productQueryKeys.lists() });
    }
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["products", "update"],
    mutationFn: ({ id, formData }: UpdateProductVariables) => productApi.update(id, formData),
    onMutate: async ({ id, optimisticProduct }) => {
      await queryClient.cancelQueries({ queryKey: productQueryKeys.lists() });
      const previousLists = queryClient.getQueriesData<PaginatedResponse<Product>>({ queryKey: productQueryKeys.lists() });

      queryClient.setQueriesData<PaginatedResponse<Product>>({ queryKey: productQueryKeys.lists() }, (old) =>
        old ? { ...old, data: old.data.map((product) => (product.id === id ? { ...product, ...optimisticProduct, id } : product)) } : old
      );

      return { previousLists };
    },
    onError: (_error, _variables, context) => {
      context?.previousLists.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSuccess: (updated) => {
      queryClient.setQueriesData<PaginatedResponse<Product>>({ queryKey: productQueryKeys.lists() }, (old) =>
        old ? { ...old, data: old.data.map((product) => (product.id === updated.id ? updated : product)) } : old
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: productQueryKeys.lists() });
    }
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["products", "delete"],
    mutationFn: (id: string) => productApi.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: productQueryKeys.lists() });
      const previousLists = queryClient.getQueriesData<PaginatedResponse<Product>>({ queryKey: productQueryKeys.lists() });

      queryClient.setQueriesData<PaginatedResponse<Product>>({ queryKey: productQueryKeys.lists() }, (old) =>
        old ? { ...old, data: old.data.filter((product) => product.id !== id) } : old
      );

      return { previousLists };
    },
    onError: (_error, _variables, context) => {
      context?.previousLists.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: productQueryKeys.lists() });
    }
  });
};
