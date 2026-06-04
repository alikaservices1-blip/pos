export type PaginationMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type ApiErrorResponse = {
  message: string;
  code?: string;
  details?: unknown;
};

export type ApiListResponse<T> = {
  data: T[];
  meta?: PaginationMeta;
};

export type ApiItemResponse<T> = T;
