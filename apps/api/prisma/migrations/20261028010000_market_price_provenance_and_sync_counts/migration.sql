ALTER TABLE "MarketPrice"
ADD COLUMN "isGovernmentData" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "MarketPriceSyncJob"
ADD COLUMN "recordsInserted" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "recordsUpdated" INTEGER NOT NULL DEFAULT 0;

DROP INDEX IF EXISTS "MarketPrice_observation_identity_key";

CREATE UNIQUE INDEX "MarketPrice_observation_identity_key"
ON "MarketPrice" (
  "cropId",
  (COALESCE("varietyId", '')),
  (lower("marketName")),
  (COALESCE(lower("district"), '')),
  (COALESCE(lower("state"), '')),
  ("priceDate"::date),
  (lower("source")),
  "isGovernmentData"
);
