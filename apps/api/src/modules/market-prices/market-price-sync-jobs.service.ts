import { randomUUID } from "node:crypto";
import os from "node:os";
import { Prisma, type MarketPriceSyncJob } from "@prisma/client";
import type {
  MarketPriceConfigDto,
  MarketPriceSyncJobDto,
  MarketPriceSyncRejectedRecordDto,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { platformSettingRepository } from "../platform-settings/platform-setting.repository";
import { marketPriceSyncService, getMarketPriceSyncLimits } from "./market-price-sync.service";

const MARKET_PRICE_CONFIG_KEY = "platform:market-price:config";
const DEFAULT_MARKET_PRICE_CONFIG: MarketPriceConfigDto = {
  source: "LOCAL_DATASTORE",
  enabled: true,
  refreshIntervalMin: 60,
  lastSyncStatus: "NEVER",
  lastSyncAt: null,
};
const LEASE_DURATION_MS = 60_000;
const MAX_HISTORY_PAGE_SIZE = 100;
const MAX_REJECTED_PAGE_SIZE = 200;

const workerId = `${os.hostname()}:${process.pid}:${randomUUID()}`;
let workerRunInProgress = false;

function stringArray(value: Prisma.JsonValue): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function toJobDto(job: MarketPriceSyncJob): MarketPriceSyncJobDto {
  return {
    id: job.id,
    source: job.source as MarketPriceSyncJobDto["source"],
    status: job.status,
    createdAt: job.createdAt,
    startedAt: job.startedAt,
    completedAt: job.completedAt,
    lastHeartbeatAt: job.lastHeartbeatAt,
    pageSize: job.pageSize,
    maxPages: job.maxPages,
    nextOffset: job.nextOffset,
    pagesFetched: job.pagesFetched,
    recordsReceived: job.recordsReceived,
    recordsValidated: job.recordsValidated,
    recordsPersisted: job.recordsPersisted,
    recordsInserted: job.recordsInserted,
    recordsUpdated: job.recordsUpdated,
    recordsRejected: job.recordsRejected,
    recordsUnmatched: job.recordsUnmatched,
    newCropsCreated: job.newCropsCreated,
    newVarietiesCreated: job.newVarietiesCreated,
    newMandisAdded: job.newMandisAdded,
    totalRecords: job.totalRecords,
    stateCoverage: stringArray(job.stateCoverage),
    districtCoverage: stringArray(job.districtCoverage),
    retryCount: job.retryCount,
    errorCode: job.errorCode,
    errorMessage: job.errorMessage,
    rejectedRecordCount: job.recordsRejected + job.recordsUnmatched,
  };
}

function isPrismaUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function serializeError(error: unknown): { code: string; message: string } {
  if (error instanceof AppError) {
    const message = error.message.replace(/https?:\/\/\S+/gi, "[provider URL]");
    return { code: error.code || "MARKET_PRICE_SYNC_FAILED", message: message.slice(0, 500) };
  }
  return {
    code: "MARKET_PRICE_SYNC_FAILED",
    message: "Synchronization failed unexpectedly. Check sanitized server logs.",
  };
}

function getSnapshotConfig(value: Prisma.JsonValue): MarketPriceConfigDto {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new AppError("Stored market price sync configuration is invalid", {
      code: "INVALID_MARKET_PRICE_SYNC_CONFIGURATION",
      statusCode: 500,
    });
  }
  const config = value as Record<string, unknown>;
  if (
    (config.source !== "AGMARKNET" && config.source !== "ENAM") ||
    typeof config.enabled !== "boolean" ||
    typeof config.refreshIntervalMin !== "number" ||
    !Number.isInteger(config.refreshIntervalMin)
  ) {
    throw new AppError("Stored market price sync configuration is invalid", {
      code: "INVALID_MARKET_PRICE_SYNC_CONFIGURATION",
      statusCode: 500,
    });
  }
  return {
    source: config.source,
    enabled: config.enabled,
    refreshIntervalMin: config.refreshIntervalMin,
    baseUrl: typeof config.baseUrl === "string" ? config.baseUrl : null,
    customProviderUrl:
      typeof config.customProviderUrl === "string" ? config.customProviderUrl : null,
  };
}

