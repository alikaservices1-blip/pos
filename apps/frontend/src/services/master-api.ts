import { api } from "./api";
import type { PaginatedResponse } from "./product-api";

export type MasterEntity = "categories" | "suppliers" | "customers" | "taxes" | "discounts" | "units" | "outlets" | "roles" | "permissions";

export type Customer = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  loyaltyPoint: number;
  createdAt?: string;
};

export type Outlet = {
  id: string;
  code: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  isActive: boolean;
};

export type Supplier = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
};

export type Category = { id: string; name: string };
export type Unit = { id: string; name: string; symbol: string };
export type Tax = { id: string; name: string; rate: string | number; isActive: boolean };
export type Discount = { id: string; name: string; code?: string | null; percentage?: string | number | null; amount?: string | number | null; isActive: boolean };
export type Permission = { id: string; action: string; subject: string; description?: string | null };
export type RolePermission = { permissionId: string; permission: Permission };
export type Role = { id: string; name: string; description?: string | null; permissions?: RolePermission[] };

export type MasterRecordMap = {
  categories: Category;
  suppliers: Supplier;
  customers: Customer;
  taxes: Tax;
  discounts: Discount;
  units: Unit;
  outlets: Outlet;
  roles: Role;
  permissions: Permission;
};

export const masterQueryKeys = {
  all: ["master"] as const,
  list: (entity: MasterEntity, search = "") => [...masterQueryKeys.all, entity, { search }] as const,
  rolePermissions: (roleId: string) => [...masterQueryKeys.all, "roles", roleId, "permissions"] as const
};

export const masterApi = {
  async list<T extends MasterEntity>(entity: T, search = "", signal?: AbortSignal) {
    const response = await api.get<PaginatedResponse<MasterRecordMap[T]>>(`/master/${entity}`, { params: { search, limit: 100 }, signal });
    return response.data;
  },
  async create<T extends MasterEntity>(entity: T, payload: Partial<MasterRecordMap[T]>) {
    const response = await api.post<MasterRecordMap[T]>(`/master/${entity}`, payload);
    return response.data;
  },
  async update<T extends MasterEntity>(entity: T, id: string, payload: Partial<MasterRecordMap[T]>) {
    const response = await api.put<MasterRecordMap[T]>(`/master/${entity}/${id}`, payload);
    return response.data;
  },
  async remove<T extends MasterEntity>(entity: T, id: string) {
    const response = await api.delete<MasterRecordMap[T]>(`/master/${entity}/${id}`);
    return response.data;
  },
  async rolePermissions(roleId: string, signal?: AbortSignal) {
    const response = await api.get<Role>(`/master/roles/${roleId}/permissions`, { signal });
    return response.data;
  },
  async updateRolePermissions(roleId: string, permissionIds: string[]) {
    const response = await api.put<Role>(`/master/roles/${roleId}/permissions`, { permissionIds });
    return response.data;
  }
};
