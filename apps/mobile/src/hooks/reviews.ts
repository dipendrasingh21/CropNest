import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateReviewRequest,
  ReviewQueryParams,
  UpdateReviewRequest,
} from "@scs/shared-types";
import {
  createReview,
  deleteReview,
  fetchFacilityReviews,
  fetchMyReviews,
  fetchReviewById,
  updateReview,
} from "../services/api/reviews";

export const reviewQueryKeys = {
  all: ["reviews"] as const,
  facility: (facilityId: string, params?: ReviewQueryParams) =>
    ["reviews", "facility", facilityId, params] as const,
  my: (params?: ReviewQueryParams) => ["reviews", "my", params] as const,
  detail: (id: string) => ["reviews", "detail", id] as const,
};

export function useFacilityReviewsQuery(facilityId: string, params?: ReviewQueryParams) {
  return useQuery({
    queryKey: reviewQueryKeys.facility(facilityId, params),
    queryFn: () => fetchFacilityReviews(facilityId, params),
    enabled: Boolean(facilityId),
  });
}

export function useMyReviewsQuery(params?: ReviewQueryParams) {
  return useQuery({
    queryKey: reviewQueryKeys.my(params),
    queryFn: () => fetchMyReviews(params),
    meta: { requiresAuth: true },
  });
}

export function useReviewDetailQuery(reviewId: string) {
  return useQuery({
    queryKey: reviewQueryKeys.detail(reviewId),
    queryFn: () => fetchReviewById(reviewId),
    enabled: Boolean(reviewId),
  });
}

export function useCreateReviewMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateReviewRequest) => createReview(input),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: reviewQueryKeys.all });
      void queryClient.invalidateQueries({
        queryKey: ["storage", "facilities", variables.facilityId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["storage", "facility", variables.facilityId],
      });
    },
  });
}

export function useUpdateReviewMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reviewId, input }: { reviewId: string; input: UpdateReviewRequest }) =>
      updateReview(reviewId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reviewQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["storage"] });
    },
  });
}

export function useDeleteReviewMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reviewId: string) => deleteReview(reviewId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reviewQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["storage"] });
    },
  });
}
