import { QueryCache, QueryClient, MutationCache } from "@tanstack/react-query";
import { normalizeError, shouldRetryError } from "../lib/app-error";
import { logger } from "../lib/logger";
import { notificationManager } from "./notification-manager";

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      const normalized = normalizeError(error, "api");
      if (normalized.isCanceled) return;

      logger.error(normalized, { source: "query", queryKey: query.queryKey });

      if (query.meta?.suppressGlobalErrorToast) return;
      if (query.state.data !== undefined) return;
      notificationManager.error(normalized, { key: `query:${normalized.code}:${query.queryHash}`, dedupeMs: 5000 });
    }
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      const normalized = normalizeError(error, "api");
      if (normalized.isCanceled) return;

      logger.error(normalized, { source: "mutation", mutationKey: mutation.options.mutationKey });
      notificationManager.error(normalized, { key: `mutation:${normalized.code}:${mutation.mutationId}`, dedupeMs: 5000 });
    }
  }),
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      networkMode: "online",
      retry: (failureCount, error) => shouldRetryError(error, failureCount),
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 5000)
    },
    mutations: {
      networkMode: "online",
      retry: false
    }
  }
});
