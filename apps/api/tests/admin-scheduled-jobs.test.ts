import { isMarketPriceSyncDue } from "../src/modules/admin/admin-scheduled-jobs";
import type { MarketPriceConfigDto } from "@scs/shared-types";

const now = new Date("2026-11-27T06:00:00.000Z");
const baseConfig: MarketPriceConfigDto = {
  source: "AGMARKNET",
  enabled: true,
  refreshIntervalMin: 60,
  lastSyncStatus: "SUCCESS",
  lastSyncAt: null,
};

describe("scheduled market price sync", () => {
  it("queues the first sync when no previous sync time exists", () => {
    expect(isMarketPriceSyncDue(baseConfig, now)).toBe(true);
  });

  it("waits until the configured refresh interval has elapsed", () => {
    expect(
      isMarketPriceSyncDue(
        { ...baseConfig, lastSyncAt: new Date(now.getTime() - 59 * 60_000) },
        now,
      ),
    ).toBe(false);
    expect(
      isMarketPriceSyncDue(
        { ...baseConfig, lastSyncAt: new Date(now.getTime() - 60 * 60_000) },
        now,
      ),
    ).toBe(true);
  });

  it("respects longer configured intervals", () => {
    expect(
      isMarketPriceSyncDue(
        {
          ...baseConfig,
          refreshIntervalMin: 360,
          lastSyncAt: new Date(now.getTime() - 5 * 60 * 60_000),
        },
        now,
      ),
    ).toBe(false);
  });

  it("does not queue disabled or local-datastore configurations", () => {
    expect(isMarketPriceSyncDue({ ...baseConfig, enabled: false }, now)).toBe(false);
    expect(isMarketPriceSyncDue({ ...baseConfig, source: "LOCAL_DATASTORE" }, now)).toBe(false);
  });
});
