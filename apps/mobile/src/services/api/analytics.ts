import type { AnalyticsQueryParams, FarmerAnalyticsDto } from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error("Analytics request was not successful");
  return response.data.data;
}

export function fetchFarmerAnalytics(params?: AnalyticsQueryParams): Promise<FarmerAnalyticsDto> {
  return unwrap(apiClient.get<ApiResponse<FarmerAnalyticsDto>>("/analytics/farmer", { params }));
}
