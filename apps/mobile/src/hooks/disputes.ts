import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateDisputeRequest, DisputeQueryParams } from "@scs/shared-types";
import { createDispute, fetchDisputeById, fetchDisputes } from "../services/api/disputes";

export const disputeQueryKeys = {
  all: ["disputes"] as const,
  list: (params?: DisputeQueryParams) => ["disputes", "list", params] as const,
  detail: (id: string) => ["disputes", "detail", id] as const,
};

export function useDisputesQuery(params?: DisputeQueryParams) {
  return useQuery({
    queryKey: disputeQueryKeys.list(params),
    queryFn: () => fetchDisputes(params),
    meta: { requiresAuth: true },
  });
}

export function useDisputeDetailQuery(disputeId: string) {
  return useQuery({
    queryKey: disputeQueryKeys.detail(disputeId),
    queryFn: () => fetchDisputeById(disputeId),
    enabled: Boolean(disputeId),
    meta: { requiresAuth: true },
  });
}

export function useCreateDisputeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDisputeRequest) => createDispute(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: disputeQueryKeys.all });
    },
  });
}
