import type { AxiosRequestConfig } from "axios";
import { api } from "./api";

export type PaymentMethod = "CASH" | "CARD" | "QRIS" | "TRANSFER" | "E_WALLET";
export type TransactionStatus = "HOLD" | "COMPLETED" | "VOID" | "REFUNDED";

export type DashboardFilters = {
  days?: number;
  outletId?: string;
};

export type SalesSummary = {
  grossSales: number;
  discountAmount: number;
  taxAmount: number;
  netSales: number;
  transactionCount: number;
  itemCount: number;
  averageBasket: number;
};

export type DashboardPayment = {
  method: PaymentMethod;
  amount: number;
};

export type RecentTransaction = {
  id: string;
  invoiceNumber: string;
  status: TransactionStatus;
  grandTotal: number;
  paidAmount: number;
  createdAt: string;
  cashier?: { id: string; name: string } | null;
  outlet?: { id: string; name: string } | null;
  payments: DashboardPayment[];
};

export type TransactionSummary = {
  total: number;
  completed: number;
  hold: number;
  void: number;
  refunded: number;
  recentTransactions: RecentTransaction[];
};

export type LowStockProduct = {
  inventoryId: string;
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  minimumStock: number;
  outletId: string;
  outletName: string;
};

export type LowStockProducts = {
  count: number;
  products: LowStockProduct[];
};

export type RevenueChartPoint = {
  date: string;
  total: number;
  transactionCount: number;
};

export type TopSellingProduct = {
  product: {
    id: string;
    sku: string;
    name: string;
    sellingPrice: number;
  } | null;
  quantity: number;
  total: number;
};

export type PaymentDistributionItem = {
  method: PaymentMethod;
  amount: number;
  count: number;
  percentage: number;
};

export type DashboardOverview = {
  salesSummary: SalesSummary;
  transactionSummary: TransactionSummary;
  lowStockProducts: LowStockProducts;
  revenueChart: RevenueChartPoint[];
  topSellingProducts: TopSellingProduct[];
  paymentDistribution: PaymentDistributionItem[];
};

const requestConfig = (filters?: DashboardFilters, signal?: AbortSignal): AxiosRequestConfig => ({
  params: filters,
  signal
});

export const dashboardApi = {
  overview: async (filters?: DashboardFilters, signal?: AbortSignal) => {
    const { data } = await api.get<DashboardOverview>("/dashboard/overview", requestConfig(filters, signal));
    return data;
  },
  salesSummary: async (filters?: DashboardFilters, signal?: AbortSignal) => {
    const { data } = await api.get<SalesSummary>("/dashboard/sales-summary", requestConfig(filters, signal));
    return data;
  },
  transactionSummary: async (filters?: DashboardFilters, signal?: AbortSignal) => {
    const { data } = await api.get<TransactionSummary>("/dashboard/transaction-summary", requestConfig(filters, signal));
    return data;
  },
  lowStockProducts: async (filters?: DashboardFilters, signal?: AbortSignal) => {
    const { data } = await api.get<LowStockProducts>("/dashboard/low-stock-products", requestConfig(filters, signal));
    return data;
  },
  revenueChart: async (filters?: DashboardFilters, signal?: AbortSignal) => {
    const { data } = await api.get<RevenueChartPoint[]>("/dashboard/revenue-chart", requestConfig(filters, signal));
    return data;
  },
  topSellingProducts: async (filters?: DashboardFilters, signal?: AbortSignal) => {
    const { data } = await api.get<TopSellingProduct[]>("/dashboard/top-selling-products", requestConfig(filters, signal));
    return data;
  },
  paymentDistribution: async (filters?: DashboardFilters, signal?: AbortSignal) => {
    const { data } = await api.get<PaymentDistributionItem[]>("/dashboard/payment-distribution", requestConfig(filters, signal));
    return data;
  }
};
