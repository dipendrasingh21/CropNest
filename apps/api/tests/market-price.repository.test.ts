jest.mock("../src/lib/prisma", () => ({
  prisma: {
    $queryRaw: jest.fn(async () => [{ inserted: true }, { inserted: false }]),
    marketPrice: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
  },
}));

import { prisma } from "../src/lib/prisma";
import { marketPriceRepository } from "../src/modules/market-prices/market-price.repository";

describe("marketPriceRepository market identity", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("uses district and state when finding duplicate observations", async () => {
    jest.mocked(prisma.marketPrice.findFirst).mockResolvedValue(null);

    await marketPriceRepository.findDuplicate(
      "crop-1",
      null,
      "Central Mandi",
      new Date("2026-10-05T00:00:00.000Z"),
      "AGMARKNET",
      "District A",
      "State A",
    );

    expect(prisma.marketPrice.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          marketName: { equals: "Central Mandi", mode: "insensitive" },
          district: { equals: "District A", mode: "insensitive" },
          state: { equals: "State A", mode: "insensitive" },
        }),
      }),
    );
  });

  it("keeps identically named markets in different regions in distinct results", async () => {
    jest.mocked(prisma.marketPrice.findMany).mockResolvedValue([]);

    await marketPriceRepository.listDistinctMarkets();

    expect(prisma.marketPrice.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        distinct: ["marketName", "district", "state"],
      }),
    );
  });

  it("can exclude synthetic sources in the database query", async () => {
    jest.mocked(prisma.marketPrice.findMany).mockResolvedValue([]);
    jest.mocked(prisma.marketPrice.count).mockResolvedValue(0);

    await marketPriceRepository.findMany(
      { cropId: "crop-1", excludeSources: ["MANUAL_SEED"] },
      { page: 1, pageSize: 500 },
    );

    expect(prisma.marketPrice.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          source: { notIn: ["MANUAL_SEED"], mode: "insensitive" },
        }),
      }),
    );
  });

  it("persists observations in one idempotent conflict-aware batch", async () => {
    await expect(
      marketPriceRepository.upsertObservations([
        {
          cropId: "crop-1",
          varietyId: null,
          marketName: "Central Mandi",
          district: "District A",
          state: "State A",
          minimumPrice: 100,
          maximumPrice: 200,
          modalPrice: 150,
          priceDate: new Date("2026-10-05T00:00:00.000Z"),
          source: "AGMARKNET",
          isGovernmentData: true,
        },
        {
          cropId: "crop-1",
          varietyId: null,
          marketName: "Central Mandi",
          district: "District B",
          state: "State A",
          minimumPrice: 100,
          maximumPrice: 200,
          modalPrice: 150,
          priceDate: new Date("2026-10-05T00:00:00.000Z"),
          source: "AGMARKNET",
          isGovernmentData: true,
        },
      ]),
    ).resolves.toEqual({ inserted: 1, updated: 1, persisted: 2 });

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(prisma.$queryRaw).toHaveBeenCalledWith(
      expect.objectContaining({
        sql: expect.stringContaining("ON CONFLICT"),
        values: expect.arrayContaining([true]),
      }),
    );
  });
});
