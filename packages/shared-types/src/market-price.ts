export interface MarketPriceDto {
  id: string;
  cropId: string;
  cropName?: string;
  cropSlug?: string;
  varietyId?: string | null;
  varietyName?: string | null;
  marketName: string;
  district?: string | null;
  state?: string | null;
  minimumPrice?: number | null;
  maximumPrice?: number | null;
  modalPrice?: number | null;
  priceDate: Date | string;
  source: string;
  isGovernmentData: boolean;
  createdAt: Date | string;
}

export interface CreateMarketPriceRequest {
  cropId: string;
  varietyId?: string | null;
  marketName: string;
  district?: string | null;
  state?: string | null;
  minimumPrice?: number | null;
  maximumPrice?: number | null;
  modalPrice?: number | null;
  priceDate: string | Date;
  source: string;
}

export interface UpdateMarketPriceRequest {
  cropId?: string;
  varietyId?: string | null;
  marketName?: string;
  district?: string | null;
  state?: string | null;
  minimumPrice?: number | null;
  maximumPrice?: number | null;
  modalPrice?: number | null;
  priceDate?: string | Date;
  source?: string;
}

export interface MarketPriceQueryParams {
  cropId?: string;
  varietyId?: string;
  marketName?: string;
  district?: string;
  state?: string;
  cropName?: string;
  varietyName?: string;
  observationDate?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?:
    | "priceDate"
    | "cropName"
    | "marketName"
    | "state"
    | "modalPrice"
    | "minimumPrice"
    | "maximumPrice";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface MarketPriceCoverageDto {
  states: number;
  stateBreakdown?: Array<{
    state: string;
    observations: number;
  }>;
  districts: number;
  mandis: number;
  crops: number;
  observations: number;
  latestObservationDate: Date | string | null;
  lastSuccessfulSyncAt: Date | string | null;
  unmatchedRecords: number;
}

export interface LatestMarketPriceQuery {
  cropId: string;
  varietyId?: string;
  marketName?: string;
  state?: string;
}

export interface MarketPriceHistoryQuery {
  cropId: string;
  varietyId?: string;
  marketName?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface MarketPriceListResponseDto {
  items: MarketPriceDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MarketPriceSummaryDto {
  latestPrice: MarketPriceDto | null;
  historicalTrend: MarketPriceDto[];
  minObservedPrice?: number | null;
  maxObservedPrice?: number | null;
  avgModalPrice?: number | null;
}
