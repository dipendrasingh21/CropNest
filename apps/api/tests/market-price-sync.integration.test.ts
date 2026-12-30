import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { marketPriceSyncService } from "../src/modules/market-prices/market-price-sync.service";

describe("Market price provider sync - PostgreSQL integration", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const cropId = `sync-crop-${suffix}`;
  const originalApiKey = process.env.AGMARKNET_API_KEY;
  const originalFetch = global.fetch;

  beforeAll(async () => {
    process.env.AGMARKNET_API_KEY = "integration-test-key";
    await prisma.crop.create({
      data: {
        id: cropId,
        name: `Test Crop ${suffix}`,
        nameHindi: "Tomato",
        slug: `test-crop-${suffix}`,
        isActive: true,
      },
    });
  });

  afterAll(async () => {
    global.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.AGMARKNET_API_KEY;
    else process.env.AGMARKNET_API_KEY = originalApiKey;
    await prisma.marketPrice.deleteMany({ where: { cropId } });
    await prisma.crop.delete({ where: { id: cropId } });
  });

  it("normalizes the Agmarknet response and persists an AGMARKNET record", async () => {
    let providerRecords = [
      {
        commodity: `Test Crop ${suffix}`,
        variety: `Test Crop ${suffix}`,
        market: "Azadpur",
        district: "North Delhi",
        state: "Delhi",
        min_price: "1200",
        max_price: "1800",
        modal_price: "1500",
        arrival_date: "05/10/2026",
      },
    ];
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        records: providerRecords,
      }),
    }) as unknown as typeof fetch;

    const config = {
      source: "AGMARKNET",
      baseUrl: "https://api.data.gov.in/resource/market-prices",
      enabled: true,
      refreshIntervalMin: 60,
    } as const;

    expect(await marketPriceSyncService.sync(config)).toBe(1);
    expect(await marketPriceSyncService.sync(config)).toBe(1);
    providerRecords = [{ ...providerRecords[0]!, modal_price: "1600" }];
    expect(await marketPriceSyncService.sync(config)).toBe(1);
    providerRecords = [
      ...providerRecords,
      { ...providerRecords[0]!, arrival_date: "06/10/2026", modal_price: "1700" },
    ];
    expect(await marketPriceSyncService.sync(config)).toBe(2);

    const stored = await prisma.$queryRaw<Array<{ count: bigint }>>(Prisma.sql`
      SELECT COUNT(*) AS count
      FROM "MarketPrice"
      WHERE "cropId" = ${cropId}
        AND "isGovernmentData" = true
    `);
    expect(Number(stored[0]?.count)).toBe(2);
    const records = await prisma.marketPrice.findMany({
      where: { cropId },
      orderBy: { priceDate: "asc" },
    });

    expect(records).toHaveLength(2);
    expect(records[0]).toMatchObject({
      cropId,
      marketName: "Azadpur",
      district: "North Delhi",
      state: "Delhi",
      source: "AGMARKNET",
      isGovernmentData: true,
    });
    expect(records[0]?.modalPrice?.toString()).toBe("1600");
    expect(records[0]?.priceDate.toISOString().slice(0, 10)).toBe("2026-10-05");
    expect(records[1]?.modalPrice?.toString()).toBe("1700");
    expect(records[1]?.priceDate.toISOString().slice(0, 10)).toBe("2026-10-06");
    expect(global.fetch).toHaveBeenCalledWith(
      expect.objectContaining({
        search: expect.stringContaining("api-key=integration-test-key"),
      }),
      expect.anything(),
    );
  });
});
