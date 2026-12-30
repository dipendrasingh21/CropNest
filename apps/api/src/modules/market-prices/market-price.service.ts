import type {
  CreateMarketPriceRequest,
  LatestMarketPriceQuery,
  MarketPriceDto,
  MarketPriceHistoryQuery,
  MarketPriceListResponseDto,
  MarketPriceQueryParams,
  MarketPriceSummaryDto,
  UpdateMarketPriceRequest,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { marketPriceRepository } from "./market-price.repository";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function mapPrice(
  price: NonNullable<Awaited<ReturnType<typeof marketPriceRepository.findById>>>,
): MarketPriceDto {
  return {
    id: price.id,
    cropId: price.cropId,
    cropName: price.crop?.name,
    cropSlug: price.crop?.slug,
    varietyId: price.varietyId,
    varietyName: price.variety?.name,
    marketName: price.marketName,
    district: price.district,
    state: price.state,
    minimumPrice: price.minimumPrice !== null ? Number(price.minimumPrice) : null,
    maximumPrice: price.maximumPrice !== null ? Number(price.maximumPrice) : null,
    modalPrice: price.modalPrice !== null ? Number(price.modalPrice) : null,
    priceDate: price.priceDate,
    source: price.source,
    isGovernmentData: price.isGovernmentData,
    createdAt: price.createdAt,
  };
}

export const marketPriceService = {
  async createMarketPrice(
    _userId: string,
    _userRole: string,
    _input: CreateMarketPriceRequest,
  ): Promise<MarketPriceDto> {
    throw new AppError(
      "Manual market price creation is disabled. Market prices are now sourced from AGMARKNET government API.",
      { code: "MANUAL_MARKET_PRICE_DISABLED", statusCode: 403 },
    );
  },

  async updateMarketPrice(
    _userId: string,
    _userRole: string,
    _id: string,
    _input: UpdateMarketPriceRequest,
  ): Promise<MarketPriceDto> {
    throw new AppError(
      "Manual market price updates are disabled. Market prices are now sourced from AGMARKNET government API.",
      { code: "MANUAL_MARKET_PRICE_DISABLED", statusCode: 403 },
    );
  },

  async deleteMarketPrice(
    _userId: string,
    _userRole: string,
    _id: string,
  ): Promise<{ message: string }> {
    throw new AppError(
      "Manual market price deletion is disabled. Market prices are now sourced from AGMARKNET government API.",
      { code: "MANUAL_MARKET_PRICE_DISABLED", statusCode: 403 },
    );
  },

  async getLatestPrice(query: LatestMarketPriceQuery): Promise<MarketPriceSummaryDto> {
    const crop = await marketPriceRepository.findCropById(query.cropId);
    if (!crop) {
      throw notFound("Crop");
    }

    const latest = await marketPriceRepository.findLatest(
      query.cropId,
      query.varietyId,
      query.marketName,
      query.state,
    );

    if (!latest) {
      return {
        latestPrice: null,
        historicalTrend: [],
        minObservedPrice: null,
        maxObservedPrice: null,
        avgModalPrice: null,
      };
    }

    // Get recent 7 records for trend
    const [recentRecords] = await marketPriceRepository.findHistory(
      {
        cropId: query.cropId,
        varietyId: query.varietyId,
        marketName: query.marketName,
        state: query.state,
      },
      { page: 1, pageSize: 7 },
    );

    const trend = recentRecords.map(mapPrice);
    const modalPrices = trend
      .map((p) => p.modalPrice)
      .filter((p): p is number => p !== null && p !== undefined);

    const minObservedPrice = modalPrices.length > 0 ? Math.min(...modalPrices) : null;
    const maxObservedPrice = modalPrices.length > 0 ? Math.max(...modalPrices) : null;
    const avgModalPrice =
      modalPrices.length > 0
        ? Math.round((modalPrices.reduce((sum, p) => sum + p, 0) / modalPrices.length) * 100) / 100
        : null;

    return {
      latestPrice: mapPrice(latest),
      historicalTrend: trend,
      minObservedPrice,
      maxObservedPrice,
      avgModalPrice,
    };
  },

  async getPriceHistory(query: MarketPriceHistoryQuery): Promise<MarketPriceListResponseDto> {
    const crop = await marketPriceRepository.findCropById(query.cropId);
    if (!crop) {
      throw notFound("Crop");
    }

    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
    const startDate = query.startDate ? new Date(query.startDate) : undefined;
    const endDate = query.endDate ? new Date(query.endDate) : undefined;

    const [items, total] = await marketPriceRepository.findHistory(
      {
        cropId: query.cropId,
        varietyId: query.varietyId,
        marketName: query.marketName,
        startDate,
        endDate,
      },
      { page, pageSize },
    );

    return {
      items: items.map(mapPrice),
      total,
      page,
      pageSize,
    };
  },

  async listMarketPrices(query: MarketPriceQueryParams): Promise<MarketPriceListResponseDto> {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
    const observationDate = query.observationDate;
    const startDate = observationDate
      ? new Date(`${observationDate}T00:00:00.000Z`)
      : query.startDate
        ? new Date(query.startDate)
        : undefined;
    const endDateText = observationDate ?? query.endDate;
    const endDateExclusive =
      endDateText && /^\d{4}-\d{2}-\d{2}$/.test(endDateText)
        ? new Date(new Date(`${endDateText}T00:00:00.000Z`).getTime() + 86_400_000)
        : undefined;
    const endDate = endDateText && !endDateExclusive ? new Date(endDateText) : undefined;

    const [items, total] = await marketPriceRepository.findMany(
      {
        cropId: query.cropId,
        varietyId: query.varietyId,
        cropName: query.cropName,
        varietyName: query.varietyName,
        marketName: query.marketName,
        district: query.district,
        state: query.state,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        startDate,
        endDate,
        endDateExclusive,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        governmentOnly: true,
      },
      { page, pageSize },
    );

    return {
      items: items.map(mapPrice),
      total,
      page,
      pageSize,
    };
  },

  async getMarketPriceById(id: string): Promise<MarketPriceDto> {
    const price = await marketPriceRepository.findById(id);
    if (!price) {
      throw notFound("Market price record");
    }
    return mapPrice(price);
  },

  async listMarkets(state?: string, district?: string) {
    return marketPriceRepository.listDistinctMarkets(state, district);
  },
};
