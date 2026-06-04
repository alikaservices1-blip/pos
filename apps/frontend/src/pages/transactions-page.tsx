import { useCallback, useEffect, useMemo, useState } from "react";
import { DataTable } from "../components/ui/data-table";
import { formatCurrency } from "../lib/utils";
import { api } from "../services/api";
import { socket } from "../services/socket";

type Transaction = { id: string; invoiceNumber: string; status: string; grandTotal: string; createdAt: string; cashier?: { name: string }; outlet?: { name: string } };

export const TransactionsPage = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const loadTransactions = useCallback(() => {
    void api.get("/transactions").then((res) => setTransactions(res.data));
  }, []);

  useEffect(() => {
    loadTransactions();
    socket.on("transaction:created", loadTransactions);

    return () => {
      socket.off("transaction:created", loadTransactions);
    };
  }, [loadTransactions]);

  const columns = useMemo(
    () => [
      { header: "Invoice", cell: (row: Transaction) => row.invoiceNumber },
      { header: "Kasir", cell: (row: Transaction) => row.cashier?.name ?? "-" },
      { header: "Outlet", cell: (row: Transaction) => row.outlet?.name ?? "-" },
      { header: "Status", cell: (row: Transaction) => row.status },
      { header: "Total", cell: (row: Transaction) => formatCurrency(row.grandTotal) },
      { header: "Tanggal", cell: (row: Transaction) => new Date(row.createdAt).toLocaleString("id-ID") }
    ],
    []
  );
  const getRowKey = useCallback((row: Transaction) => row.id, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Transaction History</h1>
        <p className="text-sm text-muted-foreground">Riwayat transaksi, hold, recall, void, dan pembayaran.</p>
      </div>
      <DataTable
        data={transactions}
        columns={columns}
        getRowKey={getRowKey}
        virtualize
      />
    </div>
  );
};
