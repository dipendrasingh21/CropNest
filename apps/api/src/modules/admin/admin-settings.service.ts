import type {
  ChangePasswordRequest,
  CommissionDto,
  CommissionUpdateRequest,
  CommissionKey,
  MarketPriceConfigDto,
  MarketPriceCoverageDto,
  NotificationPreferenceDto,
  NotificationPreferenceUpdateDto,
  PlatformConfigPreviewDto,
  PlatformSettingDto,
  ResetSettingsDto,
  RevokeSessionsRequest,
  StorageHubConfigDto,
  SystemHealthDto,
  UpdateAdminProfileRequest,
  SystemHealthSubsystemDto,
  PublicUserDto,
} from "@scs/shared-types";
import { AppError } from "../../common/errors/app-error";
import { prisma } from "../../lib/prisma";
import { verifyPassword, hashPassword } from "../../common/utils/password";
import { platformSettingRepository } from "../platform-settings/platform-setting.repository";
import { commissionRepository } from "../commissions/commission.repository";
import { notificationPreferenceRepository } from "../notification-preferences/notification-preference.repository";
import { auditLogRepository } from "../audit-logs/audit-log.repository";
import { refreshSessionRepository } from "../auth/refresh-session.repository";
import { clearAppCache, pingRedis } from "../../config/redis";
import { marketPriceConfigUpdateSchema, storageHubConfigUpdateSchema } from "@scs/validation";
import { marketPriceSyncJobsService } from "../market-prices/market-price-sync-jobs.service";

const KEY_MARKET_PRICE_CONFIG = "platform:market-price:config";
const KEY_STORAGE_HUB_CONFIG = "platform:storage-hub:config";

const DEFAULT_MARKET_PRICE_CONFIG: MarketPriceConfigDto = {
  source: "LOCAL_DATASTORE",
  enabled: true,
  refreshIntervalMin: 60,
  lastSyncStatus: "NEVER",
  lastSyncAt: null,
};

const DEFAULT_STORAGE_HUB_CONFIG: StorageHubConfigDto = {
  defaultDiscoveryMode: "DISTRICT",
  defaultHubSelectionRule: "CLOSEST",
  requireVerifiedFacilities: false,
  defaultOperationalStatus: "ACTIVE",
};

const COMMISSION_DEFAULTS: Record<CommissionKey, CommissionUpdateRequest> = {
  BUYER_PLATFORM_FEE: {
    name: "BUYER_PLATFORM_FEE",
    type: "PERCENTAGE",
    percentage: 2,
    fixedAmount: null,
    isActive: true,
  },
  FARMER_COMMISSION: {
    name: "FARMER_COMMISSION",
    type: "PERCENTAGE",
    percentage: 1,
    fixedAmount: null,
    isActive: true,
  },
  MARKETPLACE_COMMISSION: {
    name: "MARKETPLACE_COMMISSION",
    type: "PERCENTAGE",
    percentage: 2.5,
    fixedAmount: null,
    isActive: true,
  },
  TRANSPORT_PLATFORM_FEE: {
    name: "TRANSPORT_PLATFORM_FEE",
    type: "PERCENTAGE",
    percentage: 1.5,
    fixedAmount: null,
    isActive: true,
  },
  STORAGE_SERVICE_FEE: {
    name: "STORAGE_SERVICE_FEE",
    type: "PERCENTAGE",
    percentage: 1,
    fixedAmount: null,
    isActive: true,
  },
  DEFAULT_TRANSACTION_FEE: {
    name: "DEFAULT_TRANSACTION_FEE",
    type: "FIXED",
    percentage: null,
    fixedAmount: 0,
    isActive: false,
  },
};

type RequestMeta = { ip?: string; userAgent?: string };

function ensureAdminOrThrow(actor: { userId: string; role: string }) {
  if (
    ![
      "ADMIN",
      "SUPER_ADMIN",
      "OPERATIONS_MANAGER",
      "LOGISTICS_LEAD",
      "FINANCE_ANALYST",
      "VERIFICATION_OFFICER",
      "COLD_CHAIN_MONITOR",
      "SUPPORT_ADMIN",
    ].includes(actor.role)
  ) {
    throw new AppError("Administrator access required", {
      code: "FORBIDDEN",
      statusCode: 403,
    });
  }
}

