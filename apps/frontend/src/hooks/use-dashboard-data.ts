import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { dashboardApi, type DashboardFilters, type DashboardOverview, type RecentTransaction } from "../services/dashboard-api";
import { socket } from "../services/socket";

export const dashboardQueryKeys = {
  all: ["dashboard"] as const,
  overview: (filters?: DashboardFilters) => [...dashboardQueryKeys.all, "overview", filters ?? {}] as const,
  salesSummary: (filters?: DashboardFilters) => [...dashboardQueryKeys.all, "sales-summary", filters ?? {}] as const,
  transactionSummary: (filters?: DashboardFilters) => [...dashboardQueryKeys.all, "transaction-summary", filters ?? {}] as const,
  lowStockProducts: (filters?: DashboardFilters) => [...dashboardQueryKeys.all, "low-stock-products", filters ?? {}] as const,
  revenueChart: (filters?: DashboardFilters) => [...dashboardQueryKeys.all, "revenue-chart", filters ?? {}] as const,
  topSellingProducts: (filters?: DashboardFilters) => [...dashboardQueryKeys.all, "top-selling-products", filters ?? {}] as const,
  paymentDistribution: (filters?: DashboardFilters) => [...dashboardQueryKeys.all, "payment-distribution", filters ?? {}] as const
};

const DASHBOARD_STALE_TIME_MS = 60_000;
const DASHBOARD_REFETCH_INTERVAL_MS = 2 * 60_000;

const stableFilters = (filters?: DashboardFilters) => ({
  days: filters?.days ?? 7,
  outletId: filters?.outletId
});

const dashboardQueryOptions = <TData>(queryKey: QueryKey, queryFn: (signal: AbortSignal) => Promise<TData>) => ({
  queryKey,
  queryFn: ({ signal }: { signal: AbortSignal }) => queryFn(signal),
  staleTime: DASHBOARD_STALE_TIME_MS,
  refetchInterval: (query: { state: { error: unknown } }) => (query.state.error ? false : DASHBOARD_REFETCH_INTERVAL_MS),
  retry: 1,
  meta: { suppressGlobalErrorToast: true },
  placeholderData: (previousData: TData | undefined) => previousData
});

const coerceSocketTransaction = (payload: unknown): RecentTransaction | null => {
  if (!payload || typeof payload !== "object") return null;

  const item = payload as Partial<RecentTransaction>;
  if (!item.id || !item.invoiceNumber) return null;

  return {
    id: item.id,
    invoiceNumber: item.invoiceNumber,
    status: item.status ?? "COMPLETED",
    grandTotal: Number(item.grandTotal ?? 0),
    paidAmount: Number(item.paidAmount ?? item.grandTotal ?? 0),
    createdAt: item.createdAt ?? new Date().toISOString(),
    cashier: item.cashier ?? null,
    outlet: item.outlet ?? null,
    payments: item.payments ?? []
  };
};

const optimisticTransactionUpdate = (current: DashboardOverview | undefined, transaction: RecentTransaction): DashboardOverview | undefined => {
  if (!current || transaction.status !== "COMPLETED") return current;
  if (current.transactionSummary.recentTransactions.some((item) => item.id === transaction.id)) return current;

  return {
    ...current,
    salesSummary: {
      ...current.salesSummary,
      netSales: current.salesSummary.netSales + transaction.grandTotal,
      grossSales: current.salesSummary.grossSales + transaction.grandTotal,
      transactionCount: current.salesSummary.transactionCount + 1,
      averageBasket: current.salesSummary.transactionCount
        ? (current.salesSummary.netSales + transaction.grandTotal) / (current.salesSummary.transactionCount + 1)
        : transaction.grandTotal
    },
    transactionSummary: {
      ...current.transactionSummary,
      total: current.transactionSummary.total + 1,
      completed: current.transactionSummary.completed + 1,
      recentTransactions: [transaction, ...current.transactionSummary.recentTransactions].slice(0, 8)
    }
  };
};

