import axios from "axios";
import type { InternalAxiosRequestConfig } from "axios";
import { normalizeError } from "../lib/app-error";
import { logger } from "../lib/logger";
import { useAuthStore } from "../stores/auth-store";

const apiBaseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";
const REQUEST_TIMEOUT_MS = 20_000;

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  skipGlobalErrorToast?: boolean;
};

let refreshTokenPromise: Promise<{ accessToken: string; refreshToken: string }> | null = null;

const readCookie = (name: string) =>
  document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`))
    ?.split("=")[1];

export const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  timeout: REQUEST_TIMEOUT_MS
});

api.interceptors.request.use((config) => {
  if (!navigator.onLine) {
    return Promise.reject(normalizeError(new axios.AxiosError("Browser is offline"), "network"));
  }

  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const csrfToken = readCookie("pos_csrf");
  if (csrfToken) config.headers["X-CSRF-Token"] = decodeURIComponent(csrfToken);
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalConfig = error.config as RetriableRequestConfig | undefined;
    const auth = useAuthStore.getState();

    if (error.response?.status === 401 && auth.refreshToken && originalConfig && !originalConfig._retry) {
      originalConfig._retry = true;

      try {
        refreshTokenPromise ??= axios
          .post(`${apiBaseUrl}/auth/refresh`, { refreshToken: auth.refreshToken }, { withCredentials: true, timeout: REQUEST_TIMEOUT_MS })
          .then(({ data }) => data)
          .finally(() => {
            refreshTokenPromise = null;
          });

        const data = await refreshTokenPromise;
        auth.setTokens(data.accessToken, data.refreshToken);
        originalConfig.headers.Authorization = `Bearer ${data.accessToken}`;
        return api.request(originalConfig);
      } catch (refreshError) {
        const normalizedRefreshError = normalizeError(refreshError, "api");
        logger.error(normalizedRefreshError, { source: "api", endpoint: "/auth/refresh" });
        return Promise.reject(normalizedRefreshError);
      }
    }

    const normalized = normalizeError(error, "api");

    if (!normalized.isCanceled) {
      logger.error(normalized, {
        source: "api",
        endpoint: originalConfig?.url,
        method: originalConfig?.method
      });

      // The API layer only normalizes and logs. React Query or explicit callers own user notifications.
    }

    return Promise.reject(normalized);
  }
);
