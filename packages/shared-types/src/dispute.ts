export type DisputeStatus = "OPEN" | "UNDER_REVIEW" | "RESOLVED" | "REJECTED" | "ESCALATED";

export interface DisputeSummaryDto {
  id: string;
  orderId: string | null;
  orderNumber?: string;
  openedById: string;
  claimantName?: string;
  status: DisputeStatus;
  reason: string;
  description: string | null;
  resolution: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DisputeDetailDto extends DisputeSummaryDto {
  order?: {
    id: string;
    orderNumber: string;
    buyerId: string;
    farmerId: string | null;
    status: string;
    totalAmount: string;
    subtotal: string;
  } | null;
  counterpartyId?: string;
}

export interface CreateDisputeRequest {
  orderId: string;
  reason: string;
  description?: string;
}

export interface UpdateDisputeStatusRequest {
  status: DisputeStatus;
  resolution?: string;
}

export interface DisputeListResponse {
  items: DisputeSummaryDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DisputeQueryParams {
  page?: number;
  pageSize?: number;
  status?: DisputeStatus;
  orderId?: string;
}
