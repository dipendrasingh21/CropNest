import type { CartCheckoutDto, CartDto } from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error(response.data.error.message);
  return response.data.data;
}

export function getCart(): Promise<CartDto> {
  return unwrap(apiClient.get<ApiResponse<CartDto>>("/cart"));
}

export function addCartItem(input: { listingId: string; quantityKg: number }): Promise<CartDto> {
  return unwrap(apiClient.post<ApiResponse<CartDto>>("/cart/items", input));
}

export function updateCartItem(itemId: string, quantityKg: number): Promise<CartDto> {
  return unwrap(apiClient.patch<ApiResponse<CartDto>>(`/cart/items/${itemId}`, { quantityKg }));
}

export function removeCartItem(itemId: string): Promise<CartDto> {
  return unwrap(apiClient.delete<ApiResponse<CartDto>>(`/cart/items/${itemId}`));
}

export function clearCart(): Promise<CartDto> {
  return unwrap(apiClient.delete<ApiResponse<CartDto>>("/cart"));
}

export function checkoutCart(): Promise<CartCheckoutDto> {
  return unwrap(apiClient.post<ApiResponse<CartCheckoutDto>>("/cart/checkout"));
}
