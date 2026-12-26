import type {
  CreateOrderFromOfferRequest,
  OrderListResponse,
  OrderSummaryDto,
} from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error("Order request was not successful");
  return response.data.data;
}

export function createOrderFromOffer(input: CreateOrderFromOfferRequest): Promise<OrderSummaryDto> {
  return unwrap(apiClient.post<ApiResponse<OrderSummaryDto>>("/buyer/orders", input));
}
export function getMyOrders(): Promise<OrderListResponse> {
  return unwrap(apiClient.get<ApiResponse<OrderListResponse>>("/buyer/orders"));
}
export function getMyOrder(orderId: string): Promise<OrderSummaryDto> {
  return unwrap(apiClient.get<ApiResponse<OrderSummaryDto>>(`/buyer/orders/${orderId}`));
}
export function getFarmerOrders(): Promise<OrderListResponse> {
  return unwrap(apiClient.get<ApiResponse<OrderListResponse>>("/farmer/orders"));
}
