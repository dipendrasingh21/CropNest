import { Response } from "express";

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

export function sendSuccess<T>(
  response: Response,
  data: T,
  message?: string,
  statusCode = 200,
): Response<ApiSuccessResponse<T>> {
  return response.status(statusCode).json({
    success: true,
    data,
    ...(message ? { message } : {}),
  });
}

export function sendError(
  response: Response,
  error: ApiErrorBody,
  statusCode: number,
): Response<ApiErrorResponse> {
  return response.status(statusCode).json({
    success: false,
    error,
  });
}
