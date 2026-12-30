import cron from "node-cron";
import type { MarketPriceConfigDto } from "@scs/shared-types";
import { adminUsersService } from "./admin-users.service";
import { enforcementService } from "./enforcement.service";
import { verificationService } from "./verification.service";
import { custodyService } from "../payments/custody.service";
import { platformSettingRepository } from "../platform-settings/platform-setting.repository";
import {
  marketPriceSyncJobsService,
  startMarketPriceSyncWorker,
  stopMarketPriceSyncWorker,
} from "../market-prices/market-price-sync-jobs.service";

const MARKET_PRICE_CONFIG_KEY = "platform:market-price:config";
const DEFAULT_MARKET_PRICE_CONFIG: MarketPriceConfigDto = {
  source: "LOCAL_DATASTORE",
  enabled: true,
  refreshIntervalMin: 60,
  lastSyncStatus: "NEVER",
  lastSyncAt: null,
};

let jobsStarted = false;
const scheduledTasks: Array<ReturnType<typeof cron.schedule>> = [];

export function isMarketPriceSyncDue(
  config: MarketPriceConfigDto,
  now: Date = new Date(),
): boolean {
  if (!config.enabled || config.source === "LOCAL_DATASTORE") return false;
  if (
    !Number.isSafeInteger(config.refreshIntervalMin) ||
    config.refreshIntervalMin < 1 ||
    config.refreshIntervalMin > 10_080
  ) {
    throw new Error("Market price refresh interval must be between 1 and 10080 minutes");
  }
  if (!config.lastSyncAt) return true;
  const lastSyncAt = new Date(config.lastSyncAt).getTime();
  if (!Number.isFinite(lastSyncAt)) {
    throw new Error("Market price lastSyncAt must be a valid date");
  }
  return now.getTime() - lastSyncAt >= config.refreshIntervalMin * 60_000;
}

async function runMarketPriceSync(): Promise<void> {
  try {
    const config = await platformSettingRepository.getValueOrDefault(
      MARKET_PRICE_CONFIG_KEY,
      DEFAULT_MARKET_PRICE_CONFIG,
    );
    if (!isMarketPriceSyncDue(config)) return;
    await marketPriceSyncJobsService.enqueue(null, config);
  } catch (error) {
    console.error("Scheduled market price sync could not be queued:", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
  }
}

export function startAdminScheduledJobs(): void {
  if (jobsStarted) return;
  jobsStarted = true;
  startMarketPriceSyncWorker();
  scheduledTasks.push(
    cron.schedule("5 2 * * *", () => void runMarketPriceSync(), {
      timezone: process.env.TZ || "Asia/Kolkata",
    }),
  );
  scheduledTasks.push(
    cron.schedule(
      "5 * * * *",
      () => {
        void adminUsersService.expireTemporaryBlocks().catch((error: unknown) => {
          console.error("Scheduled temporary suspension expiry failed:", error);
        });
      },
      { timezone: process.env.TZ || "Asia/Kolkata" },
    ),
  );
  scheduledTasks.push(
    cron.schedule(
      "10 * * * *",
      () => {
        void Promise.all([
          enforcementService.expireScheduled(),
          verificationService.expireReviews(),
        ]).catch((error: unknown) => {
          console.error("Scheduled verification or enforcement expiry failed:", error);
        });
      },
      { timezone: process.env.TZ || "Asia/Kolkata" },
    ),
  );
  scheduledTasks.push(
    cron.schedule(
      "20 * * * *",
      () => {
        void custodyService.markDueSplitsReadyForPsp().catch((error: unknown) => {
          console.error("Scheduled escrow ledger settlement failed:", error);
        });
      },
      { timezone: process.env.TZ || "Asia/Kolkata" },
    ),
  );
}

export function stopAdminScheduledJobs(): void {
  for (const task of scheduledTasks) task.stop();
  scheduledTasks.length = 0;
  stopMarketPriceSyncWorker();
  jobsStarted = false;
}
