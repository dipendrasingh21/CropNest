import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreatePaymentRequest } from "@scs/shared-types";
import { createPayment, getMyPayment, getMyPayments } from "../services/api/payments";

export const paymentQueryKeys = {
  mine: ["payments", "mine"] as const,
  detail: (paymentId: string) => ["payments", paymentId] as const,
};
export function useMyPaymentsQuery() {
  return useQuery({
    queryKey: paymentQueryKeys.mine,
    queryFn: getMyPayments,
    meta: { requiresAuth: true },
  });
}
export function useMyPaymentQuery(paymentId: string) {
  return useQuery({
    queryKey: paymentQueryKeys.detail(paymentId),
    queryFn: () => getMyPayment(paymentId),
    enabled: Boolean(paymentId),
    meta: { requiresAuth: true },
  });
}
export function useCreatePaymentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePaymentRequest) => createPayment(input),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.mine }),
  });
}
