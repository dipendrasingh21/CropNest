DO $$
DECLARE
  duplicate_count BIGINT;
BEGIN
  SELECT COUNT(*)
  INTO duplicate_count
  FROM (
    SELECT 1
    FROM "MarketPrice"
    GROUP BY
      "cropId",
      COALESCE("varietyId", ''),
      lower("marketName"),
      COALESCE(lower("district"), ''),
      COALESCE(lower("state"), ''),
      "priceDate"::date,
      lower("source")
    HAVING COUNT(*) > 1
  ) duplicates;

  IF duplicate_count > 0 THEN
    RAISE EXCEPTION
      'MarketPrice identity migration stopped: % duplicate identity groups require review; no observations were modified',
      duplicate_count;
  END IF;
END $$;

CREATE TYPE "MarketPriceSyncJobStatus" AS ENUM (
  'QUEUED',
  'RUNNING',
  'SUCCEEDED',
  'FAILED',
  'CANCELLED'
);

CREATE TABLE "MarketPriceSyncJob" (
  "id" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "status" "MarketPriceSyncJobStatus" NOT NULL DEFAULT 'QUEUED',
  "configSnapshot" JSONB NOT NULL,
  "createdBy" TEXT,
  "workerId" TEXT,
  "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "leaseExpiresAt" TIMESTAMP(3),
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "lastHeartbeatAt" TIMESTAMP(3),
  "pageSize" INTEGER NOT NULL DEFAULT 500,
  "maxPages" INTEGER NOT NULL DEFAULT 200,
  "nextOffset" INTEGER NOT NULL DEFAULT 0,
  "pagesFetched" INTEGER NOT NULL DEFAULT 0,
  "recordsReceived" INTEGER NOT NULL DEFAULT 0,
  "recordsValidated" INTEGER NOT NULL DEFAULT 0,
  "recordsPersisted" INTEGER NOT NULL DEFAULT 0,
  "recordsRejected" INTEGER NOT NULL DEFAULT 0,
  "recordsUnmatched" INTEGER NOT NULL DEFAULT 0,
  "totalRecords" INTEGER,
  "stateCoverage" JSONB NOT NULL DEFAULT '[]',
  "districtCoverage" JSONB NOT NULL DEFAULT '[]',
  "retryCount" INTEGER NOT NULL DEFAULT 0,
  "maxRetries" INTEGER NOT NULL DEFAULT 3,
  "lastPageSignature" TEXT,
  "pageSignatures" JSONB NOT NULL DEFAULT '[]',
  "cancelRequestedAt" TIMESTAMP(3),
  "errorCode" TEXT,
  "errorMessage" VARCHAR(500),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MarketPriceSyncJob_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MarketPriceSyncRejectedRecord" (
  "id" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "offset" INTEGER NOT NULL,
  "recordIndex" INTEGER NOT NULL,
  "errorCode" TEXT NOT NULL,
  "summary" VARCHAR(500) NOT NULL,
  "record" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MarketPriceSyncRejectedRecord_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MarketPrice_observation_identity_key"
ON "MarketPrice" (
  "cropId",
  (COALESCE("varietyId", '')),
  (lower("marketName")),
  (COALESCE(lower("district"), '')),
  (COALESCE(lower("state"), '')),
  ("priceDate"::date),
  (lower("source"))
);

CREATE INDEX "MarketPriceSyncJob_status_createdAt_idx"
ON "MarketPriceSyncJob"("status", "createdAt");
CREATE INDEX "MarketPriceSyncJob_status_availableAt_idx"
ON "MarketPriceSyncJob"("status", "availableAt");
CREATE INDEX "MarketPriceSyncJob_leaseExpiresAt_idx"
ON "MarketPriceSyncJob"("leaseExpiresAt");
CREATE INDEX "MarketPriceSyncJob_createdAt_idx"
ON "MarketPriceSyncJob"("createdAt");
CREATE INDEX "MarketPriceSyncJob_status_retryCount_updatedAt_idx"
ON "MarketPriceSyncJob"("status", "retryCount", "updatedAt");
CREATE UNIQUE INDEX "MarketPriceSyncJob_one_active_per_source_key"
ON "MarketPriceSyncJob"("source")
WHERE "status" IN ('QUEUED', 'RUNNING');
CREATE UNIQUE INDEX "MarketPriceSyncRejectedRecord_jobId_offset_recordIndex_key"
ON "MarketPriceSyncRejectedRecord"("jobId", "offset", "recordIndex");
CREATE INDEX "MarketPriceSyncRejectedRecord_jobId_createdAt_idx"
ON "MarketPriceSyncRejectedRecord"("jobId", "createdAt");

ALTER TABLE "MarketPriceSyncRejectedRecord"
ADD CONSTRAINT "MarketPriceSyncRejectedRecord_jobId_fkey"
FOREIGN KEY ("jobId") REFERENCES "MarketPriceSyncJob"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
