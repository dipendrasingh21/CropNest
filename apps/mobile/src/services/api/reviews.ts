import type {
  CreateReviewRequest,
  ReviewDetailDto,
  ReviewListResponse,
  ReviewQueryParams,
  UpdateReviewRequest,
} from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error("Review request was not successful");
  return response.data.data;
}

export function fetchFacilityReviews(
  facilityId: string,
  params?: ReviewQueryParams,
): Promise<ReviewListResponse> {
  return unwrap(
    apiClient.get<ApiResponse<ReviewListResponse>>(`/reviews/facility/${facilityId}`, {
      params,
    }),
  );
}

export function fetchMyReviews(params?: ReviewQueryParams): Promise<ReviewListResponse> {
  return unwrap(apiClient.get<ApiResponse<ReviewListResponse>>("/reviews/my", { params }));
}

export function fetchReviewById(reviewId: string): Promise<ReviewDetailDto> {
  return unwrap(apiClient.get<ApiResponse<ReviewDetailDto>>(`/reviews/${reviewId}`));
}

export function createReview(input: CreateReviewRequest): Promise<ReviewDetailDto> {
  return unwrap(apiClient.post<ApiResponse<ReviewDetailDto>>("/reviews", input));
}

export function updateReview(
  reviewId: string,
  input: UpdateReviewRequest,
): Promise<ReviewDetailDto> {
  return unwrap(apiClient.patch<ApiResponse<ReviewDetailDto>>(`/reviews/${reviewId}`, input));
}

export function deleteReview(reviewId: string): Promise<{ deleted: boolean }> {
  return unwrap(apiClient.delete<ApiResponse<{ deleted: boolean }>>(`/reviews/${reviewId}`));
}
