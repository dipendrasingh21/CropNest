jest.mock("../src/lib/prisma", () => ({
  prisma: {
    marketPriceSyncJob: {
      findFirst: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));
jest.mock("../src/modules/platform-settings/platform-setting.repository", () => ({
  platformSettingRepository: {
    getValueOrDefault: jest.fn(),
    set: jest.fn(),
  },
}));
jest.mock("../src/modules/market-prices/market-price-sync.service", () => ({
  getMarketPriceSyncLimits: () => ({ pageSize: 500, maxPages: 200 }),
  marketPriceSyncService: { syncPage: jest.fn() },
}));

import type { MarketPriceSyncJob } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { platformSettingRepository } from "../src/modules/platform-settings/platform-setting.repository";
import { marketPriceSyncService } from "../src/modules/market-prices/market-price-sync.service";
import { marketPriceSyncJobsService } from "../src/modules/market-prices/market-price-sync-jobs.service";

const mockedPrisma = prisma as jest.Mocked<typeof prisma>;
const mockedSettings = platformSettingRepository as jest.Mocked<
  typeof platformSettingRepository
>;
const mockedSync = marketPriceSyncService as jest.Mocked<typeof marketPriceSyncService>;

function makeJob(overrides: Partial<MarketPriceSyncJob> = {}): MarketPriceSyncJob {
  return {
    id: "sync-job-1",
    source: "AGMARKNET",
    status: "QUEUED",
    configSnapshot: {
      source: "AGMARKNET",
      enabled: true,
      refreshIntervalMin: 360,
    },
    createdBy: "admin-1",
    workerId: null,
    availableAt: new Date("2026-10-27T00:00:00.000Z"),
    leaseExpiresAt: null,
    startedAt: null,
    completedAt: null,
    lastHeartbeatAt: null,
    pageSize: 500,
    maxPages: 200,
    nextOffset: 0,
    pagesFetched: 0,
    recordsReceived: 0,
    recordsValidated: 0,
    recordsPersisted: 0,
    recordsInserted: 0,
    recordsUpdated: 0,
    recordsRejected: 0,
    recordsUnmatched: 0,
    newCropsCreated: 0,
    newVarietiesCreated: 0,
    newMandisAdded: 0,
    totalRecords: null,
    stateCoverage: [],
    districtCoverage: [],
    retryCount: 0,
    maxRetries: 3,
    lastPageSignature: null,
    pageSignatures: [],
    cancelRequestedAt: null,
    errorCode: null,
    errorMessage: null,
    createdAt: new Date("2026-10-27T00:00:00.000Z"),
    updatedAt: new Date("2026-10-27T00:00:00.000Z"),
    ...overrides,
  };
}

describe("marketPriceSyncJobsService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("queues an external sync and returns a safe progress DTO", async () => {
    const config = {
      source: "AGMARKNET" as const,
      enabled: true,
      refreshIntervalMin: 360,
      baseUrl: "https://api.data.gov.in/resource/test",
    };
    const job = makeJob();
    (mockedPrisma.marketPriceSyncJob.findFirst as jest.Mock).mockResolvedValue(null);
    (mockedPrisma.marketPriceSyncJob.create as jest.Mock).mockResolvedValue(job);
    mockedSettings.set.mockResolvedValue({} as never);

    await expect(marketPriceSyncJobsService.enqueue("admin-1", config)).resolves.toMatchObject({
      id: job.id,
      status: "QUEUED",
      pagesFetched: 0,
      stateCoverage: [],
      rejectedRecordCount: 0,
    });
    expect(mockedPrisma.marketPriceSyncJob.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          source: "AGMARKNET",
          createdBy: "admin-1",
          pageSize: 500,
          maxPages: 200,
        }),
      }),
    );
    expect(mockedSettings.set).toHaveBeenCalledWith(
      "platform:market-price:config",
      expect.objectContaining({ lastSyncStatus: "PENDING" }),
      { category: "MARKET_PRICE", dataType: "json", isPublic: false },
    );
  });

  it("atomically claims a job and advances exactly one persisted page", async () => {
    const job = makeJob();
    const completedPageJob = makeJob({
      status: "RUNNING",
      workerId: "test-worker",
      pagesFetched: 1,
      nextOffset: 10,
      recordsReceived: 10,
      recordsPersisted: 8,
      recordsInserted: 6,
      recordsUpdated: 2,
      stateCoverage: ["State A"],
      districtCoverage: ["District A"],
    });
    (mockedPrisma.marketPriceSyncJob.findFirst as jest.Mock).mockResolvedValue(job);
    (mockedPrisma.marketPriceSyncJob.updateMany as jest.Mock).mockResolvedValue({ count: 1 });
    (mockedPrisma.marketPriceSyncJob.findUnique as jest.Mock)
      .mockResolvedValueOnce(job)
      .mockResolvedValueOnce(completedPageJob);
    mockedSync.syncPage.mockResolvedValue({
      offset: 0,
      pageSize: 500,
      signature: "page-signature",
      rowsReceived: 10,
      rowsValidated: 10,
      rowsPersisted: 8,
      rowsInserted: 6,
      rowsUpdated: 2,
      rowsRejected: 1,
      rowsUnmatched: 1,
      newCropsCreated: 0,
      newVarietiesCreated: 0,
      newMandisAdded: 0,
      totalRecords: 10,
      hasMore: false,
    });
    mockedSettings.getValueOrDefault.mockResolvedValue({
      source: "AGMARKNET",
      enabled: true,
      refreshIntervalMin: 360,
    });
    mockedSettings.set.mockResolvedValue({} as never);

    await expect(marketPriceSyncJobsService.runWorkerOnce()).resolves.toBe(true);

    expect(mockedPrisma.marketPriceSyncJob.updateMany).toHaveBeenCalledTimes(2);
    expect(mockedSync.syncPage).toHaveBeenCalledWith(
      expect.objectContaining({ source: "AGMARKNET", enabled: true }),
      expect.objectContaining({ offset: 0, pageSize: 500, jobId: job.id }),
    );
    expect(mockedSettings.set).toHaveBeenCalledWith(
      "platform:market-price:config",
      expect.objectContaining({ lastSyncStatus: "SUCCESS" }),
      { category: "MARKET_PRICE", dataType: "json", isPublic: false },
    );
  });

  it("does not process a job if its atomic lease claim loses a race", async () => {
    (mockedPrisma.marketPriceSyncJob.findFirst as jest.Mock)
      .mockResolvedValueOnce(makeJob())
      .mockResolvedValueOnce(null);
    (mockedPrisma.marketPriceSyncJob.updateMany as jest.Mock).mockResolvedValue({ count: 0 });

    await expect(marketPriceSyncJobsService.runWorkerOnce()).resolves.toBe(false);
    expect(mockedSync.syncPage).not.toHaveBeenCalled();
  });
});
