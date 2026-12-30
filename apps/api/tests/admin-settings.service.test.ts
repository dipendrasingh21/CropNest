jest.mock("../src/lib/prisma", () => ({ prisma: { user: { findUnique: jest.fn() } } }));
jest.mock("../src/modules/platform-settings/platform-setting.repository", () => ({
  platformSettingRepository: {
    getValueOrDefault: jest.fn(async (_key: string, fallback: unknown) => fallback),
    set: jest.fn(async () => ({})),
    listAll: jest.fn(async () => []),
    resetToDefaults: jest.fn(async () => ({ changed: 0, deleted: 0 })),
  },
}));
jest.mock("../src/modules/commissions/commission.repository", () => ({
  commissionRepository: { listAll: jest.fn(async () => []), bulkUpsert: jest.fn(async () => []) },
}));
jest.mock("../src/modules/notification-preferences/notification-preference.repository", () => ({
  notificationPreferenceRepository: {
    getForUser: jest.fn(async () => []),
    bulkUpsert: jest.fn(async () => []),
  },
}));
jest.mock("../src/modules/audit-logs/audit-log.repository", () => ({
  auditLogRepository: { create: jest.fn(async () => ({})) },
}));
jest.mock("../src/modules/auth/refresh-session.repository", () => ({
  refreshSessionRepository: { revokeAllUserSessions: jest.fn(async () => 0) },
}));
jest.mock("../src/config/redis", () => ({
  clearAppCache: jest.fn(async () => ({ performed: true, keysCleared: 0 })),
  pingRedis: jest.fn(async () => ({ ok: false, latencyMs: 0 })),
}));
jest.mock("../src/modules/market-prices/market-price-sync-jobs.service", () => ({
  marketPriceSyncJobsService: {
    enqueue: jest.fn(async () => ({
      id: "market-sync-job-1",
      source: "AGMARKNET",
      status: "QUEUED",
      createdAt: new Date("2026-10-27T00:00:00.000Z"),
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
      totalRecords: null,
      stateCoverage: [],
      districtCoverage: [],
      retryCount: 0,
      errorCode: null,
      errorMessage: null,
      rejectedRecordCount: 0,
    })),
  },
}));
jest.mock("../src/common/utils/password", () => ({
  verifyPassword: jest.fn(),
  hashPassword: jest.fn(),
}));

import { platformSettingRepository } from "../src/modules/platform-settings/platform-setting.repository";
import { prisma } from "../src/lib/prisma";
import { refreshSessionRepository } from "../src/modules/auth/refresh-session.repository";
import { auditLogRepository } from "../src/modules/audit-logs/audit-log.repository";
import { marketPriceSyncJobsService } from "../src/modules/market-prices/market-price-sync-jobs.service";
import { AdminSettingsService } from "../src/modules/admin/admin-settings.service";

const service = new AdminSettingsService();
const admin = { userId: "admin-settings-test", role: "ADMIN" };
const settingRepository = platformSettingRepository as jest.Mocked<
  typeof platformSettingRepository
>;
const marketSync = marketPriceSyncJobsService as jest.Mocked<typeof marketPriceSyncJobsService>;
const mockedPrisma = prisma as jest.Mocked<typeof prisma>;
const mockedRefreshSessions = refreshSessionRepository as jest.Mocked<
  typeof refreshSessionRepository
>;
const mockedAuditLogs = auditLogRepository as jest.Mocked<typeof auditLogRepository>;