async function updateSyncStatus(status: "SUCCESS" | "FAILED", timestamp: Date): Promise<void> {
  const config = await platformSettingRepository.getValueOrDefault<MarketPriceConfigDto>(
    MARKET_PRICE_CONFIG_KEY,
    DEFAULT_MARKET_PRICE_CONFIG,
  );
  await platformSettingRepository.set(
    MARKET_PRICE_CONFIG_KEY,
    {
      ...config,
      lastSyncAt: timestamp,
      lastSyncStatus: status,
    },
    { category: "MARKET_PRICE", dataType: "json", isPublic: false },
  );
}

async function claimNextJob(): Promise<MarketPriceSyncJob | null> {
  const now = new Date();
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const candidate = await prisma.marketPriceSyncJob.findFirst({
      where: {
        OR: [
          { status: "QUEUED", availableAt: { lte: now } },
          {
            status: "RUNNING",
            OR: [{ leaseExpiresAt: null }, { leaseExpiresAt: { lte: now } }],
          },
        ],
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    if (!candidate) return null;

    if (candidate.status === "RUNNING" && candidate.retryCount >= candidate.maxRetries) {
      await prisma.marketPriceSyncJob.updateMany({
        where: {
          id: candidate.id,
          status: "RUNNING",
          leaseExpiresAt: candidate.leaseExpiresAt,
        },
        data: {
          status: "FAILED",
          completedAt: now,
          workerId: null,
          leaseExpiresAt: null,
          errorCode: "MARKET_PRICE_SYNC_WORKER_LOST",
          errorMessage: "Worker lease expired after the retry limit.",
        },
      });
      continue;
    }

    const lease = new Date(now.getTime() + LEASE_DURATION_MS);
    const claimed = await prisma.marketPriceSyncJob.updateMany({
      where: {
        id: candidate.id,
        status: candidate.status,
        leaseExpiresAt: candidate.leaseExpiresAt,
      },
      data: {
        status: "RUNNING",
        workerId,
        leaseExpiresAt: lease,
        startedAt: candidate.startedAt ?? now,
        lastHeartbeatAt: now,
        ...(candidate.status === "RUNNING" ? { retryCount: { increment: 1 } } : {}),
      },
    });
    if (claimed.count !== 1) continue;
    return prisma.marketPriceSyncJob.findUnique({ where: { id: candidate.id } });
  }
  return null;
}

async function markFailure(job: MarketPriceSyncJob, error: unknown): Promise<void> {
  const now = new Date();
  const serialized = serializeError(error);
  const exhausted = job.retryCount >= job.maxRetries;
  const nextRetryCount = job.retryCount + 1;
  const backoffMs = Math.min(60_000, 5_000 * 2 ** Math.min(nextRetryCount - 1, 4));
  const updated = await prisma.marketPriceSyncJob.updateMany({
    where: { id: job.id, status: "RUNNING", workerId, cancelRequestedAt: null },
    data: {
      status: exhausted ? "FAILED" : "QUEUED",
      retryCount: nextRetryCount,
      availableAt: exhausted ? now : new Date(now.getTime() + backoffMs),
      completedAt: exhausted ? now : null,
      workerId: null,
      leaseExpiresAt: null,
      errorCode: serialized.code,
      errorMessage: serialized.message,
    },
  });
  if (updated.count === 0) {
    await prisma.marketPriceSyncJob.updateMany({
      where: { id: job.id, status: "RUNNING", workerId },
      data: {
        status: "CANCELLED",
        completedAt: now,
        workerId: null,
        leaseExpiresAt: null,
      },
    });
    return;
  }
  if (exhausted) await updateSyncStatus("FAILED", now);
}

async function processJob(job: MarketPriceSyncJob): Promise<void> {
  if (job.cancelRequestedAt) {
    await prisma.marketPriceSyncJob.updateMany({
      where: { id: job.id, status: "RUNNING", workerId },
      data: {
        status: "CANCELLED",
        completedAt: new Date(),
        workerId: null,
        leaseExpiresAt: null,
      },
    });
    return;
  }

  const heartbeat = setInterval(() => {
    void prisma.marketPriceSyncJob
      .updateMany({
        where: { id: job.id, status: "RUNNING", workerId },
        data: {
          lastHeartbeatAt: new Date(),
          leaseExpiresAt: new Date(Date.now() + LEASE_DURATION_MS),
        },
      })
      .catch((error: unknown) => {
        console.error("[MarketPriceSyncWorker] Lease heartbeat failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
      });
  }, 15_000);
  heartbeat.unref();

  try {
    const config = getSnapshotConfig(job.configSnapshot);
    if (!config.enabled) {
      throw new AppError("Market price sync was disabled before the job started", {
        code: "MARKET_PRICE_SYNC_DISABLED",
        statusCode: 409,
      });
    }
    const previousPageSignatures = Array.isArray(job.pageSignatures)
      ? job.pageSignatures.filter((signature): signature is string => typeof signature === "string")
      : [];
    const previousStateCoverage = Array.isArray(job.stateCoverage)
      ? job.stateCoverage.filter((state): state is string => typeof state === "string")
      : [];
    const previousDistrictCoverage = Array.isArray(job.districtCoverage)
      ? job.districtCoverage.filter((district): district is string => typeof district === "string")
      : [];
    const page = await marketPriceSyncService.syncPage(config, {
      offset: job.nextOffset,
      pageSize: job.pageSize,
      maxPages: job.maxPages,
      jobId: job.id,
      workerId,
      previousPageSignatures,
      previousStateCoverage,
      previousDistrictCoverage,
      previousNewCropsCreated: job.newCropsCreated,
    });
    const latestJob = await prisma.marketPriceSyncJob.findUnique({
      where: { id: job.id },
    });
    if (!latestJob) {
      throw new AppError("Market price sync job disappeared after checkpointing", {
        code: "MARKET_PRICE_SYNC_JOB_NOT_FOUND",
        statusCode: 500,
      });
    }

    if (latestJob.cancelRequestedAt) {
      await prisma.marketPriceSyncJob.updateMany({
        where: { id: job.id, status: "RUNNING", workerId },
        data: {
          status: "CANCELLED",
          completedAt: new Date(),
          workerId: null,
          leaseExpiresAt: null,
        },
      });
      return;
    }

    const maxPagesReached = page.hasMore && latestJob.pagesFetched >= latestJob.maxPages;
    const finalStatus = maxPagesReached ? "FAILED" : page.hasMore ? null : "SUCCEEDED";
    if (finalStatus) {
      const completedAt = new Date();
      const update = await prisma.marketPriceSyncJob.updateMany({
        where: { id: job.id, status: "RUNNING", workerId },
        data: {
          status: finalStatus,
          completedAt,
          workerId: null,
          leaseExpiresAt: null,
          ...(maxPagesReached
            ? {
                errorCode: "MARKET_PRICE_SYNC_PAGE_LIMIT",
                errorMessage:
                  "Configured maximum pages reached while the provider reported additional records.",
              }
            : { errorCode: null, errorMessage: null }),
        },
      });
      if (update.count === 1) {
        await updateSyncStatus(maxPagesReached ? "FAILED" : "SUCCESS", completedAt);
      }
    } else {
      await prisma.marketPriceSyncJob.updateMany({
        where: { id: job.id, status: "RUNNING", workerId },
        data: {
          status: "QUEUED",
          availableAt: new Date(),
          workerId: null,
          leaseExpiresAt: null,
        },
      });
    }
  } catch (error) {
    await markFailure(job, error);
  } finally {
    clearInterval(heartbeat);
  }
}

export const marketPriceSyncJobsService = {
  async enqueue(
    actorId: string | null,
    config?: MarketPriceConfigDto,
  ): Promise<MarketPriceSyncJobDto> {
    const selectedConfig =
      config ??
      (await platformSettingRepository.getValueOrDefault<MarketPriceConfigDto>(
        MARKET_PRICE_CONFIG_KEY,
        DEFAULT_MARKET_PRICE_CONFIG,
      ));
    if (!selectedConfig.enabled || selectedConfig.source === "LOCAL_DATASTORE") {
      throw new AppError("External market price synchronization is not enabled", {
        code: "MARKET_PRICE_SYNC_NOT_CONFIGURED",
        statusCode: 409,
      });
    }
    const limits = getMarketPriceSyncLimits();
    const activeJob = await prisma.marketPriceSyncJob.findFirst({
      where: { source: selectedConfig.source, status: { in: ["QUEUED", "RUNNING"] } },
      orderBy: { createdAt: "desc" },
    });
    if (activeJob) return toJobDto(activeJob);

    try {
      const job = await prisma.marketPriceSyncJob.create({
        data: {
          source: selectedConfig.source,
          configSnapshot: {
            source: selectedConfig.source,
            enabled: selectedConfig.enabled,
            refreshIntervalMin: selectedConfig.refreshIntervalMin,
            ...(selectedConfig.baseUrl !== undefined ? { baseUrl: selectedConfig.baseUrl } : {}),
            ...(selectedConfig.customProviderUrl !== undefined
              ? { customProviderUrl: selectedConfig.customProviderUrl }
              : {}),
          },
          createdBy: actorId,
          pageSize: limits.pageSize,
          maxPages: limits.maxPages,
        },
      });
      await platformSettingRepository.set(
        MARKET_PRICE_CONFIG_KEY,
        { ...selectedConfig, lastSyncStatus: "PENDING" },
        { category: "MARKET_PRICE", dataType: "json", isPublic: false },
      );
      return toJobDto(job);
    } catch (error) {
      if (!isPrismaUniqueViolation(error)) throw error;
      const racedJob = await prisma.marketPriceSyncJob.findFirst({
        where: { source: selectedConfig.source, status: { in: ["QUEUED", "RUNNING"] } },
        orderBy: { createdAt: "desc" },
      });
      if (!racedJob) throw error;
      return toJobDto(racedJob);
    }
  },

  async getActive(): Promise<MarketPriceSyncJobDto | null> {
    const job = await prisma.marketPriceSyncJob.findFirst({
      where: { status: { in: ["QUEUED", "RUNNING"] } },
      orderBy: { createdAt: "desc" },
    });
    return job ? toJobDto(job) : null;
  },

  async getById(jobId: string): Promise<MarketPriceSyncJobDto> {
    const job = await prisma.marketPriceSyncJob.findUnique({ where: { id: jobId } });
    if (!job)
      throw new AppError("Market price sync job was not found", {
        code: "NOT_FOUND",
        statusCode: 404,
      });
    return toJobDto(job);
  },

  async listHistory(page = 1, pageSize = 20) {
    const safePage = Math.max(1, Math.floor(page));
    const safePageSize = Math.min(MAX_HISTORY_PAGE_SIZE, Math.max(1, Math.floor(pageSize)));
    const [items, total] = await prisma.$transaction([
      prisma.marketPriceSyncJob.findMany({
        orderBy: { createdAt: "desc" },
        skip: (safePage - 1) * safePageSize,
        take: safePageSize,
        include: { _count: { select: { rejectedRecords: true } } },
      }),
      prisma.marketPriceSyncJob.count(),
    ]);
    return {
      items: items.map((item) => toJobDto(item)),
      total,
      page: safePage,
      pageSize: safePageSize,
    };
  },

  async listRejected(
    jobId: string,
    page = 1,
    pageSize = 50,
  ): Promise<{
    items: MarketPriceSyncRejectedRecordDto[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    const safePage = Math.max(1, Math.floor(page));
    const safePageSize = Math.min(MAX_REJECTED_PAGE_SIZE, Math.max(1, Math.floor(pageSize)));
    const job = await prisma.marketPriceSyncJob.findUnique({
      where: { id: jobId },
      select: { id: true },
    });
    if (!job)
      throw new AppError("Market price sync job was not found", {
        code: "NOT_FOUND",
        statusCode: 404,
      });
    const [items, total] = await prisma.$transaction([
      prisma.marketPriceSyncRejectedRecord.findMany({
        where: { jobId },
        orderBy: [{ offset: "asc" }, { recordIndex: "asc" }],
        skip: (safePage - 1) * safePageSize,
        take: safePageSize,
      }),
      prisma.marketPriceSyncRejectedRecord.count({ where: { jobId } }),
    ]);
    return {
      items: items as MarketPriceSyncRejectedRecordDto[],
      total,
      page: safePage,
      pageSize: safePageSize,
    };
  },

  async retry(jobId: string): Promise<MarketPriceSyncJobDto> {
    const job = await prisma.marketPriceSyncJob.findUnique({ where: { id: jobId } });
    if (!job)
      throw new AppError("Market price sync job was not found", {
        code: "NOT_FOUND",
        statusCode: 404,
      });
    if (job.status !== "FAILED") {
      throw new AppError("Only failed market price sync jobs can be retried", {
        code: "MARKET_PRICE_SYNC_NOT_RETRYABLE",
        statusCode: 409,
      });
    }
    const updated = await prisma.marketPriceSyncJob.updateMany({
      where: { id: jobId, status: "FAILED" },
      data: {
        status: "QUEUED",
        availableAt: new Date(),
        retryCount: 0,
        completedAt: null,
        workerId: null,
        leaseExpiresAt: null,
        cancelRequestedAt: null,
        errorCode: null,
        errorMessage: null,
        maxPages: getMarketPriceSyncLimits().maxPages,
        pageSize: getMarketPriceSyncLimits().pageSize,
      },
    });
    if (updated.count !== 1) {
      throw new AppError("Market price sync job changed before it could be retried", {
        code: "MARKET_PRICE_SYNC_STATE_CHANGED",
        statusCode: 409,
      });
    }
    return toJobDto(await prisma.marketPriceSyncJob.findUniqueOrThrow({ where: { id: jobId } }));
  },

  async cancel(jobId: string): Promise<MarketPriceSyncJobDto> {
    const job = await prisma.marketPriceSyncJob.findUnique({ where: { id: jobId } });
    if (!job)
      throw new AppError("Market price sync job was not found", {
        code: "NOT_FOUND",
        statusCode: 404,
      });
    if (job.status !== "QUEUED" && job.status !== "RUNNING") {
      throw new AppError("Only queued or running market price sync jobs can be cancelled", {
        code: "MARKET_PRICE_SYNC_NOT_CANCELLABLE",
        statusCode: 409,
      });
    }
    const updated = await prisma.marketPriceSyncJob.updateMany({
      where: { id: jobId, status: job.status },
      data:
        job.status === "QUEUED"
          ? { status: "CANCELLED", completedAt: new Date() }
          : { cancelRequestedAt: new Date() },
    });
    if (updated.count !== 1) {
      throw new AppError("Market price sync job changed before cancellation was recorded", {
        code: "MARKET_PRICE_SYNC_STATE_CHANGED",
        statusCode: 409,
      });
    }
    return toJobDto(await prisma.marketPriceSyncJob.findUniqueOrThrow({ where: { id: jobId } }));
  },

  async runWorkerOnce(): Promise<boolean> {
    if (workerRunInProgress) return false;
    workerRunInProgress = true;
    try {
      const job = await claimNextJob();
      if (!job) return false;
      await processJob(job);
      return true;
    } finally {
      workerRunInProgress = false;
    }
  },
};

let workerTimer: ReturnType<typeof setInterval> | undefined;

export function startMarketPriceSyncWorker(): void {
  if (workerTimer) return;
  workerTimer = setInterval(() => {
    void marketPriceSyncJobsService.runWorkerOnce().catch((error: unknown) => {
      console.error("[MarketPriceSyncWorker] Worker iteration failed", {
        errorName: error instanceof Error ? error.name : "UnknownError",
      });
    });
  }, 2_000);
  workerTimer.unref();
}

export function stopMarketPriceSyncWorker(): void {
  if (!workerTimer) return;
  clearInterval(workerTimer);
  workerTimer = undefined;
}
