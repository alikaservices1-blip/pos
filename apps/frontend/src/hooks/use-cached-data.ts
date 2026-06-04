import { useEffect, useRef, useState, useCallback } from "react";

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // in milliseconds
}

// Global cache for API responses
const apiCache = new Map<string, CacheEntry<unknown>>();

/**
 * Custom hook for caching API responses
 * Prevents redundant API calls within a TTL window
 */
export const useCachedData = <T,>(
  key: string,
  fetcher: () => Promise<T>,
  options: { ttl?: number; deps?: unknown[] } = {}
): { data: T | null; loading: boolean; error: Error | null; refetch: () => Promise<void> } => {
  const { ttl = 5 * 60 * 1000 } = options; // 5 minutes default
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const isFetchingRef = useRef(false);

  const getCachedData = useCallback((): T | null => {
    const cached = apiCache.get(key) as CacheEntry<T> | undefined;
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.data;
    }
    return null;
  }, [key]);

  const setCacheData = useCallback((value: T) => {
    apiCache.set(key, {
      data: value,
      timestamp: Date.now(),
      ttl
    });
  }, [key, ttl]);

  const fetch = useCallback(async () => {
    // Return cached data if available
    const cached = getCachedData();
    if (cached) {
      setData(cached);
      return;
    }

    // Prevent concurrent fetches
    if (isFetchingRef.current) return;

    try {
      isFetchingRef.current = true;
      setLoading(true);
      setError(null);

      const result = await fetcher();
      setCacheData(result);
      setData(result);
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error(String(err));
      setError(errorObj);
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
    }
  }, [fetcher, getCachedData, setCacheData]);

  // Fetch on mount or when deps change
  useEffect(() => {
    void fetch();
  }, [fetch, ...(options.deps || [])]);

  return {
    data,
    loading,
    error,
    refetch: fetch
  };
};

/**
 * Clear all cached data (useful for testing or manual cache invalidation)
 */
export const clearApiCache = (pattern?: RegExp): void => {
  if (pattern) {
    const keysToDelete: string[] = [];
    for (const key of apiCache.keys()) {
      if (pattern.test(key)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach(key => apiCache.delete(key));
  } else {
    apiCache.clear();
  }
};
