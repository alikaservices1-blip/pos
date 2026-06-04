import { api } from "./api";

export type Product = {
  id: string;
  sku: string;
  barcode?: string | null;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  costPrice: string;
  sellingPrice: string;
  minimumStock: number;
  isActive?: boolean;
  category?: { id: string; name: string };
  unit?: { id: string; name: string; symbol?: string };
  inventories?: { quantity: number }[];
};

export type MasterOption = { id: string; name: string; symbol?: string };

export type PaginatedResponse<T> = {
  data: T[];
  meta?: { total: number; page: number; limit: number; totalPages: number };
};

export const productQueryKeys = {
  all: ["products"] as const,
  lists: () => [...productQueryKeys.all, "list"] as const,
  list: (search: string) => [...productQueryKeys.lists(), { search }] as const,
  masters: () => [...productQueryKeys.all, "masters"] as const
};

export const productApi = {
  async list(search: string, signal?: AbortSignal) {
    const response = await api.get<PaginatedResponse<Product>>("/products", { params: { search }, signal });
    return response.data;
  },
  async masters(signal?: AbortSignal) {
    const [categories, units] = await Promise.all([
      api.get<{ data: MasterOption[] }>("/master/categories", { signal }),
      api.get<{ data: MasterOption[] }>("/master/units", { signal })
    ]);

    return { categories: categories.data.data, units: units.data.data };
  },
  async create(formData: FormData) {
    const response = await api.post<Product>("/products", formData, { headers: { "Content-Type": "multipart/form-data" } });
    return response.data;
  },
  async update(id: string, formData: FormData) {
    const response = await api.put<Product>(`/products/${id}`, formData, { headers: { "Content-Type": "multipart/form-data" } });
    return response.data;
  },
  async delete(id: string) {
    const response = await api.delete<Product>(`/products/${id}`);
    return response.data;
  }
};
