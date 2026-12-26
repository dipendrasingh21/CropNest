import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addCartItem,
  checkoutCart,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from "../services/api/cart";

export const cartQueryKeys = { current: ["cart", "current"] as const };

export function useCartQuery() {
  return useQuery({
    queryKey: cartQueryKeys.current,
    queryFn: getCart,
    meta: { requiresAuth: true },
  });
}

function useCartMutation<TInput>(mutationFn: (input: TInput) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: cartQueryKeys.current }),
  });
}

export function useAddCartItemMutation() {
  return useCartMutation(addCartItem);
}

export function useUpdateCartItemMutation() {
  return useCartMutation(({ itemId, quantityKg }: { itemId: string; quantityKg: number }) =>
    updateCartItem(itemId, quantityKg),
  );
}

export function useRemoveCartItemMutation() {
  return useCartMutation(removeCartItem);
}

export function useClearCartMutation() {
  return useCartMutation(() => clearCart());
}

export function useCheckoutCartMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: checkoutCart,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: cartQueryKeys.current }),
  });
}
