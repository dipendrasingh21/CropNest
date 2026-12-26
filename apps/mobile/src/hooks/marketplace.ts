import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createMarketplaceListing,
  getMarketplaceListing,
  getMarketplaceListings,
  getMyMarketplaceListings,
  updateMarketplaceListing,
  updateMarketplaceListingStatus,
} from "../services/api/marketplace";
import type { MarketplaceListingFilters } from "@scs/shared-types";

export const marketplaceQueryKeys = {
  listings: (filters?: MarketplaceListingFilters) => ["marketplace", "listings", filters] as const,
  listing: (listingId: string) => ["marketplace", "listing", listingId] as const,
  mine: ["marketplace", "mine"] as const,
};

export function useMarketplaceListingsQuery(filters?: MarketplaceListingFilters) {
  return useQuery({
    queryKey: marketplaceQueryKeys.listings(filters),
    queryFn: () => getMarketplaceListings(filters),
    meta: { requiresAuth: false },
  });
}

export function useMarketplaceListingQuery(listingId: string) {
  return useQuery({
    queryKey: marketplaceQueryKeys.listing(listingId),
    queryFn: () => getMarketplaceListing(listingId),
    enabled: Boolean(listingId),
    meta: { requiresAuth: false },
  });
}

export function useMyMarketplaceListingsQuery() {
  return useQuery({
    queryKey: marketplaceQueryKeys.mine,
    queryFn: getMyMarketplaceListings,
    meta: { requiresAuth: true },
  });
}

export function useCreateMarketplaceListingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createMarketplaceListing,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["marketplace", "mine"] });
      void queryClient.invalidateQueries({ queryKey: ["marketplace", "listings"] });
    },
  });
}

export function useUpdateMarketplaceListingStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      listingId,
      status,
    }: {
      listingId: string;
      status: "ACTIVE" | "PAUSED" | "CANCELLED";
    }) => updateMarketplaceListingStatus(listingId, status),
    onSuccess: (listing) => {
      queryClient.setQueryData(marketplaceQueryKeys.listing(listing.id), listing);
      void queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.mine });
      void queryClient.invalidateQueries({ queryKey: ["marketplace", "listings"] });
    },
  });
}

export function useUpdateMarketplaceListingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      listingId,
      input,
    }: {
      listingId: string;
      input: Parameters<typeof updateMarketplaceListing>[1];
    }) => updateMarketplaceListing(listingId, input),
    onSuccess: (listing) => {
      queryClient.setQueryData(marketplaceQueryKeys.listing(listing.id), listing);
      void queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.mine });
    },
  });
}
