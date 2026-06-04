import { memo, useCallback, useMemo } from "react";
import { AreaChart, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Area, Bar, ResponsiveContainer } from "recharts";
import { Activity, AlertTriangle, ArrowUpRight, Banknote, CreditCard, PackageCheck, ShoppingCart, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { CardSkeleton } from "../components/ui/skeleton";
import { DataTable } from "../components/ui/data-table";
import { useDashboardOverview } from "../hooks/use-dashboard-data";
import { useDashboardStore, type DashboardRange } from "../stores/dashboard-store";
import { formatCurrency } from "../lib/utils";
import type { PaymentMethod, RecentTransaction } from "../services/dashboard-api";
import type { PaymentDistributionItem, RevenueChartPoint } from "../services/dashboard-api";

const paymentLabels: Record<PaymentMethod, string> = {
  CASH: "Cash",
  CARD: "Card",
  QRIS: "QRIS",
  TRANSFER: "Transfer",
  E_WALLET: "Wallet"
};

const tooltipStyle = { borderRadius: 8, borderColor: "hsl(var(--border))" };

const RevenueTooltip = ({ active, label, payload }: { active?: boolean; label?: string; payload?: Array<{ value?: number | string }> }) => {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground shadow-lg">
      <p className="font-medium">{label}</p>
      <p className="mt-1">Total: {formatCurrency(Number(payload[0]?.value ?? 0))}</p>
    </div>
  );
};

const RevenueTrendChart = memo(({ data }: { data: RevenueChartPoint[] }) => (
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
      <XAxis dataKey="date" tickLine={false} axisLine={false} />
      <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `${Number(value) / 1000000}M`} />
      <Tooltip content={<RevenueTooltip />} />
      <Area dataKey="total" stroke="#04785e" fill="#04785e" fillOpacity={0.16} strokeWidth={2} isAnimationActive={false} />
    </AreaChart>
  </ResponsiveContainer>
));

type PaymentChartRow = Pick<PaymentDistributionItem, "amount" | "count" | "percentage"> & { method: string };

const PaymentMixChart = memo(({ data }: { data: PaymentChartRow[] }) => (
  <ResponsiveContainer width="100%" height="100%">
    <BarChart data={data}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
      <XAxis dataKey="method" tickLine={false} axisLine={false} />
      <YAxis tickLine={false} axisLine={false} />
      <Tooltip formatter={(value) => formatCurrency(Number(value))} contentStyle={tooltipStyle} />
      <Bar dataKey="amount" fill="#04785e" radius={[4, 4, 0, 0]} isAnimationActive={false} />
    </BarChart>
  </ResponsiveContainer>
));

