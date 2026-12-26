export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PAYMENT_PENDING"
  | "PAID"
  | "PROCESSING"
  | "READY_FOR_DISPATCH"
  | "DISPATCHED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED"
  | "REFUNDED"
  | "DISPUTED";

export interface OrderSummaryDto {
  id: string;
  orderNumber: string;
  offerId: string | null;
  buyerId?: string;
  farmerId?: string | null;
  status: OrderStatus;
  subtotal: string;
  totalAmount: string;
  createdAt: Date;
  updatedAt: Date;
  quantityKg: string;
  pricePerKg: string;
  lotNumber: string;
  cropName: string;
}

export interface OrderListResponse {
  items: OrderSummaryDto[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreateOrderFromOfferRequest {
  offerId: string;
}
export {};
