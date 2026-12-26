jest.mock("../src/modules/market-prices/market-price.repository", () => ({
  marketPriceRepository: {
    findCropById: jest.fn(),
    findVarietyById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findById: jest.fn(),
    findDuplicate: jest.fn(),
    findLatest: jest.fn(),
    findHistory: jest.fn(),
    findMany: jest.fn(),
    listDistinctMarkets: jest.fn(),
  },
}));

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    $transaction: jest.fn(async (cb: any) => {
      if (typeof cb === "function") {
        return cb({});
      }
      return Promise.all(cb);
    }),
  },
}));

import { Prisma } from "@prisma/client";
import { marketPriceRepository } from "../src/modules/market-prices/market-price.repository";
import { marketPriceService } from "../src/modules/market-prices/market-price.service";

describe("MarketPriceService (Unit Tests)", () => {
  const mockCrop = {
    id: "crop-apple-1",
    name: "Kashmiri Apple",
    nameHindi: "सेब",
    slug: "kashmiri-apple",
    isActive: true,
  };

  const mockVariety = {
    id: "variety-royal-1",
    cropId: "crop-apple-1",
    name: "Royal Delicious",
    nameHindi: "रॉयल डेलिशियस",
    isActive: true,
  };

  const mockPriceRecord = {
    id: "price-1",
    cropId: "crop-apple-1",
    varietyId: "variety-royal-1",
    marketName: "Azadpur Mandi",
    district: "North Delhi",
    state: "Delhi",
    minimumPrice: new Prisma.Decimal("4500.00"),
    maximumPrice: new Prisma.Decimal("7200.00"),
    modalPrice: new Prisma.Decimal("6000.00"),
    priceDate: new Date("2026-09-12T00:00:00Z"),
    source: "APMC Daily Bulletin",
    createdAt: new Date("2026-09-12T06:00:00Z"),
    crop: mockCrop,
    variety: mockVariety,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createMarketPrice", () => {
    it("rejects all manual price creation attempts with 403", async () => {
      await expect(
        marketPriceService.createMarketPrice("user-1", "FARMER", {
          cropId: "crop-apple-1",
          marketName: "Azadpur Mandi",
          modalPrice: 6000,
          priceDate: "2026-09-12",
          source: "Manual Entry",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });

      await expect(
        marketPriceService.createMarketPrice("user-2", "ADMIN", {
          cropId: "crop-apple-1",
          marketName: "Azadpur Mandi",
          modalPrice: 6000,
          priceDate: "2026-09-12",
          source: "Manual Entry",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });
    });

    it("rejects if crop does not exist or is inactive with 403 (manual disabled)", async () => {
      (marketPriceRepository.findCropById as jest.Mock).mockResolvedValue(null);

      await expect(
        marketPriceService.createMarketPrice("admin-1", "ADMIN", {
          cropId: "nonexistent-crop",
          marketName: "Azadpur Mandi",
          modalPrice: 6000,
          priceDate: "2026-09-12",
          source: "APMC Daily Bulletin",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });
    });

    it("rejects if variety does not belong to crop with 403 (manual disabled)", async () => {
      (marketPriceRepository.findCropById as jest.Mock).mockResolvedValue(mockCrop);
      (marketPriceRepository.findVarietyById as jest.Mock).mockResolvedValue({
        id: "var-other",
        cropId: "different-crop",
        name: "Foreign Variety",
        isActive: true,
      });

      await expect(
        marketPriceService.createMarketPrice("admin-1", "ADMIN", {
          cropId: "crop-apple-1",
          varietyId: "var-other",
          marketName: "Azadpur Mandi",
          modalPrice: 6000,
          priceDate: "2026-09-12",
          source: "APMC Daily Bulletin",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });
    });

    it("rejects invalid price ranges with 403 (manual disabled)", async () => {
      (marketPriceRepository.findCropById as jest.Mock).mockResolvedValue(mockCrop);

      // min > max
      await expect(
        marketPriceService.createMarketPrice("admin-1", "ADMIN", {
          cropId: "crop-apple-1",
          marketName: "Azadpur Mandi",
          minimumPrice: 8000,
          maximumPrice: 5000,
          priceDate: "2026-09-12",
          source: "APMC",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });

      // min > modal
      await expect(
        marketPriceService.createMarketPrice("admin-1", "ADMIN", {
          cropId: "crop-apple-1",
          marketName: "Azadpur Mandi",
          minimumPrice: 6000,
          modalPrice: 5000,
          priceDate: "2026-09-12",
          source: "APMC",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });

      // modal > max
      await expect(
        marketPriceService.createMarketPrice("admin-1", "ADMIN", {
          cropId: "crop-apple-1",
          marketName: "Azadpur Mandi",
          maximumPrice: 7000,
          modalPrice: 8000,
          priceDate: "2026-09-12",
          source: "APMC",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });

      // negative price
      await expect(
        marketPriceService.createMarketPrice("admin-1", "ADMIN", {
          cropId: "crop-apple-1",
          marketName: "Azadpur Mandi",
          modalPrice: -500,
          priceDate: "2026-09-12",
          source: "APMC",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });
    });

    it("rejects duplicate price record with 403 (manual disabled)", async () => {
      (marketPriceRepository.findCropById as jest.Mock).mockResolvedValue(mockCrop);
      (marketPriceRepository.findVarietyById as jest.Mock).mockResolvedValue(mockVariety);
      (marketPriceRepository.findDuplicate as jest.Mock).mockResolvedValue(mockPriceRecord);

      await expect(
        marketPriceService.createMarketPrice("admin-1", "ADMIN", {
          cropId: "crop-apple-1",
          varietyId: "variety-royal-1",
          marketName: "Azadpur Mandi",
          minimumPrice: 4500,
          maximumPrice: 7200,
          modalPrice: 6000,
          priceDate: "2026-09-12",
          source: "APMC Daily Bulletin",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });
    });

    it("rejects manual creation even for ADMIN with 403", async () => {
      (marketPriceRepository.findCropById as jest.Mock).mockResolvedValue(mockCrop);
      (marketPriceRepository.findVarietyById as jest.Mock).mockResolvedValue(mockVariety);
      (marketPriceRepository.findDuplicate as jest.Mock).mockResolvedValue(null);
      (marketPriceRepository.create as jest.Mock).mockResolvedValue(mockPriceRecord);

      await expect(
        marketPriceService.createMarketPrice("admin-1", "ADMIN", {
          cropId: "crop-apple-1",
          varietyId: "variety-royal-1",
          marketName: "Azadpur Mandi",
          district: "North Delhi",
          state: "Delhi",
          minimumPrice: 4500,
          maximumPrice: 7200,
          modalPrice: 6000,
          priceDate: "2026-09-12",
          source: "APMC Daily Bulletin",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });
    });
  });

  describe("updateMarketPrice", () => {
    it("rejects non-ADMIN from updating price records with 403", async () => {
      await expect(
        marketPriceService.updateMarketPrice("user-1", "FARMER", "price-1", {
          modalPrice: 6500,
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
      });
    });

    it("rejects if market price record is not found with 403 (manual disabled)", async () => {
      (marketPriceRepository.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        marketPriceService.updateMarketPrice("admin-1", "ADMIN", "nonexistent-price", {
          modalPrice: 6500,
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });
    });

    it("rejects manual update even for ADMIN with 403", async () => {
      (marketPriceRepository.findById as jest.Mock).mockResolvedValue(mockPriceRecord);
      (marketPriceRepository.update as jest.Mock).mockResolvedValue({
        ...mockPriceRecord,
        modalPrice: new Prisma.Decimal("6500.00"),
      });

      await expect(
        marketPriceService.updateMarketPrice("admin-1", "ADMIN", "price-1", {
          modalPrice: 6500,
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });
    });
  });

  describe("deleteMarketPrice", () => {
    it("rejects all manual delete attempts with 403", async () => {
      await expect(
        marketPriceService.deleteMarketPrice("farmer-1", "FARMER", "price-1"),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });

      await expect(
        marketPriceService.deleteMarketPrice("admin-1", "ADMIN", "price-1"),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "MANUAL_MARKET_PRICE_DISABLED",
      });
    });
  });

  describe("getLatestPrice", () => {
    it("throws 404 if crop does not exist", async () => {
      (marketPriceRepository.findCropById as jest.Mock).mockResolvedValue(null);

      await expect(
        marketPriceService.getLatestPrice({ cropId: "invalid-crop" }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Crop not found",
      });
    });

    it("returns null latestPrice and empty trend if no price records exist", async () => {
      (marketPriceRepository.findCropById as jest.Mock).mockResolvedValue(mockCrop);
      (marketPriceRepository.findLatest as jest.Mock).mockResolvedValue(null);

      const result = await marketPriceService.getLatestPrice({ cropId: "crop-apple-1" });

      expect(result.latestPrice).toBeNull();
      expect(result.historicalTrend).toEqual([]);
      expect(result.minObservedPrice).toBeNull();
      expect(result.maxObservedPrice).toBeNull();
    });

    it("returns latest price and trend statistics when records exist", async () => {
      (marketPriceRepository.findCropById as jest.Mock).mockResolvedValue(mockCrop);
      (marketPriceRepository.findLatest as jest.Mock).mockResolvedValue(mockPriceRecord);
      (marketPriceRepository.findHistory as jest.Mock).mockResolvedValue([
        [
          mockPriceRecord,
          {
            ...mockPriceRecord,
            id: "price-2",
            modalPrice: new Prisma.Decimal("5800.00"),
            priceDate: new Date("2026-09-11T00:00:00Z"),
          },
        ],
        2,
      ]);

      const result = await marketPriceService.getLatestPrice({
        cropId: "crop-apple-1",
        marketName: "Azadpur Mandi",
      });

      expect(result.latestPrice?.id).toBe("price-1");
      expect(result.latestPrice?.modalPrice).toBe(6000);
      expect(result.historicalTrend.length).toBe(2);
      expect(result.minObservedPrice).toBe(5800);
      expect(result.maxObservedPrice).toBe(6000);
      expect(result.avgModalPrice).toBe(5900);
    });
  });

  describe("getPriceHistory", () => {
    it("returns paginated price history for crop", async () => {
      (marketPriceRepository.findCropById as jest.Mock).mockResolvedValue(mockCrop);
      (marketPriceRepository.findHistory as jest.Mock).mockResolvedValue([[mockPriceRecord], 1]);

      const result = await marketPriceService.getPriceHistory({
        cropId: "crop-apple-1",
        page: 1,
        pageSize: 10,
      });

      expect(result.items.length).toBe(1);
      expect(result.total).toBe(1);
      expect(result.items[0]?.modalPrice).toBe(6000);
    });
  });

  describe("listMarkets", () => {
    it("returns distinct list of markets", async () => {
      (marketPriceRepository.listDistinctMarkets as jest.Mock).mockResolvedValue([
        { marketName: "Azadpur Mandi", district: "North Delhi", state: "Delhi" },
        { marketName: "Vashi APMC", district: "Navi Mumbai", state: "Maharashtra" },
      ]);

      const markets = await marketPriceService.listMarkets();
      expect(markets.length).toBe(2);
      expect(markets[0]?.marketName).toBe("Azadpur Mandi");
    });
  });
});