export const useDashboardRealtimeUpdates = (filters?: DashboardFilters) => {
  const queryClient = useQueryClient();
  const normalizedFilters = useMemo(() => stableFilters(filters), [filters?.days, filters?.outletId]);

  useEffect(() => {
    if (!socket.connected) socket.connect();

    const overviewKey = dashboardQueryKeys.overview(normalizedFilters);

    const handleTransactionCreated = (payload: unknown) => {
      const transaction = coerceSocketTransaction(payload);
      if (transaction) {
        queryClient.setQueryData<DashboardOverview>(overviewKey, (current) => optimisticTransactionUpdate(current, transaction));
      }

      void queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all });
    };

    const handleStockMovement = () => {
      void queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lowStockProducts(normalizedFilters) });
      void queryClient.invalidateQueries({ queryKey: overviewKey });
    };

    socket.on("transaction:created", handleTransactionCreated);
    socket.on("stock:movement", handleStockMovement);

    return () => {
      socket.off("transaction:created", handleTransactionCreated);
      socket.off("stock:movement", handleStockMovement);
    };
  }, [normalizedFilters, queryClient]);
};

export const useDashboardOverview = (filters?: DashboardFilters) => {
  const normalizedFilters = useMemo(() => stableFilters(filters), [filters?.days, filters?.outletId]);

  useDashboardRealtimeUpdates(normalizedFilters);

  return useQuery(
    dashboardQueryOptions(dashboardQueryKeys.overview(normalizedFilters), (signal) => dashboardApi.overview(normalizedFilters, signal))
  );
};

export const useSalesSummary = (filters?: DashboardFilters) => {
  const normalizedFilters = useMemo(() => stableFilters(filters), [filters?.days, filters?.outletId]);
  return useQuery(dashboardQueryOptions(dashboardQueryKeys.salesSummary(normalizedFilters), (signal) => dashboardApi.salesSummary(normalizedFilters, signal)));
};

export const useTransactionSummary = (filters?: DashboardFilters) => {
  const normalizedFilters = useMemo(() => stableFilters(filters), [filters?.days, filters?.outletId]);
  return useQuery(dashboardQueryOptions(dashboardQueryKeys.transactionSummary(normalizedFilters), (signal) => dashboardApi.transactionSummary(normalizedFilters, signal)));
};

export const useLowStockProducts = (filters?: DashboardFilters) => {
  const normalizedFilters = useMemo(() => stableFilters(filters), [filters?.days, filters?.outletId]);
  return useQuery(dashboardQueryOptions(dashboardQueryKeys.lowStockProducts(normalizedFilters), (signal) => dashboardApi.lowStockProducts(normalizedFilters, signal)));
};

export const useRevenueChart = (filters?: DashboardFilters) => {
  const normalizedFilters = useMemo(() => stableFilters(filters), [filters?.days, filters?.outletId]);
  return useQuery(dashboardQueryOptions(dashboardQueryKeys.revenueChart(normalizedFilters), (signal) => dashboardApi.revenueChart(normalizedFilters, signal)));
};

export const useTopSellingProducts = (filters?: DashboardFilters) => {
  const normalizedFilters = useMemo(() => stableFilters(filters), [filters?.days, filters?.outletId]);
  return useQuery(dashboardQueryOptions(dashboardQueryKeys.topSellingProducts(normalizedFilters), (signal) => dashboardApi.topSellingProducts(normalizedFilters, signal)));
};

export const usePaymentDistribution = (filters?: DashboardFilters) => {
  const normalizedFilters = useMemo(() => stableFilters(filters), [filters?.days, filters?.outletId]);
  return useQuery(dashboardQueryOptions(dashboardQueryKeys.paymentDistribution(normalizedFilters), (signal) => dashboardApi.paymentDistribution(normalizedFilters, signal)));
};