export const DashboardPage = () => {
  const rangeDays = useDashboardStore((state) => state.rangeDays);
  const outletId = useDashboardStore((state) => state.outletId);
  const setRangeDays = useDashboardStore((state) => state.setRangeDays);
  const filters = useMemo(() => ({ days: rangeDays, outletId }), [outletId, rangeDays]);
  const { data, isLoading, isFetching, isError, error, refetch } = useDashboardOverview(filters);

  const salesSummary = data?.salesSummary;
  const transactionSummary = data?.transactionSummary;
  const lowStockProducts = data?.lowStockProducts;
  const chart = data?.revenueChart ?? [];

  // Memoize stats array to prevent unnecessary re-renders of child components
  const stats = useMemo(
    () => [
      {
        label: "Net Sales",
        value: salesSummary ? formatCurrency(salesSummary.netSales) : "-",
        helper: `${salesSummary?.itemCount ?? 0} items sold today`,
        icon: Banknote
      },
      {
        label: "Transactions",
        value: salesSummary?.transactionCount ?? "-",
        helper: `Avg basket ${formatCurrency(salesSummary?.averageBasket ?? 0)}`,
        icon: ShoppingCart
      },
      {
        label: "Low Stock",
        value: lowStockProducts?.count ?? "-",
        helper: "Products below minimum stock",
        icon: AlertTriangle
      },
      {
        label: "Completed Sales",
        value: transactionSummary?.completed ?? "-",
        helper: `${transactionSummary?.hold ?? 0} held transactions`,
        icon: Activity
      }
    ],
    [lowStockProducts?.count, salesSummary, transactionSummary?.completed, transactionSummary?.hold]
  );

  const paymentData = useMemo(
    () =>
      (data?.paymentDistribution ?? []).map((item) => ({
        method: paymentLabels[item.method],
        amount: item.amount,
        count: item.count,
        percentage: item.percentage
      })),
    [data?.paymentDistribution]
  );

  const summaryStats = useMemo(
    () => [
      { label: "Stock Alerts", value: String(lowStockProducts?.count ?? 0), icon: PackageCheck },
      { label: "Transactions Today", value: String(transactionSummary?.total ?? 0), icon: Users },
      { label: "Avg Basket", value: formatCurrency(salesSummary?.averageBasket ?? 0), icon: CreditCard }
    ],
    [lowStockProducts?.count, salesSummary?.averageBasket, transactionSummary?.total]
  );

  const recentTransactions = useMemo(() => transactionSummary?.recentTransactions ?? [], [transactionSummary?.recentTransactions]);
  const topProducts = useMemo(() => data?.topSellingProducts ?? [], [data?.topSellingProducts]);
  const getRecentTransactionKey = useCallback((row: RecentTransaction) => row.id, []);
  const recentTransactionColumns = useMemo(
    () => [
      { header: "Invoice", cell: (row: RecentTransaction) => <span className="font-medium">{row.invoiceNumber}</span> },
      { header: "Cashier", cell: (row: RecentTransaction) => row.cashier?.name ?? "Unknown" },
      {
        header: "Payment",
        cell: (row: RecentTransaction) => (
          <span className="inline-flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" /> {row.payments.length > 1 ? "Mixed" : paymentLabels[row.payments[0]?.method ?? "CASH"]}
          </span>
        )
      },
      { header: "Status", cell: (row: RecentTransaction) => <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">{row.status}</span> },
      { header: "Total", cell: (row: RecentTransaction) => formatCurrency(row.grandTotal), className: "text-right font-semibold", headerClassName: "text-right" }
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-normal">Operations Dashboard</h1>
          <p className="text-sm text-muted-foreground">Sales, stock, payments, and cashier activity across outlets.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 rounded-lg border bg-card p-1 text-center text-xs">
          {[
            { label: "Today", value: 1 },
            { label: "7D", value: 7 },
            { label: "30D", value: 30 }
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setRangeDays(item.value as DashboardRange)}
              className={`rounded-md px-3 py-2 font-medium ${
                rangeDays === item.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="rounded-md border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
          Dashboard data could not be loaded{error instanceof Error ? `: ${error.message}` : "."}
          <button className="ml-3 font-semibold text-primary" onClick={() => void refetch()}>
            Retry
          </button>
        </div>
      ) : null}

      {/* Stats Cards - Skeleton Loading */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.label} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="mt-2 truncate text-2xl font-bold">{stat.value}</p>
                  <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                    <ArrowUpRight className="h-3.5 w-3.5 text-primary" />
                    {stat.helper}
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <stat.icon className="h-5 w-5" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Revenue Trend & Top Products */}
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Revenue Trend</CardTitle>
              <CardDescription>{isFetching ? "Refreshing sales data..." : "Net sales captured from cashier transactions."}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-80">
            <RevenueTrendChart data={chart} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Top Products</CardTitle>
              <CardDescription>Highest quantity sold today.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {topProducts.length ? topProducts.map((item, index) => (
              <div key={`${item.product?.id ?? "unknown"}-${index}`} className="flex items-center justify-between gap-3 rounded-md bg-muted/70 p-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.product?.name ?? "Unknown product"}</p>
                  <p className="text-xs text-muted-foreground">Rank #{index + 1} - {formatCurrency(item.total)}</p>
                </div>
                <strong>{item.quantity}x</strong>
              </div>
            )) : <p className="text-sm text-muted-foreground">No completed sales in this period.</p>}
          </CardContent>
        </Card>
      </div>

      {/* Payment Mix & Recent Transactions */}
      <div className="grid gap-4 xl:grid-cols-[420px_1fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Payment Mix</CardTitle>
              <CardDescription>Channel distribution for settled sales.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-72">
            <PaymentMixChart data={paymentData} />
          </CardContent>
        </Card>

        <DataTable
          data={recentTransactions}
          isLoading={isLoading}
          empty={isError ? "Unable to load transactions" : "No recent transactions"}
          getRowKey={getRecentTransactionKey}
          columns={recentTransactionColumns}
        />
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        {summaryStats.map((item) => (
          <Card key={item.label} className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
                <item.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{item.label}</p>
                <p className="font-semibold">{item.value}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
