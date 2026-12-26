import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateMarketplaceOfferRequest } from "@scs/shared-types";
import {
  cancelMarketplaceOffer,
  createMarketplaceOffer,
  getListingOffers,
  getMyOffer,
  getMyOffers,
  updateListingOfferStatus,
} from "../services/api/offers";

export const offerQueryKeys = {
  mine: ["marketplace", "offers", "mine"] as const,
  mineDetail: (offerId: string) => ["marketplace", "offers", offerId] as const,
  seller: ["marketplace", "offers", "seller"] as const,
};

export function useMyOffersQuery() {
  return useQuery({
    queryKey: offerQueryKeys.mine,
    queryFn: getMyOffers,
    meta: { requiresAuth: true },
  });
}

export function useMyOfferQuery(offerId: string) {
  return useQuery({
    queryKey: offerQueryKeys.mineDetail(offerId),
    queryFn: () => getMyOffer(offerId),
    enabled: Boolean(offerId),
    meta: { requiresAuth: true },
  });
}

export function useCreateMarketplaceOfferMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateMarketplaceOfferRequest) => createMarketplaceOffer(input),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: offerQueryKeys.mine }),
  });
}

export function useCancelMarketplaceOfferMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelMarketplaceOffer,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: offerQueryKeys.mine }),
  });
}

export function useListingOffersQuery() {
  return useQuery({
    queryKey: offerQueryKeys.seller,
    queryFn: getListingOffers,
    meta: { requiresAuth: true },
  });
}

export function useUpdateListingOfferStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ offerId, status }: { offerId: string; status: "ACCEPTED" | "REJECTED" }) =>
      updateListingOfferStatus(offerId, status),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: offerQueryKeys.seller }),
  });
}
