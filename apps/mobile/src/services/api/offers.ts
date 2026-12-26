import type { CreateMarketplaceOfferRequest, MarketplaceOfferDto } from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error("Offer request was not successful");
  return response.data.data;
}

export function createMarketplaceOffer(
  input: CreateMarketplaceOfferRequest,
): Promise<MarketplaceOfferDto> {
  return unwrap(apiClient.post<ApiResponse<MarketplaceOfferDto>>("/buyer/offers", input));
}

export function getMyOffers(): Promise<MarketplaceOfferDto[]> {
  return unwrap(apiClient.get<ApiResponse<MarketplaceOfferDto[]>>("/buyer/offers"));
}

export function getMyOffer(offerId: string): Promise<MarketplaceOfferDto> {
  return unwrap(apiClient.get<ApiResponse<MarketplaceOfferDto>>(`/buyer/offers/${offerId}`));
}

export function cancelMarketplaceOffer(offerId: string): Promise<MarketplaceOfferDto> {
  return unwrap(
    apiClient.post<ApiResponse<MarketplaceOfferDto>>(`/buyer/offers/${offerId}/cancel`),
  );
}

export function getListingOffers(): Promise<MarketplaceOfferDto[]> {
  return unwrap(apiClient.get<ApiResponse<MarketplaceOfferDto[]>>("/farmer/offers"));
}

export function updateListingOfferStatus(
  offerId: string,
  status: "ACCEPTED" | "REJECTED",
): Promise<MarketplaceOfferDto> {
  return unwrap(
    apiClient.patch<ApiResponse<MarketplaceOfferDto>>(`/farmer/offers/${offerId}/status`, {
      status,
    }),
  );
}
