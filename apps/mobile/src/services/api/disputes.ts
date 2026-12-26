import type {
  CreateDisputeRequest,
  DisputeDetailDto,
  DisputeListResponse,
  DisputeQueryParams,
} from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error("Dispute request was not successful");
  return response.data.data;
}

export function fetchDisputes(params?: DisputeQueryParams): Promise<DisputeListResponse> {
  return unwrap(apiClient.get<ApiResponse<DisputeListResponse>>("/disputes", { params }));
}

export function fetchDisputeById(disputeId: string): Promise<DisputeDetailDto> {
  return unwrap(apiClient.get<ApiResponse<DisputeDetailDto>>(`/disputes/${disputeId}`));
}

export function createDispute(input: CreateDisputeRequest): Promise<DisputeDetailDto> {
  return unwrap(apiClient.post<ApiResponse<DisputeDetailDto>>("/disputes", input));
}