export class AdminSettingsService {
  async getAdminProfile(actor: { userId: string; role: string }): Promise<PublicUserDto> {
    ensureAdminOrThrow(actor);
    const user = await prisma.user.findUnique({
      where: { id: actor.userId },
      select: {
        id: true,
        phone: true,
        email: true,
        username: true,
        loginId: true,
        name: true,
        role: true,
        status: true,
        verificationStatus: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
        lastLoginAt: true,
      },
    });
    if (!user) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    return user as PublicUserDto;
  }

  async updateAdminProfile(
    actor: { userId: string; role: string },
    input: UpdateAdminProfileRequest,
    meta: RequestMeta = {},
  ): Promise<PublicUserDto> {
    ensureAdminOrThrow(actor);
    const before = await prisma.user.findUnique({
      where: { id: actor.userId },
      select: { name: true, email: true, phone: true },
    });
    if (!before) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    const data: { name?: string; email?: string | null; phone?: string | null } = {};
    if (input.name !== undefined && input.name.trim() !== before.name) {
      data.name = input.name.trim();
    }
    if (input.email !== undefined) {
      const email = input.email ? input.email.trim().toLowerCase() || null : null;
      if (email !== before.email) {
        if (email) {
          const conflict = await prisma.user.findFirst({
            where: { email, NOT: { id: actor.userId } },
            select: { id: true },
          });
          if (conflict) {
            throw new AppError("Email is already in use", {
              code: "USER_EMAIL_CONFLICT",
              statusCode: 409,
            });
          }
        }
        data.email = email;
      }
    }
    if (input.phone !== undefined) {
      const phone = input.phone ? input.phone.trim() || null : null;
      if (phone !== before.phone) {
        if (phone) {
          const conflict = await prisma.user.findFirst({
            where: { phone, NOT: { id: actor.userId } },
            select: { id: true },
          });
          if (conflict) {
            throw new AppError("Phone is already in use", {
              code: "USER_PHONE_CONFLICT",
              statusCode: 409,
            });
          }
        }
        data.phone = phone;
      }
    }
    if (Object.keys(data).length === 0) {
      return this.getAdminProfile(actor);
    }
    const updated = await prisma.user.update({
      where: { id: actor.userId },
      data,
      select: {
        id: true,
        phone: true,
        email: true,
        username: true,
        loginId: true,
        name: true,
        role: true,
        status: true,
        verificationStatus: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
        lastLoginAt: true,
      },
    });
    await auditLogRepository.create({
      userId: actor.userId,
      action: "ADMIN_PROFILE_UPDATED",
      entity: "USER",
      entityId: actor.userId,
      oldData: before,
      newData: data,
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return updated as PublicUserDto;
  }

  async changeAdminPassword(
    actor: { userId: string; role: string },
    input: ChangePasswordRequest,
    meta: RequestMeta = {},
  ): Promise<{ updated: boolean }> {
    ensureAdminOrThrow(actor);
    const row = await prisma.user.findUnique({
      where: { id: actor.userId },
      select: { id: true, passwordHash: true },
    });
    if (!row) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    const ok = await verifyPassword(input.currentPassword, row.passwordHash);
    if (!ok) {
      throw new AppError("Current password is incorrect", {
        code: "CURRENT_PASSWORD_INVALID",
        statusCode: 400,
      });
    }
    const newHash = await hashPassword(input.newPassword);
    await prisma.user.update({
      where: { id: actor.userId },
      data: { passwordHash: newHash },
    });
    await auditLogRepository.create({
      userId: actor.userId,
      action: "ADMIN_PASSWORD_CHANGED",
      entity: "USER",
      entityId: actor.userId,
      oldData: null,
      newData: { policy: "min-8, bcrypt-12" },
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return { updated: true };
  }

  async revokeAdminSessions(
    actor: { userId: string; role: string },
    input: RevokeSessionsRequest,
    meta: RequestMeta = {},
  ): Promise<{ revoked: number; requireLogout: boolean }> {
    ensureAdminOrThrow(actor);
    const targetUserId = input.targetUserId ?? actor.userId;
    if (input.targetUserId && input.targetUserId !== actor.userId) {
      if (actor.role !== "SUPER_ADMIN") {
        throw new AppError("Only a Super Admin can revoke another administrator's sessions", {
          code: "FORBIDDEN",
          statusCode: 403,
        });
      }
      const target = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { role: true },
      });
      if (!target)
        throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
      if (target.role !== "ADMIN") {
        throw new AppError("Super Admin session revocation is not permitted", {
          code: "FORBIDDEN_TARGET",
          statusCode: 403,
        });
      }
    }
    let exceptSessionId: string | undefined;
    if (!input.logoutCurrent) {
      exceptSessionId = undefined;
    }
    const revoked = await refreshSessionRepository.revokeAllUserSessions(targetUserId, {
      exceptSessionId,
    });
    await auditLogRepository.create({
      userId: actor.userId,
      action:
        targetUserId === actor.userId
          ? "SESSIONS_REVOKED_ALL"
          : "SUPER_ADMIN_ADMIN_SESSIONS_REVOKED",
      entity: "REFRESH_SESSION",
      entityId: targetUserId,
      oldData: null,
      newData: { count: revoked, logoutCurrent: Boolean(input.logoutCurrent), targetUserId },
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return { revoked, requireLogout: true };
  }

  async getMarketPriceConfig(actor: {
    userId: string;
    role: string;
  }): Promise<MarketPriceConfigDto> {
    ensureAdminOrThrow(actor);
    return platformSettingRepository.getValueOrDefault<MarketPriceConfigDto>(
      KEY_MARKET_PRICE_CONFIG,
      DEFAULT_MARKET_PRICE_CONFIG,
    );
  }

  async getMarketPriceCoverage(actor: {
    userId: string;
    role: string;
  }): Promise<MarketPriceCoverageDto> {
    ensureAdminOrThrow(actor);
    const where = { isGovernmentData: true };
    const [
      stateBreakdown,
      districts,
      mandis,
      crops,
      observations,
      latestObservation,
      lastSuccessfulSync,
      unmatched,
    ] = await Promise.all([
      prisma.marketPrice.groupBy({
        by: ["state"],
        where: { ...where, state: { not: null } },
        _count: { _all: true },
        orderBy: { state: "asc" },
      }),
      prisma.marketPrice.groupBy({
        by: ["district"],
        where: { ...where, district: { not: null } },
      }),
      prisma.marketPrice.groupBy({ by: ["marketName"], where }),
      prisma.marketPrice.groupBy({ by: ["cropId"], where }),
      prisma.marketPrice.count({ where }),
      prisma.marketPrice.aggregate({ where, _max: { priceDate: true } }),
      prisma.marketPriceSyncJob.findFirst({
        where: { status: "SUCCEEDED", completedAt: { not: null } },
        orderBy: { completedAt: "desc" },
        select: { completedAt: true },
      }),
      prisma.marketPriceSyncJob.aggregate({ _sum: { recordsUnmatched: true } }),
    ]);

    return {
      states: stateBreakdown.length,
      stateBreakdown: stateBreakdown.flatMap((entry) =>
        entry.state ? [{ state: entry.state, observations: entry._count._all }] : [],
      ),
      districts: districts.length,
      mandis: mandis.length,
      crops: crops.length,
      observations,
      latestObservationDate: latestObservation._max.priceDate,
      lastSuccessfulSyncAt: lastSuccessfulSync?.completedAt ?? null,
      unmatchedRecords: unmatched._sum.recordsUnmatched ?? 0,
    };
  }

  async updateMarketPriceConfig(
    actor: { userId: string; role: string },
    input: Partial<MarketPriceConfigDto>,
    meta: RequestMeta = {},
  ): Promise<MarketPriceConfigDto> {
    ensureAdminOrThrow(actor);
    const current = await this.getMarketPriceConfig(actor);
    const next: MarketPriceConfigDto = {
      ...current,
      ...input,
      baseUrl: input.baseUrl !== undefined ? (input.baseUrl ?? null) : current.baseUrl,
      customProviderUrl:
        input.customProviderUrl !== undefined
          ? (input.customProviderUrl ?? null)
          : current.customProviderUrl,
    };
    await platformSettingRepository.set(KEY_MARKET_PRICE_CONFIG, next, {
      category: "MARKET_PRICE",
      dataType: "json",
      isPublic: false,
    });
    await auditLogRepository.create({
      userId: actor.userId,
      action: "MARKET_PRICE_CONFIG_UPDATED",
      entity: "PLATFORM_SETTING",
      entityId: KEY_MARKET_PRICE_CONFIG,
      oldData: current,
      newData: next,
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return next;
  }

  async syncMarketPricesNow(
    actor: { userId: string; role: string },
    meta: RequestMeta = {},
  ): Promise<{
    performed: boolean;
    message: string;
    job?: Awaited<ReturnType<typeof marketPriceSyncJobsService.enqueue>>;
  }> {
    ensureAdminOrThrow(actor);
    const config = await this.getMarketPriceConfig(actor);
    if (!config.enabled) {
      return { performed: false, message: "Market price sync is disabled in configuration" };
    }
    if (config.source === "LOCAL_DATASTORE") {
      return {
        performed: false,
        message: "Manual Entry is selected; existing market prices were not modified.",
      };
    }
    const job = await marketPriceSyncJobsService.enqueue(actor.userId, config);
    await auditLogRepository.create({
      userId: actor.userId,
      action: "MARKET_PRICE_SYNC_TRIGGERED",
      entity: "MARKET_PRICE_SYNC_JOB",
      entityId: job.id,
      oldData: { source: config.source },
      newData: { status: job.status },
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return {
      performed: true,
      message: `Market price synchronization queued (${config.source})`,
      job,
    };
  }

  async getStorageHubConfig(actor: { userId: string; role: string }): Promise<StorageHubConfigDto> {
    ensureAdminOrThrow(actor);
    return platformSettingRepository.getValueOrDefault<StorageHubConfigDto>(
      KEY_STORAGE_HUB_CONFIG,
      DEFAULT_STORAGE_HUB_CONFIG,
    );
  }

  async updateStorageHubConfig(
    actor: { userId: string; role: string },
    input: Partial<StorageHubConfigDto>,
    meta: RequestMeta = {},
  ): Promise<StorageHubConfigDto> {
    ensureAdminOrThrow(actor);
    const current = await this.getStorageHubConfig(actor);
    const next: StorageHubConfigDto = { ...current, ...input };
    await platformSettingRepository.set(KEY_STORAGE_HUB_CONFIG, next, {
      category: "STORAGE_HUB",
      dataType: "json",
      isPublic: false,
    });
    await auditLogRepository.create({
      userId: actor.userId,
      action: "STORAGE_HUB_CONFIG_UPDATED",
      entity: "PLATFORM_SETTING",
      entityId: KEY_STORAGE_HUB_CONFIG,
      oldData: current,
      newData: next,
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return next;
  }

  async updateSetting(
    actor: { userId: string; role: string },
    key: string,
    value: unknown,
    meta: RequestMeta = {},
  ): Promise<MarketPriceConfigDto | StorageHubConfigDto> {
    ensureAdminOrThrow(actor);
    if (key === KEY_MARKET_PRICE_CONFIG) {
      const parsed = marketPriceConfigUpdateSchema.safeParse(value);
      if (!parsed.success) {
        throw new AppError("Invalid market price settings", {
          code: "VALIDATION_ERROR",
          statusCode: 422,
          details: parsed.error.issues,
        });
      }
      return this.updateMarketPriceConfig(actor, parsed.data, meta);
    }
    if (key === KEY_STORAGE_HUB_CONFIG) {
      const parsed = storageHubConfigUpdateSchema.safeParse(value);
      if (!parsed.success) {
        throw new AppError("Invalid storage hub settings", {
          code: "VALIDATION_ERROR",
          statusCode: 422,
          details: parsed.error.issues,
        });
      }
      return this.updateStorageHubConfig(actor, parsed.data, meta);
    }
    throw new AppError("This platform setting cannot be updated through this endpoint", {
      code: "SETTING_NOT_ALLOWED",
      statusCode: 400,
    });
  }

  async listCommissions(actor: { userId: string; role: string }): Promise<CommissionDto[]> {
    ensureAdminOrThrow(actor);
    const stored = await commissionRepository.listAll();
    const byName = new Map(stored.map((c) => [c.name, c]));
    const merged: CommissionDto[] = [];
    for (const key of Object.keys(COMMISSION_DEFAULTS) as CommissionKey[]) {
      merged.push(byName.get(key) ?? (COMMISSION_DEFAULTS[key] as CommissionDto));
    }
    for (const extra of stored) {
      if (!Object.keys(COMMISSION_DEFAULTS).includes(String(extra.name))) merged.push(extra);
    }
    return merged;
  }

  async updateCommissions(
    actor: { userId: string; role: string },
    inputs: CommissionUpdateRequest[],
    meta: RequestMeta = {},
  ): Promise<CommissionDto[]> {
    ensureAdminOrThrow(actor);
    const before = await this.listCommissions(actor);
    const beforeMap = new Map(before.map((c) => [c.name, c]));
    const updated = await commissionRepository.bulkUpsert(inputs);
    await auditLogRepository.create({
      userId: actor.userId,
      action: "COMMISSION_CONFIG_UPDATED",
      entity: "COMMISSION",
      oldData: Object.fromEntries(beforeMap.entries()),
      newData: Object.fromEntries(updated.map((c) => [c.name, c])),
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return updated;
  }

  async getNotificationPreferences(actor: {
    userId: string;
    role: string;
  }): Promise<NotificationPreferenceDto[]> {
    ensureAdminOrThrow(actor);
    return notificationPreferenceRepository.getForUser(actor.userId);
  }

  async upsertNotificationPreferences(
    actor: { userId: string; role: string },
    inputs: NotificationPreferenceUpdateDto[],
    meta: RequestMeta = {},
  ): Promise<NotificationPreferenceDto[]> {
    ensureAdminOrThrow(actor);
    const before = await notificationPreferenceRepository.getForUser(actor.userId);
    const results = await notificationPreferenceRepository.bulkUpsert(actor.userId, inputs);
    await auditLogRepository.create({
      userId: actor.userId,
      action: "NOTIFICATION_PREFERENCES_UPDATED",
      entity: "NOTIFICATION_PREFERENCE",
      entityId: actor.userId,
      oldData: before,
      newData: results,
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return results;
  }

  async getSystemHealth(actor: { userId: string; role: string }): Promise<SystemHealthDto> {
    ensureAdminOrThrow(actor);
    const checkedAt = new Date();
    const subsystems: SystemHealthSubsystemDto[] = [];

    subsystems.push({ name: "API", status: "OPERATIONAL", message: "serving", checkedAt });

    try {
      await prisma.$queryRawUnsafe<[{ ok: 1 }]>("SELECT 1::int AS ok LIMIT 1");
      subsystems.push({ name: "DATABASE", status: "OPERATIONAL", message: "connected", checkedAt });
    } catch {
      subsystems.push({
        name: "DATABASE",
        status: "UNAVAILABLE",
        message: "health query failed",
        checkedAt,
      });
    }

    try {
      const r = await pingRedis();
      if (r.ok) {
        subsystems.push({
          name: "REDIS",
          status: "OPERATIONAL",
          message: `ping ${r.latencyMs}ms`,
          checkedAt,
        });
      } else {
        subsystems.push({
          name: "REDIS",
          status: "NOT_CONFIGURED",
          message: "REDIS_URL environment variable not configured",
          checkedAt,
        });
      }
    } catch {
      subsystems.push({
        name: "REDIS",
        status: "NOT_CONFIGURED",
        message: "redis disabled",
        checkedAt,
      });
    }

    try {
      const nc = await prisma.notification.count();
      subsystems.push({
        name: "NOTIFICATION",
        status: "OPERATIONAL",
        message: `table OK, records=${nc}`,
        checkedAt,
      });
    } catch {
      subsystems.push({
        name: "NOTIFICATION",
        status: "DEGRADED",
        message: "notification table not reachable",
        checkedAt,
      });
    }

    try {
      const analyticsHealth = await prisma
        .$queryRawUnsafe<[{ ok: number }]>("SELECT 1::int AS ok LIMIT 1")
        .then(() => "OK")
        .catch(() => "FAIL");
      subsystems.push({
        name: "ANALYTICS",
        status: analyticsHealth === "OK" ? "OPERATIONAL" : "DEGRADED",
        message:
          analyticsHealth === "OK" ? "analytics query layer reachable" : "analytics unavailable",
        checkedAt,
      });
    } catch {
      subsystems.push({ name: "ANALYTICS", status: "DEGRADED", checkedAt });
    }

    try {
      const mp = await prisma.marketPrice.findFirst({ select: { id: true } });
      subsystems.push({
        name: "MARKET_PRICE",
        status: "OPERATIONAL",
        message: mp ? `row available (source LOCAL_DATASTORE)` : "empty datastore, available",
        checkedAt,
      });
    } catch {
      subsystems.push({ name: "MARKET_PRICE", status: "DEGRADED", checkedAt });
    }

    try {
      const iot = await prisma.sensorDevice.findFirst({ select: { id: true } });
      subsystems.push({
        name: "IOT",
        status: iot ? "OPERATIONAL" : "NOT_CONFIGURED",
        message: iot ? "devices registered" : "no devices configured",
        checkedAt,
      });
    } catch {
      subsystems.push({
        name: "IOT",
        status: "NOT_CONFIGURED",
        message: "iot schema unavailable",
        checkedAt,
      });
    }

    const worst = subsystems.reduce<SystemHealthDto["overall"]>((acc, s) => {
      if (acc === "UNAVAILABLE") return acc;
      if (s.status === "UNAVAILABLE") return "UNAVAILABLE";
      if (acc === "DEGRADED") return acc;
      if (s.status === "DEGRADED") return "DEGRADED";
      return acc;
    }, "OPERATIONAL");

    return { overall: worst, subsystems, checkedAt };
  }

  async clearCache(
    actor: { userId: string; role: string },
    meta: RequestMeta = {},
  ): Promise<{ performed: boolean; reason?: string; keysCleared?: number }> {
    ensureAdminOrThrow(actor);
    const result = await clearAppCache();
    await auditLogRepository.create({
      userId: actor.userId,
      action: "CACHE_CLEAR_TRIGGERED",
      entity: "CACHE",
      oldData: null,
      newData: result,
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return result;
  }

  async resetSettingsPreview(actor: {
    userId: string;
    role: string;
  }): Promise<PlatformConfigPreviewDto> {
    ensureAdminOrThrow(actor);
    const before = await platformSettingRepository.listAll();
    const beforeMap = new Map(before.map((s) => [s.key, s.value]));
    const defaultsMap: Record<
      string,
      {
        value: unknown;
        category: string;
        dataType?: PlatformSettingDto["dataType"];
        isPublic?: boolean;
      }
    > = {
      [KEY_MARKET_PRICE_CONFIG]: {
        value: DEFAULT_MARKET_PRICE_CONFIG,
        category: "MARKET_PRICE",
        dataType: "json",
        isPublic: false,
      },
      [KEY_STORAGE_HUB_CONFIG]: {
        value: DEFAULT_STORAGE_HUB_CONFIG,
        category: "STORAGE_HUB",
        dataType: "json",
        isPublic: false,
      },
    };
    const changed: PlatformConfigPreviewDto["changed"] = [];
    const unchanged: string[] = [];
    for (const [key, def] of Object.entries(defaultsMap)) {
      const beforeVal = beforeMap.get(key);
      if (JSON.stringify(beforeVal) !== JSON.stringify(def.value)) {
        changed.push({ key, before: beforeVal ?? null, after: def.value });
      } else {
        unchanged.push(key);
      }
    }
    const currentCommissionNames = new Set(
      (await commissionRepository.listAll()).map((c) => c.name),
    );
    for (const key of Object.keys(COMMISSION_DEFAULTS) as CommissionKey[]) {
      if (!currentCommissionNames.has(key)) {
        changed.push({ key, before: null, after: COMMISSION_DEFAULTS[key] });
      }
    }
    return { changed, unchanged };
  }

  async resetSettingsConfirm(
    actor: { userId: string; role: string },
    _input: ResetSettingsDto,
    meta: RequestMeta = {},
  ): Promise<{ reset: boolean; changed: number; deleted: number; commissionsReset: number }> {
    ensureAdminOrThrow(actor);
    if (_input.confirmed !== true) {
      throw new AppError("Explicit confirmation required", {
        code: "CONFIRMATION_REQUIRED",
        statusCode: 400,
      });
    }
    const defaultsMap: Record<
      string,
      {
        value: unknown;
        category: string;
        dataType?: PlatformSettingDto["dataType"];
        isPublic?: boolean;
      }
    > = {
      [KEY_MARKET_PRICE_CONFIG]: {
        value: DEFAULT_MARKET_PRICE_CONFIG,
        category: "MARKET_PRICE",
        dataType: "json",
        isPublic: false,
      },
      [KEY_STORAGE_HUB_CONFIG]: {
        value: DEFAULT_STORAGE_HUB_CONFIG,
        category: "STORAGE_HUB",
        dataType: "json",
        isPublic: false,
      },
    };
    const { changed, deleted } = await platformSettingRepository.resetToDefaults(defaultsMap);
    const defaults = Object.values(COMMISSION_DEFAULTS);
    const upserted = await commissionRepository.bulkUpsert(defaults);
    await auditLogRepository.create({
      userId: actor.userId,
      action: "PLATFORM_SETTINGS_RESET",
      entity: "PLATFORM_SETTING",
      oldData: null,
      newData: { changed, deleted, commissionsReset: upserted.length },
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return { reset: true, changed, deleted, commissionsReset: upserted.length };
  }
}

export const adminSettingsService = new AdminSettingsService();