describe("AdminSettingsService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (settingRepository.getValueOrDefault as jest.Mock).mockImplementation(
      async (_key: string, fallback: unknown) => fallback,
    );
  });

  it("returns safe market-price and storage defaults when no setting rows exist", async () => {
    await expect(service.getMarketPriceConfig(admin)).resolves.toEqual({
      source: "LOCAL_DATASTORE",
      enabled: true,
      refreshIntervalMin: 60,
      lastSyncStatus: "NEVER",
      lastSyncAt: null,
    });
    await expect(service.getStorageHubConfig(admin)).resolves.toEqual({
      defaultDiscoveryMode: "DISTRICT",
      defaultHubSelectionRule: "CLOSEST",
      requireVerifiedFacilities: false,
      defaultOperationalStatus: "ACTIVE",
    });
  });

  it("persists validated global settings through the generic update method", async () => {
    await service.updateSetting(admin, "platform:storage-hub:config", {
      requireVerifiedFacilities: true,
    });

    expect(settingRepository.set).toHaveBeenCalledWith(
      "platform:storage-hub:config",
      {
        defaultDiscoveryMode: "DISTRICT",
        defaultHubSelectionRule: "CLOSEST",
        requireVerifiedFacilities: true,
        defaultOperationalStatus: "ACTIVE",
      },
      { category: "STORAGE_HUB", dataType: "json", isPublic: false },
    );
  });

  it("rejects non-admin actors and unsupported setting keys", async () => {
    await expect(service.getMarketPriceConfig({ ...admin, role: "BUYER" })).rejects.toMatchObject({
      statusCode: 403,
    });
    await expect(service.updateSetting(admin, "admin-profile", {})).rejects.toMatchObject({
      statusCode: 400,
      code: "SETTING_NOT_ALLOWED",
    });
  });

  it("rejects invalid setting values before persistence", async () => {
    await expect(
      service.updateSetting(admin, "platform:market-price:config", { source: "UNKNOWN" }),
    ).rejects.toMatchObject({ statusCode: 422, code: "VALIDATION_ERROR" });
    expect(settingRepository.set).not.toHaveBeenCalled();
  });

  it("allows Super Admin to revoke a standard Admin's sessions and audits the actor", async () => {
    (mockedPrisma.user.findUnique as jest.Mock).mockResolvedValue({ role: "ADMIN" });
    (mockedRefreshSessions.revokeAllUserSessions as jest.Mock).mockResolvedValue(3);

    await expect(
      service.revokeAdminSessions(
        { userId: "super-1", role: "SUPER_ADMIN" },
        { targetUserId: "admin-2" },
      ),
    ).resolves.toEqual({ revoked: 3, requireLogout: true });
    expect(mockedRefreshSessions.revokeAllUserSessions).toHaveBeenCalledWith("admin-2", {
      exceptSessionId: undefined,
    });
    expect(mockedAuditLogs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "super-1",
        action: "SUPER_ADMIN_ADMIN_SESSIONS_REVOKED",
        entityId: "admin-2",
      }),
    );
  });

  it("rejects a regular Admin from revoking another Admin's sessions", async () => {
    await expect(
      service.revokeAdminSessions(
        { userId: "admin-1", role: "ADMIN" },
        { targetUserId: "admin-2" },
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN", statusCode: 403 });
    expect(mockedRefreshSessions.revokeAllUserSessions).not.toHaveBeenCalled();
  });

  it("prevents Super Admin from revoking another Super Admin's sessions", async () => {
    (mockedPrisma.user.findUnique as jest.Mock).mockResolvedValue({ role: "SUPER_ADMIN" });
    await expect(
      service.revokeAdminSessions(
        { userId: "super-1", role: "SUPER_ADMIN" },
        { targetUserId: "super-2" },
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN_TARGET", statusCode: 403 });
    expect(mockedRefreshSessions.revokeAllUserSessions).not.toHaveBeenCalled();
  });

  it("queues the selected external provider without claiming it has completed", async () => {
    const config = {
      source: "AGMARKNET" as const,
      baseUrl: "https://api.data.gov.in/resource/market-prices",
      enabled: true,
      refreshIntervalMin: 360,
    };
    (settingRepository.getValueOrDefault as jest.Mock).mockResolvedValue(config);

    await expect(service.syncMarketPricesNow(admin)).resolves.toMatchObject({
      performed: true,
      message: "Market price synchronization queued (AGMARKNET)",
      job: { id: "market-sync-job-1", status: "QUEUED" },
    });
    expect(marketSync.enqueue).toHaveBeenCalledWith(admin.userId, config);
    expect(mockedAuditLogs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "MARKET_PRICE_SYNC_TRIGGERED",
        entity: "MARKET_PRICE_SYNC_JOB",
        entityId: "market-sync-job-1",
      }),
    );
  });

  it("does not rewrite verified manual market records during manual-mode sync", async () => {
    const result = await service.syncMarketPricesNow(admin);
    expect(result).toMatchObject({ performed: false });
    expect(marketSync.enqueue).not.toHaveBeenCalled();
    expect(settingRepository.set).not.toHaveBeenCalled();
  });
});
