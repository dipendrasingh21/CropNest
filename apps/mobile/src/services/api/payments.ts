import type { CreatePaymentRequest, PaymentSummaryDto } from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error("Payment request was not successful");
  return response.data.data;
}
export function createPayment(input: CreatePaymentRequest): Promise<PaymentSummaryDto> {
  return unwrap(apiClient.post<ApiResponse<PaymentSummaryDto>>("/buyer/payments", input));
}
export function getMyPayments(): Promise<PaymentSummaryDto[]> {
  return unwrap(apiClient.get<ApiResponse<PaymentSummaryDto[]>>("/buyer/payments"));
}
export function getMyPayment(paymentId: string): Promise<PaymentSummaryDto> {
  return unwrap(apiClient.get<ApiResponse<PaymentSummaryDto>>(`/buyer/payments/${paymentId}`));
}
