import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "../components/layout/app-layout";
import { ProtectedRoute } from "./protected-route";

const DashboardPage = lazy(() => import("../pages/dashboard-page").then((module) => ({ default: module.DashboardPage })));
const LoginPage = lazy(() => import("../pages/login-page").then((module) => ({ default: module.LoginPage })));
const PosPage = lazy(() => import("../pages/pos-page").then((module) => ({ default: module.PosPage })));
const ProductPage = lazy(() => import("../pages/product-page").then((module) => ({ default: module.ProductPage })));
const ReportsPage = lazy(() => import("../pages/reports-page").then((module) => ({ default: module.ReportsPage })));
const TransactionsPage = lazy(() => import("../pages/transactions-page").then((module) => ({ default: module.TransactionsPage })));
const InventoryPage = lazy(() => import("../pages/inventory-page").then((module) => ({ default: module.InventoryPage })));
const CustomersPage = lazy(() => import("../pages/customers-page").then((module) => ({ default: module.CustomersPage })));
const SettingsPage = lazy(() => import("../pages/settings-page").then((module) => ({ default: module.SettingsPage })));

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            element: <ProtectedRoute permission="read:dashboard" />,
            children: [{ path: "/", element: <DashboardPage /> }]
          },
          {
            element: <ProtectedRoute permission="manage:transactions" />,
            children: [{ path: "/pos", element: <PosPage /> }]
          },
          {
            element: <ProtectedRoute permission="manage:products" />,
            children: [{ path: "/products", element: <ProductPage /> }]
          },
          {
            element: <ProtectedRoute permission="manage:transactions" />,
            children: [{ path: "/transactions", element: <TransactionsPage /> }]
          },
          {
            element: <ProtectedRoute permission="read:reports" />,
            children: [{ path: "/reports", element: <ReportsPage /> }]
          },
          {
            element: <ProtectedRoute permission="manage:inventory" />,
            children: [{ path: "/inventory", element: <InventoryPage /> }]
          },
          {
            element: <ProtectedRoute permission="manage:products" />,
            children: [{ path: "/customers", element: <CustomersPage /> }]
          },
          {
            element: <ProtectedRoute permission="manage:settings" />,
            children: [{ path: "/settings", element: <SettingsPage /> }]
          }
        ]
      }
    ]
  }
]);
