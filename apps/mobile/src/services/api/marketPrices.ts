import type {
  LatestMarketPriceQuery,
  MarketPriceDto,
  MarketPriceHistoryQuery,
  MarketPriceListResponseDto,
  MarketPriceQueryParams,
  MarketPriceSummaryDto,
} from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) {
    throw new Error("Market price request was not successful");
  }
  return response.data.data;
}

export function fetchLatestMarketPrice(
  params: LatestMarketPriceQuery,
): Promise<MarketPriceSummaryDto> {
  return unwrap(
    apiClient.get<ApiResponse<MarketPriceSummaryDto>>("/market-prices/latest", {
      params,
    }),
  );
}

export function fetchMarketPriceHistory(
  params: MarketPriceHistoryQuery,
): Promise<MarketPriceListResponseDto> {
  return unwrap(
    apiClient.get<ApiResponse<MarketPriceListResponseDto>>("/market-prices/history", {
      params,
    }),
  );
}

export function fetchMarketPrices(
  params?: MarketPriceQueryParams,
): Promise<MarketPriceListResponseDto> {
  return unwrap(
    apiClient.get<ApiResponse<MarketPriceListResponseDto>>("/market-prices", {
      params,
    }),
  );
}

export function fetchMarketPriceById(id: string): Promise<MarketPriceDto> {
  return unwrap(apiClient.get<ApiResponse<MarketPriceDto>>(`/market-prices/${id}`));
}

export function fetchDistinctMarkets(params?: {
  state?: string;
  district?: string;
}): Promise<Array<{ marketName: string; district: string | null; state: string | null }>> {
  return unwrap(
    apiClient.get<
      ApiResponse<Array<{ marketName: string; district: string | null; state: string | null }>>
    >("/market-prices/markets", { params }),
  );
}
