import { useQuery } from "@tanstack/react-query";
import type {
  LatestMarketPriceQuery,
  MarketPriceHistoryQuery,
  MarketPriceQueryParams,
} from "@scs/shared-types";
import {
  fetchDistinctMarkets,
  fetchLatestMarketPrice,
  fetchMarketPriceById,
  fetchMarketPriceHistory,
  fetchMarketPrices,
} from "../services/api/marketPrices";

export function useLatestMarketPrice(params: LatestMarketPriceQuery, enabled = true) {
  return useQuery({
    queryKey: ["market-prices", "latest", params],
    queryFn: () => fetchLatestMarketPrice(params),
    enabled: Boolean(params.cropId) && enabled,
  });
}

export function useMarketPriceHistory(params: MarketPriceHistoryQuery, enabled = true) {
  return useQuery({
    queryKey: ["market-prices", "history", params],
    queryFn: () => fetchMarketPriceHistory(params),
    enabled: Boolean(params.cropId) && enabled,
  });
}

export function useMarketPrices(params?: MarketPriceQueryParams) {
  return useQuery({
    queryKey: ["market-prices", "list", params],
    queryFn: () => fetchMarketPrices(params),
  });
}

export function useMarketPriceById(id: string) {
  return useQuery({
    queryKey: ["market-prices", "detail", id],
    queryFn: () => fetchMarketPriceById(id),
    enabled: Boolean(id),
  });
}

export function useDistinctMarkets(params?: { state?: string; district?: string }) {
  return useQuery({
    queryKey: ["market-prices", "markets", params],
    queryFn: () => fetchDistinctMarkets(params),
  });
}
