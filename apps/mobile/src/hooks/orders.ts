import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createOrderFromOffer,
  getFarmerOrders,
  getMyOrder,
  getMyOrders,
} from "../services/api/orders";

export const orderQueryKeys = {
  mine: ["orders", "mine"] as const,
  detail: (orderId: string) => ["orders", orderId] as const,
  farmer: ["orders", "farmer"] as const,
};

export function useMyOrdersQuery() {
  return useQuery({
    queryKey: orderQueryKeys.mine,
    queryFn: getMyOrders,
    meta: { requiresAuth: true },
  });
}
export function useMyOrderQuery(orderId: string) {
  return useQuery({
    queryKey: orderQueryKeys.detail(orderId),
    queryFn: () => getMyOrder(orderId),
    enabled: Boolean(orderId),
    meta: { requiresAuth: true },
  });
}
export function useCreateOrderFromOfferMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createOrderFromOffer,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: orderQueryKeys.mine }),
  });
}
export function useFarmerOrdersQuery() {
  return useQuery({
    queryKey: orderQueryKeys.farmer,
    queryFn: getFarmerOrders,
    meta: { requiresAuth: true },
  });
}
