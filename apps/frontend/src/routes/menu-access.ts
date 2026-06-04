import {
  BarChart3,
  Boxes,
  CreditCard,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  Users
} from "lucide-react";

export const menuItems = [
  {
    to: "/",
    label: "Dashboard",
    icon: LayoutDashboard,
    permission: "read:dashboard"
  },
  {
    to: "/pos",
    label: "POS",
    icon: CreditCard,
    permission: "manage:transactions"
  },
  {
    to: "/products",
    label: "Produk",
    icon: Package,
    permission: "manage:products"
  },
  {
    to: "/transactions",
    label: "Transaksi",
    icon: ReceiptText,
    permission: "manage:transactions"
  },
  {
    to: "/reports",
    label: "Laporan",
    icon: BarChart3,
    permission: "read:reports"
  },
  {
    to: "/inventory",
    label: "Inventory",
    icon: Boxes,
    permission: "manage:inventory"
  },
  {
    to: "/customers",
    label: "Pelanggan",
    icon: Users,
    permission: "manage:products"
  },
  {
    to: "/settings",
    label: "Pengaturan",
    icon: Settings,
    permission: "manage:settings"
  }
] as const;
