import axios, { AxiosError } from "axios";

export type AppErrorCode =
  | "ABORTED"
  | "AUTH_REQUIRED"
  | "FORBIDDEN"
  | "NETWORK_ERROR"
  | "OFFLINE"
  | "RATE_LIMITED"
  | "SERVER_ERROR"
  | "TIMEOUT"
  | "VALIDATION_ERROR"
  | "UNKNOWN";

export type AppErrorSeverity = "info" | "warning" | "error" | "fatal";

export type NormalizedAppError = Error & {
  code: AppErrorCode;
  status?: number;
  severity: AppErrorSeverity;
  userMessage: string;
  technicalMessage?: string;
  details?: unknown;
  retryable: boolean;
  isCanceled: boolean;
  source: "api" | "render" | "network" | "unknown";
};

type ApiErrorBody = {
  message?: string;
  code?: string;
  error?: string;
  errors?: unknown;
};

const appErrorCodes = new Set<AppErrorCode>([
  "ABORTED",
  "AUTH_REQUIRED",
  "FORBIDDEN",
  "NETWORK_ERROR",
  "OFFLINE",
  "RATE_LIMITED",
  "SERVER_ERROR",
  "TIMEOUT",
  "VALIDATION_ERROR",
  "UNKNOWN"
]);

const isApiErrorBody = (value: unknown): value is ApiErrorBody => Boolean(value && typeof value === "object");

const statusToCode = (status?: number): AppErrorCode => {
  if (!status) return navigator.onLine ? "NETWORK_ERROR" : "OFFLINE";
  if (status === 400 || status === 422) return "VALIDATION_ERROR";
  if (status === 401) return "AUTH_REQUIRED";
  if (status === 403) return "FORBIDDEN";
  if (status === 408) return "TIMEOUT";
  if (status === 429) return "RATE_LIMITED";
  if (status >= 500) return "SERVER_ERROR";
  return "UNKNOWN";
};

const userMessageFor = (code: AppErrorCode, fallback?: string) => {
  switch (code) {
    case "ABORTED":
      return "Request cancelled.";
    case "AUTH_REQUIRED":
      return "Your session has expired. Please sign in again.";
    case "FORBIDDEN":
      return "You do not have permission to perform this action.";
    case "NETWORK_ERROR":
      return "Network connection failed. Please check your connection.";
    case "OFFLINE":
      return "You are offline. Changes will resume when the connection returns.";
    case "RATE_LIMITED":
      return "Too many requests. Please wait a moment and try again.";
    case "SERVER_ERROR":
      return "The server is having trouble. Please try again shortly.";
    case "TIMEOUT":
      return "The request timed out. Please try again.";
    case "VALIDATION_ERROR":
      return fallback ?? "Some fields need attention.";
    default:
      return fallback ?? "Something went wrong.";
  }
};

const retryableFor = (code: AppErrorCode) => ["NETWORK_ERROR", "OFFLINE", "RATE_LIMITED", "SERVER_ERROR", "TIMEOUT"].includes(code);

const severityFor = (code: AppErrorCode): AppErrorSeverity => {
  if (code === "ABORTED") return "info";
  if (code === "VALIDATION_ERROR" || code === "FORBIDDEN" || code === "AUTH_REQUIRED") return "warning";
  if (code === "SERVER_ERROR") return "error";
  return "error";
};

export const isAppError = (error: unknown): error is NormalizedAppError =>
  error instanceof Error && "code" in error && "userMessage" in error && "retryable" in error;

export const normalizeError = (error: unknown, source: NormalizedAppError["source"] = "unknown"): NormalizedAppError => {
  if (isAppError(error)) return error;

  if (axios.isCancel(error)) {
    const normalized = new Error("Request cancelled") as NormalizedAppError;
    normalized.code = "ABORTED";
    normalized.severity = "info";
    normalized.userMessage = userMessageFor("ABORTED");
    normalized.retryable = false;
    normalized.isCanceled = true;
    normalized.source = source;
    return normalized;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiErrorBody>;
    const status = axiosError.response?.status;
    const body = axiosError.response?.data;
    const bodyCode = isApiErrorBody(body) && typeof body.code === "string" ? body.code : undefined;
    const code = axiosError.code === "ECONNABORTED" ? "TIMEOUT" : statusToCode(status);
    const bodyMessage = isApiErrorBody(body) ? body.message ?? body.error : undefined;
    const normalized = new Error(bodyMessage ?? axiosError.message) as NormalizedAppError;

    normalized.code = bodyCode && appErrorCodes.has(bodyCode as AppErrorCode) ? (bodyCode as AppErrorCode) : code;
    normalized.status = status;
    normalized.severity = severityFor(code);
    normalized.userMessage = userMessageFor(code, bodyMessage);
    normalized.technicalMessage = axiosError.message;
    normalized.details = isApiErrorBody(body) ? body.errors ?? body : body;
    normalized.retryable = retryableFor(code);
    normalized.isCanceled = false;
    normalized.source = code === "OFFLINE" || code === "NETWORK_ERROR" ? "network" : "api";
    return normalized;
  }

  const message = error instanceof Error ? error.message : String(error);
  const normalized = new Error(message) as NormalizedAppError;
  normalized.code = "UNKNOWN";
  normalized.severity = source === "render" ? "fatal" : "error";
  normalized.userMessage = userMessageFor("UNKNOWN", message);
  normalized.technicalMessage = message;
  normalized.retryable = false;
  normalized.isCanceled = false;
  normalized.source = source;
  return normalized;
};

export const shouldRetryError = (error: unknown, failureCount: number) => {
  const normalized = normalizeError(error);
  if (normalized.isCanceled) return false;
  if (!normalized.retryable) return false;
  if (normalized.status && normalized.status < 500 && normalized.status !== 408 && normalized.status !== 429) return false;
  return failureCount < 2;
};
