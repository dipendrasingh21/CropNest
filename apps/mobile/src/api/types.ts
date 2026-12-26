export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorBody;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export type ApiErrorType =
  "network" | "validation" | "authentication" | "authorization" | "server" | "unknown";

export interface ApiErrorLike {
  type: ApiErrorType;
  code?: string;
  message: string;
  status?: number;
  details?: unknown;
}
