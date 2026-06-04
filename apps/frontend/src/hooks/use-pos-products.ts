import { POS_CONSTANTS } from "@pos/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../services/api";
import { socket } from "../services/socket";
import { useDebouncedValue } from "./use-debounced-value";

export type PosProduct = {
  id: string;
  name: string;
  sku: string;
  barcode?: string | null;
  sellingPrice: string;
  tax?: { rate: string | number } | null;
  inventories?: { quantity: number }[];
  category?: { name: string };
};

const readCache = (): PosProduct[] => {
  try {
    return JSON.parse(localStorage.getItem(POS_CONSTANTS.productCacheKey) ?? "[]") as PosProduct[];
  } catch {
    return [];
  }
};

export const usePosProducts = () => {
  const [products, setProducts] = useState<PosProduct[]>(() => readCache());
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const debouncedQuery = useDebouncedValue(query, 180);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get("/products", { params: { limit: 100 } });
      const nextProducts = data.data ?? [];
      setProducts(nextProducts);
      localStorage.setItem(POS_CONSTANTS.productCacheKey, JSON.stringify(nextProducts));
      setIsOffline(false);
    } catch {
      setProducts(readCache());
      setIsOffline(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();

    const handleOnline = () => {
      setIsOffline(false);
      void refresh();
    };
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    socket.on("product:changed", refresh);
    socket.on("stock:movement", refresh);
    socket.on("transaction:created", refresh);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      socket.off("product:changed", refresh);
      socket.off("stock:movement", refresh);
      socket.off("transaction:created", refresh);
    };
  }, [refresh]);

  const filteredProducts = useMemo(() => {
    const normalized = debouncedQuery.trim().toLowerCase();
    const result = normalized
      ? products.filter((product) => `${product.name} ${product.sku} ${product.barcode ?? ""}`.toLowerCase().includes(normalized))
      : products;
    return result.slice(0, 24);
  }, [debouncedQuery, products]);

  const exactBarcodeProduct = useMemo(() => {
    const normalized = query.trim();
    if (!normalized) return undefined;
    return products.find((product) => product.barcode === normalized || product.sku === normalized);
  }, [products, query]);

  return {
    products,
    filteredProducts,
    exactBarcodeProduct,
    query,
    setQuery,
    isLoading,
    isOffline,
    refresh
  };
};
