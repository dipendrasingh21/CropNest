import type {
  AssignTransportRequest,
  CreateTransportRequest,
  TransportSummaryDto,
} from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";
async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error("Transport request was not successful");
  return response.data.data;
}
export function createTransport(input: CreateTransportRequest): Promise<TransportSummaryDto> {
  return unwrap(apiClient.post<ApiResponse<TransportSummaryDto>>("/buyer/transports", input));
}
export function getMyTransports(): Promise<TransportSummaryDto[]> {
  return unwrap(apiClient.get<ApiResponse<TransportSummaryDto[]>>("/buyer/transports"));
}
export function getMyTransport(transportId: string): Promise<TransportSummaryDto> {
  return unwrap(
    apiClient.get<ApiResponse<TransportSummaryDto>>(`/buyer/transports/${transportId}`),
  );
}
export function getFarmerTransports(): Promise<TransportSummaryDto[]> {
  return unwrap(apiClient.get<ApiResponse<TransportSummaryDto[]>>("/farmer/transports"));
}
export function getFarmerTransport(transportId: string): Promise<TransportSummaryDto> {
  return unwrap(
    apiClient.get<ApiResponse<TransportSummaryDto>>(`/farmer/transports/${transportId}`),
  );
}
export function assignTransporter(
  transportId: string,
  input: AssignTransportRequest,
): Promise<TransportSummaryDto> {
  return unwrap(
    apiClient.patch<ApiResponse<TransportSummaryDto>>(
      `/farmer/transports/${transportId}/assign`,
      input,
    ),
  );
}
export function getTransporterTransports(): Promise<TransportSummaryDto[]> {
  return unwrap(apiClient.get<ApiResponse<TransportSummaryDto[]>>("/transporter/transports"));
}
export function getTransporterTransport(transportId: string): Promise<TransportSummaryDto> {
  return unwrap(
    apiClient.get<ApiResponse<TransportSummaryDto>>(`/transporter/transports/${transportId}`),
  );
}
export function updateTransportStatus(
  transportId: string,
  status: "ACCEPTED" | "PICKUP_STARTED" | "PICKED_UP" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED",
): Promise<TransportSummaryDto> {
  return unwrap(
    apiClient.patch<ApiResponse<TransportSummaryDto>>(
      `/transporter/transports/${transportId}/status`,
      { status },
    ),
  );
}
