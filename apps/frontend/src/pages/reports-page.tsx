import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { DataTable } from "../components/ui/data-table";
import { formatCurrency } from "../lib/utils";
import { api } from "../services/api";

type Profit = { revenue: number; cogs: number; grossProfit: number };
type Cashier = { cashier?: { name: string }; total: string; count: number };

export const ReportsPage = () => {
  const [profit, setProfit] = useState<Profit | null>(null);
  const [cashiers, setCashiers] = useState<Cashier[]>([]);

  useEffect(() => {
    void Promise.all([api.get("/reports/profit-loss"), api.get("/reports/sales-by-cashier")]).then(([profitRes, cashierRes]) => {
      setProfit(profitRes.data);
      setCashiers(cashierRes.data);
    });
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-sm text-muted-foreground">Penjualan harian, kasir, laba rugi, dan stock movement.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline"><Download className="h-4 w-4" />PDF</Button>
          <Button variant="outline"><Download className="h-4 w-4" />Excel</Button>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-sm text-muted-foreground">Revenue</p><p className="mt-2 text-2xl font-bold">{formatCurrency(profit?.revenue ?? 0)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">COGS</p><p className="mt-2 text-2xl font-bold">{formatCurrency(profit?.cogs ?? 0)}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">Gross Profit</p><p className="mt-2 text-2xl font-bold">{formatCurrency(profit?.grossProfit ?? 0)}</p></Card>
      </div>
      <Card className="h-80 p-5">
        <p className="mb-4 font-semibold">Penjualan Per Kasir</p>
        <ResponsiveContainer width="100%" height="85%">
          <BarChart data={cashiers.map((item) => ({ name: item.cashier?.name, total: Number(item.total) }))}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip formatter={(value) => formatCurrency(Number(value))} />
            <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <DataTable data={cashiers} columns={[{ header: "Kasir", cell: (row) => row.cashier?.name ?? "-" }, { header: "Transaksi", cell: (row) => row.count }, { header: "Total", cell: (row) => formatCurrency(row.total) }]} />
    </div>
  );
};
