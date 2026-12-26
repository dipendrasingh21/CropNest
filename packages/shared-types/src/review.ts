export interface ReviewSummaryDto {
  id: string;
  userId: string;
  reviewerName?: string;
  facilityId: string | null;
  facilityName?: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
}

export interface ReviewDetailDto extends ReviewSummaryDto {
  facility?: {
    id: string;
    name: string;
    address: string;
    district: string;
    state: string;
    ownerId: string;
  } | null;
}

export interface CreateReviewRequest {
  facilityId: string;
  rating: number;
  comment?: string;
}

export interface UpdateReviewRequest {
  rating?: number;
  comment?: string;
}

export interface ReviewListResponse {
  items: ReviewSummaryDto[];
  total: number;
  page: number;
  pageSize: number;
  averageRating?: number | null;
}

export interface ReviewQueryParams {
  page?: number;
  pageSize?: number;
  facilityId?: string;
}
