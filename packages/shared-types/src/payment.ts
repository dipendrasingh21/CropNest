export type PaymentStatus =
  "PENDING" | "PROCESSING" | "SUCCESS" | "FAILED" | "REFUNDED" | "PARTIALLY_REFUNDED";
export type PaymentType =
  "STORAGE_BOOKING" | "MARKETPLACE_ORDER" | "TRANSPORT" | "REFUND" | "COMMISSION";

export interface PaymentSummaryDto {
  id: string;
  paymentNumber: string;
  orderId: string | null;
  userId?: string;
  type: PaymentType;
  amount: string;
  status: PaymentStatus;
  currency: string;
  provider?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePaymentRequest {
  orderId: string;
  type?: PaymentType;
}
