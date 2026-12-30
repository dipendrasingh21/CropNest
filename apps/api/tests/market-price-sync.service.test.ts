jest.mock("../src/lib/prisma", () => ({
  prisma: {
    crop: { findMany: jest.fn(), createMany: jest.fn() },
    cropVariety: { findMany: jest.fn(), createMany: jest.fn() },
    mandi: { findMany: jest.fn(), createMany: jest.fn() },
    marketPrice: { count: jest.fn() },
  },
}));
jest.mock("../src/modules/market-prices/market-price.repository", () => ({
  marketPriceRepository: {
    findDuplicate: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    upsertObservations: jest.fn(),
  },
}));

import { prisma } from "../src/lib/prisma";
import { marketPriceRepository } from "../src/modules/market-prices/market-price.repository";
import { marketPriceSyncService } from "../src/modules/market-prices/market-price-sync.service";
import { seedUpMarketPrices } from "../prisma/seed-market-prices";

const mockedPrisma = prisma as jest.Mocked<typeof prisma>;
const mockedRepository = marketPriceRepository as jest.Mocked<typeof marketPriceRepository>;

describe("marketPriceSyncService", () => {
  const originalApiKey = process.env.AGMARKNET_API_KEY;
  const originalNodeEnv = process.env.NODE_ENV;
  const fetchMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (mockedPrisma.crop.createMany as jest.Mock).mockResolvedValue({ count: 0 });
    (mockedPrisma.cropVariety.findMany as jest.Mock).mockResolvedValue([]);
    (mockedPrisma.cropVariety.createMany as jest.Mock).mockResolvedValue({ count: 0 });
    (mockedPrisma.mandi.findMany as jest.Mock).mockResolvedValue([]);
    (mockedPrisma.mandi.createMany as jest.Mock).mockResolvedValue({ count: 0 });
    (mockedRepository.upsertObservations as jest.Mock).mockImplementation(
      async (observations: unknown[]) => ({
        inserted: observations.length,
        updated: 0,
        persisted: observations.length,
      }),
    );
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterAll(() => {
    if (originalApiKey === undefined) delete process.env.AGMARKNET_API_KEY;
    else process.env.AGMARKNET_API_KEY = originalApiKey;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  });

  it("refuses to seed synthetic market prices in production", async () => {
    const previousNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      await expect(seedUpMarketPrices()).rejects.toThrow(
        "Synthetic MANUAL_SEED market prices are disabled in production.",
      );
      expect(mockedPrisma.crop.findMany).not.toHaveBeenCalled();
    } finally {
      if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previousNodeEnv;
    }
  });

  it("keeps local datastore sync read-only", async () => {
    (mockedPrisma.marketPrice.count as jest.Mock).mockResolvedValue(12);
    await expect(
      marketPriceSyncService.sync({
        source: "LOCAL_DATASTORE",
        enabled: true,
        refreshIntervalMin: 360,
      }),
    ).resolves.toBe(12);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("normalizes and stores Agmarknet records using the existing crop and market models", async () => {
    process.env.AGMARKNET_API_KEY = "test-provider-key-1234567890";
    (mockedPrisma.crop.findMany as jest.Mock).mockResolvedValue([
      { id: "crop-tomato", slug: "tomato", varieties: [] },
    ]);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        records: [
          {
            commodity: "Tomato",
            variety: "Tomato",
            market: "Azadpur",
            district: "North Delhi",
            state: "Delhi",
            min_price: "1200",
            max_price: "1800",
            modal_price: "1500",
            arrival_date: "05/10/2026",
          },
        ],
      }),
    });

    await expect(
      marketPriceSyncService.sync({
        source: "AGMARKNET",
        baseUrl: "https://api.data.gov.in/resource/market-prices",
        enabled: true,
        refreshIntervalMin: 360,
      }),
    ).resolves.toBe(1);

    const requestedUrl = fetchMock.mock.calls[0]?.[0] as URL;
    expect(requestedUrl.searchParams.get("api-key")).toBe("test-provider-key-1234567890");
    expect(requestedUrl.searchParams.get("format")).toBe("json");
    expect(mockedRepository.upsertObservations).toHaveBeenCalledWith([
      expect.objectContaining({
        cropId: "crop-tomato",
        varietyId: null,
        isGovernmentData: true,
        marketName: "Azadpur",
        source: "AGMARKNET",
        minimumPrice: 1200,
        priceDate: new Date("2026-10-05T00:00:00.000Z"),
        district: "North Delhi",
        state: "Delhi",
      }),
    ]);
  });

  it("imports 10,001 records in bounded offset pages", async () => {
    process.env.AGMARKNET_API_KEY = "test-provider-key-1234567890";
    (mockedPrisma.crop.findMany as jest.Mock).mockResolvedValue([
      { id: "crop-tomato", slug: "tomato", varieties: [] },
    ]);
    fetchMock.mockImplementation((input) => {
      const requestUrl = new URL(String(input));
      const offset = Number(requestUrl.searchParams.get("offset"));
      const limit = Number(requestUrl.searchParams.get("limit"));
      const count = Math.min(limit, 10001 - offset);
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          records: Array.from({ length: count }, (_, index) => ({
            commodity: "Tomato",
            market: `Mandi ${offset + index}`,
            district: "District",
            state: "State",
            modal_price: "1500",
            arrival_date: "05/10/2026",
          })),
        }),
      });
    });

    await expect(
      marketPriceSyncService.sync({
        source: "AGMARKNET",
        baseUrl: "https://api.data.gov.in/resource/market-prices",
        enabled: true,
        refreshIntervalMin: 360,
      }),
    ).resolves.toBe(10001);

    expect(fetchMock).toHaveBeenCalledTimes(21);
    expect(new URL(String(fetchMock.mock.calls[0]?.[0])).searchParams.get("offset")).toBe("0");
    expect(new URL(String(fetchMock.mock.calls[1]?.[0])).searchParams.get("offset")).toBe("500");
    expect(new URL(String(fetchMock.mock.calls[20]?.[0])).searchParams.get("offset")).toBe("10000");
    expect(mockedRepository.upsertObservations).toHaveBeenCalledTimes(21);
    expect(
      (mockedRepository.upsertObservations as jest.Mock).mock.calls.reduce(
        (total, [observations]) => total + observations.length,
        0,
      ),
    ).toBe(10001);
  });

  it("preserves same-named markets from different states as separate identities", async () => {
    process.env.AGMARKNET_API_KEY = "test-provider-key-1234567890";
    (mockedPrisma.crop.findMany as jest.Mock).mockResolvedValue([
      { id: "crop-tomato", slug: "tomato", varieties: [] },
    ]);
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        records: ["State A", "State B"].map((state) => ({
          commodity: "Tomato",
          market: "Central Mandi",
          district: "Central District",
          state,
          modal_price: "1500",
          arrival_date: "05/10/2026",
        })),
      }),
    });

    await expect(
      marketPriceSyncService.sync({
        source: "AGMARKNET",
        baseUrl: "https://api.data.gov.in/resource/market-prices",
        enabled: true,
        refreshIntervalMin: 360,
      }),
    ).resolves.toBe(2);
    expect(mockedRepository.upsertObservations).toHaveBeenCalledWith([
      expect.objectContaining({
        marketName: "Central Mandi",
        district: "Central District",
        state: "State A",
      }),
      expect.objectContaining({
        marketName: "Central Mandi",
        district: "Central District",
        state: "State B",
      }),
    ]);
  });

  it("isolates an invalid record without losing valid records from its page", async () => {
    process.env.AGMARKNET_API_KEY = "test-provider-key-1234567890";
    (mockedPrisma.crop.findMany as jest.Mock).mockResolvedValue([
      { id: "crop-tomato", slug: "tomato", varieties: [] },
    ]);
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        records: [
          {
            commodity: "Tomato",
            market: "Invalid Mandi",
            modal_price: "1000001",
            arrival_date: "05/10/2026",
          },
          {
            commodity: "Tomato",
            market: "Valid Mandi",
            modal_price: "1500",
            arrival_date: "05/10/2026",
          },
        ],
      }),
    });

    await expect(
      marketPriceSyncService.sync({
        source: "AGMARKNET",
        baseUrl: "https://api.data.gov.in/resource/market-prices",
        enabled: true,
        refreshIntervalMin: 360,
      }),
    ).resolves.toBe(1);
    expect(mockedRepository.upsertObservations).toHaveBeenCalledWith([
      expect.objectContaining({ marketName: "Valid Mandi" }),
    ]);
  });

  it("rejects non-HTTPS or non-provider URLs before making a request", async () => {
    await expect(
      marketPriceSyncService.sync({
        source: "ENAM",
        baseUrl: "http://localhost:8080/feed",
        enabled: true,
        refreshIntervalMin: 360,
      }),
    ).rejects.toMatchObject({ code: "INVALID_MARKET_PRICE_PROVIDER_URL", statusCode: 422 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a custom proxy before sending AGMARKNET credentials", async () => {
    process.env.AGMARKNET_API_KEY = "test-provider-key-1234567890";
    await expect(
      marketPriceSyncService.sync({
        source: "AGMARKNET",
        baseUrl: "https://api.data.gov.in/resource/default",
        customProviderUrl: "https://proxy.example/market-prices",
        enabled: true,
        refreshIntervalMin: 60,
      }),
    ).rejects.toMatchObject({
      code: "INVALID_MARKET_PRICE_PROVIDER_URL",
      statusCode: 422,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockedRepository.upsertObservations).not.toHaveBeenCalled();
  });

  it("rejects private-network custom provider URLs", async () => {
    process.env.AGMARKNET_API_KEY = "test-provider-key-1234567890";
    await expect(
      marketPriceSyncService.sync({
        source: "AGMARKNET",
        customProviderUrl: "https://127.0.0.1/resource",
        enabled: true,
        refreshIntervalMin: 60,
      }),
    ).rejects.toMatchObject({ code: "INVALID_MARKET_PRICE_PROVIDER_URL", statusCode: 422 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("retries timeouts twice and returns a 504 after the final attempt", async () => {
    process.env.AGMARKNET_API_KEY = "test-provider-key-1234567890";
    const timeoutError = Object.assign(new Error("request aborted"), { name: "AbortError" });
    fetchMock.mockRejectedValue(timeoutError);

    await expect(
      marketPriceSyncService.sync({
        source: "AGMARKNET",
        baseUrl: "https://api.data.gov.in/resource/market-prices",
        enabled: true,
        refreshIntervalMin: 60,
      }),
    ).rejects.toMatchObject({
      code: "MARKET_PRICE_PROVIDER_TIMEOUT",
      statusCode: 504,
      message: "Sync timed out after 30s. Try again or check your internet connection.",
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("retries a rate-limited provider after its Retry-After delay", async () => {
    process.env.AGMARKNET_API_KEY = "test-provider-key-1234567890";
    (mockedPrisma.crop.findMany as jest.Mock).mockResolvedValue([]);
    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers: { get: () => "2" },
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ records: [] }),
      });

    jest.useFakeTimers();
    try {
      const sync = marketPriceSyncService.sync({
        source: "AGMARKNET",
        baseUrl: "https://api.data.gov.in/resource/market-prices",
        enabled: true,
        refreshIntervalMin: 60,
      });
      await jest.runAllTimersAsync();

      await expect(sync).resolves.toBe(0);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it("does not retry HTTP 403 and reports provider access ambiguity without secrets", async () => {
    const apiKey = "test-provider-key-1234567890";
    process.env.AGMARKNET_API_KEY = apiKey;
    fetchMock.mockResolvedValue({
      ok: false,
      status: 403,
      headers: { get: () => null },
    });

    await expect(
      marketPriceSyncService.sync({
        source: "AGMARKNET",
        baseUrl: "https://api.data.gov.in/resource/market-prices",
        enabled: true,
        refreshIntervalMin: 60,
      }),
    ).rejects.toMatchObject({
      code: "MARKET_PRICE_PROVIDER_ACCESS_DENIED",
      message: expect.stringContaining("invalid key, resource permission"),
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(fetchMock.mock.results)).not.toContain(apiKey);
  });

  it("continues after an incomplete page when the provider total shows more records", async () => {
    process.env.AGMARKNET_API_KEY = "test-provider-key-1234567890";
    (mockedPrisma.crop.findMany as jest.Mock).mockResolvedValue([
      { id: "crop-tomato", slug: "tomato", varieties: [] },
    ]);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          total: 2,
          records: [
            {
              commodity: "Tomato",
              market: "Mandi A",
              modal_price: "1500",
              arrival_date: "05/10/2026",
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          total: 2,
          records: [
            {
              commodity: "Tomato",
              market: "Mandi B",
              modal_price: "1600",
              arrival_date: "05/10/2026",
            },
          ],
        }),
      });

    await expect(
      marketPriceSyncService.sync({
        source: "AGMARKNET",
        baseUrl: "https://api.data.gov.in/resource/market-prices",
        enabled: true,
        refreshIntervalMin: 60,
      }),
    ).resolves.toBe(2);
    expect(new URL(String(fetchMock.mock.calls[0]?.[0])).searchParams.get("offset")).toBe("0");
    expect(new URL(String(fetchMock.mock.calls[1]?.[0])).searchParams.get("offset")).toBe("1");
  });

  it("rejects invalid provider prices and reports when a page has no usable records", async () => {
    process.env.AGMARKNET_API_KEY = "test-provider-key-1234567890";
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        records: [
          {
            commodity: "Tomato",
            market: "Agra Mandi",
            min_price: "1200",
            max_price: "1800",
            modal_price: "1000001",
            arrival_date: "05/10/2026",
          },
        ],
      }),
    });

    await expect(
      marketPriceSyncService.sync({
        source: "AGMARKNET",
        baseUrl: "https://api.data.gov.in/resource/market-prices",
        enabled: true,
        refreshIntervalMin: 360,
      }),
    ).rejects.toMatchObject({ code: "MARKET_PRICE_SYNC_NO_USABLE_RECORDS", statusCode: 502 });
    expect(mockedPrisma.crop.findMany).not.toHaveBeenCalled();
    expect(mockedRepository.upsertObservations).not.toHaveBeenCalled();
  });
});
