export const API_ENDPOINTS = {
  health: "/health",
  auth: {
    login: "/auth/login",
    logout: "/auth/logout",
    refresh: "/auth/refresh",
    me: "/auth/me"
  },
  dashboard: "/dashboard",
  products: "/products",
  transactions: {
    list: "/transactions",
    checkout: "/transactions/checkout"
  },
  inventory: "/inventory",
  reports: "/reports",
  master: {
    categories: "/master/categories",
    units: "/master/units",
    suppliers: "/master/suppliers",
    outlets: "/master/outlets",
    taxes: "/master/taxes",
    customers: "/master/customers"
  }
} as const;
