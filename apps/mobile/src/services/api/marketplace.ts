import type {
  CreateMarketplaceListingRequest,
  MarketplaceListingDto,
  MarketplaceListingFilters,
  MarketplaceListingListResponse,
  UpdateMarketplaceListingRequest,
} from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error("Marketplace request was not successful");
  return response.data.data;
}

export function getMarketplaceListings(
  filters?: MarketplaceListingFilters,
): Promise<MarketplaceListingListResponse> {
  return unwrap(
    apiClient.get<ApiResponse<MarketplaceListingListResponse>>("/marketplace/listings", {
      params: filters,
    }),
  );
}

export function getMarketplaceListing(listingId: string): Promise<MarketplaceListingDto> {
  return unwrap(
    apiClient.get<ApiResponse<MarketplaceListingDto>>(`/marketplace/listings/${listingId}`),
  );
}

export function getMyMarketplaceListings(): Promise<MarketplaceListingDto[]> {
  return unwrap(apiClient.get<ApiResponse<MarketplaceListingDto[]>>("/farmer/listings"));
}

export function createMarketplaceListing(
  input: CreateMarketplaceListingRequest,
): Promise<MarketplaceListingDto> {
  return unwrap(apiClient.post<ApiResponse<MarketplaceListingDto>>("/farmer/listings", input));
}

export function updateMarketplaceListing(
  listingId: string,
  input: UpdateMarketplaceListingRequest,
): Promise<MarketplaceListingDto> {
  return unwrap(
    apiClient.patch<ApiResponse<MarketplaceListingDto>>(`/farmer/listings/${listingId}`, input),
  );
}

export function updateMarketplaceListingStatus(
  listingId: string,
  status: "ACTIVE" | "PAUSED" | "CANCELLED",
): Promise<MarketplaceListingDto> {
  return unwrap(
    apiClient.patch<ApiResponse<MarketplaceListingDto>>(`/farmer/listings/${listingId}/status`, {
      status,
    }),
  );
}
