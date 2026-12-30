import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getFpoMembers,
  getFpoOrganizations,
  getFpoPayouts,
  requestFpoMembership,
  requestFpoPayout,
  reviewFpoMembership,
} from "../services/api/fpo";

export const fpoQueryKeys = {
  organizations: ["fpo", "organizations"] as const,
  members: ["fpo", "members"] as const,
  payouts: ["fpo", "payouts"] as const,
};

export function useFpoOrganizationsQuery() {
  return useQuery({
    queryKey: fpoQueryKeys.organizations,
    queryFn: getFpoOrganizations,
    meta: { requiresAuth: true },
  });
}

export function useRequestFpoMembershipMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requestFpoMembership,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: fpoQueryKeys.organizations }),
  });
}

export function useFpoMembersQuery() {
  return useQuery({
    queryKey: fpoQueryKeys.members,
    queryFn: getFpoMembers,
    meta: { requiresAuth: true },
  });
}

export function useFpoPayoutsQuery() {
  return useQuery({
    queryKey: fpoQueryKeys.payouts,
    queryFn: getFpoPayouts,
    meta: { requiresAuth: true },
  });
}

export function useReviewFpoMembershipMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      membershipId,
      status,
    }: {
      membershipId: string;
      status: "APPROVED" | "REJECTED";
    }) => reviewFpoMembership(membershipId, status),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: fpoQueryKeys.members }),
  });
}

export function useRequestFpoPayoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requestFpoPayout,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: fpoQueryKeys.payouts }),
  });
}
