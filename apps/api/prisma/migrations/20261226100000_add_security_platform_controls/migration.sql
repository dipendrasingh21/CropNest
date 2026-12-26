-- CreateEnum
CREATE TYPE "EnforcementTier" AS ENUM ('NONE', 'SOFT_WARNING', 'FEATURE_RESTRICTION', 'TEMPORARY_SUSPENSION', 'PERMANENT_BAN');

-- CreateEnum
CREATE TYPE "AdminPermission" AS ENUM ('FULL_CONTROL', 'USER_MANAGEMENT', 'DATA_REQUEST_MANAGEMENT', 'COMMISSION_CONFIG', 'ROLE_ASSIGNMENT', 'DISPUTE_MANAGEMENT', 'ORDER_HANDOFF', 'TRANSPORT_MANAGEMENT', 'ESCROW_MANAGEMENT', 'PAYOUT_APPROVAL', 'MARKET_PRICE_SYNC', 'VERIFICATION_REVIEW', 'IOT_MONITORING', 'TICKET_MANAGEMENT', 'AUDIT_LOG_VIEW', 'CONFIGURATION');

-- CreateEnum
CREATE TYPE "ConsentType" AS ENUM ('TERMS_OF_SERVICE', 'PRIVACY_POLICY', 'MARKETING_COMMUNICATIONS', 'DATA_PROCESSING');

-- CreateEnum
CREATE TYPE "EscrowStatus" AS ENUM ('HELD', 'PARTIALLY_RELEASED', 'RELEASED', 'FROZEN', 'DISPUTED');

-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('PENDING', 'APPROVED', 'PROCESSING', 'READY_FOR_PSP', 'COMPLETED', 'FAILED', 'FROZEN');

-- CreateEnum
CREATE TYPE "EPODStatus" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "DataRequestType" AS ENUM ('ACCESS', 'CORRECTION', 'ERASURE');

-- CreateEnum
CREATE TYPE "DataRequestStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'APPROVED', 'FULFILLED', 'REJECTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "UserRole" ADD VALUE 'OPERATIONS_MANAGER';
ALTER TYPE "UserRole" ADD VALUE 'LOGISTICS_LEAD';
ALTER TYPE "UserRole" ADD VALUE 'FINANCE_ANALYST';
ALTER TYPE "UserRole" ADD VALUE 'VERIFICATION_OFFICER';
ALTER TYPE "UserRole" ADD VALUE 'COLD_CHAIN_MONITOR';
ALTER TYPE "UserRole" ADD VALUE 'SUPPORT_ADMIN';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "UserStatus" ADD VALUE 'MONITORED';
ALTER TYPE "UserStatus" ADD VALUE 'FEATURE_RESTRICTED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "VerificationStatus" ADD VALUE 'IN_REVIEW';
ALTER TYPE "VerificationStatus" ADD VALUE 'NEEDS_RESUBMISSION';
ALTER TYPE "VerificationStatus" ADD VALUE 'EXPIRED';

-- AlterTable
ALTER TABLE "RefreshSession" ADD COLUMN     "role" "UserRole",
ADD COLUMN     "scopeKey" TEXT NOT NULL DEFAULT 'GLOBAL';

ALTER TABLE "Payment" ADD COLUMN "providerOrderId" TEXT;
CREATE UNIQUE INDEX "Payment_providerOrderId_key" ON "Payment"("providerOrderId");
ALTER TABLE "SensorDevice" ADD COLUMN "doorOpenSince" TIMESTAMP(3);
ALTER TABLE "TransportBooking" ADD COLUMN IF NOT EXISTS "routeId" TEXT;
ALTER TABLE "TransportBooking"
    ADD COLUMN "platformFee" DECIMAL(14,2) NOT NULL DEFAULT 0,
    ADD COLUMN "cancellationFee" DECIMAL(14,2) NOT NULL DEFAULT 0;
ALTER TABLE "StorageBooking"
    ADD COLUMN "cancellationFee" DECIMAL(14,2) NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS "TransportBooking_routeId_key" ON "TransportBooking"("routeId");
CREATE TABLE IF NOT EXISTS "TransportRoute" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TransportRoute_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "TransportRoutePoint" (
    "id" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "latitude" DECIMAL(10,8) NOT NULL,
    "longitude" DECIMAL(11,8) NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "accuracy" DECIMAL(8,2),
    "speed" DECIMAL(8,2),
    "heading" DECIMAL(8,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TransportRoutePoint_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "TransportRoutePoint_routeId_timestamp_idx"
ON "TransportRoutePoint"("routeId", "timestamp");
DO $$ BEGIN
    ALTER TABLE "TransportBooking"
    ADD CONSTRAINT "TransportBooking_routeId_fkey"
    FOREIGN KEY ("routeId") REFERENCES "TransportRoute"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
    ALTER TABLE "TransportRoutePoint"
    ADD CONSTRAINT "TransportRoutePoint_routeId_fkey"
    FOREIGN KEY ("routeId") REFERENCES "TransportRoute"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
ALTER TABLE "User" ADD COLUMN "monitoringEndsAt" TIMESTAMP(3);
UPDATE "User" SET "verificationStatus" = 'UNVERIFIED' WHERE "verificationStatus" = 'PENDING';
ALTER TABLE "User" ALTER COLUMN "verificationStatus" SET DEFAULT 'UNVERIFIED';

-- CreateTable
CREATE TABLE "UserRoleAssignment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "scopeKey" TEXT NOT NULL DEFAULT 'GLOBAL',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "UserRoleAssignment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UserRoleAssignment_userId_role_scopeKey_key"
ON "UserRoleAssignment"("userId", "role", "scopeKey");

INSERT INTO "UserRoleAssignment" ("id", "userId", "role", "scopeKey", "isActive", "isPrimary", "assignedAt")
SELECT
    'role_' || substr(md5("User"."id" || ':' || "User"."role"::text), 1, 24),
    "User"."id",
    "User"."role",
    'GLOBAL',
    true,
    true,
    CURRENT_TIMESTAMP
FROM "User"
ON CONFLICT ("userId", "role", "scopeKey") DO NOTHING;

-- CreateTable
CREATE TABLE "ActiveRoleSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "activeRole" "UserRole" NOT NULL,
    "scopeKey" TEXT NOT NULL DEFAULT 'GLOBAL',
    "switchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActiveRoleSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminPermissionAssignment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "permission" "AdminPermission" NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "grantedBy" TEXT NOT NULL,

    CONSTRAINT "AdminPermissionAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserMFA" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "backupCodes" TEXT[],
    "isEnabled" BOOLEAN NOT NULL DEFAULT false,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserMFA_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EnforcementAction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tier" "EnforcementTier" NOT NULL,
    "reason" TEXT NOT NULL,
    "actionDetails" JSONB,
    "appliedBy" TEXT NOT NULL,
    "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "EnforcementAction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Blacklist" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityValue" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "addedBy" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Blacklist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,
    "reviewNotes" TEXT,
    "expiresAt" TIMESTAMP(3),
    "manualOverride" BOOLEAN NOT NULL DEFAULT false,
    "overrideReason" TEXT,

    CONSTRAINT "VerificationRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EscrowAccount" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "totalAmount" DECIMAL(14,2) NOT NULL,
    "heldAmount" DECIMAL(14,2) NOT NULL,
    "releasedAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "status" "EscrowStatus" NOT NULL DEFAULT 'HELD',
    "holdReceiptNumber" TEXT,
    "holdIssuedAt" TIMESTAMP(3),
    "fullyReleasedAt" TIMESTAMP(3),
    "frozenAt" TIMESTAMP(3),
    "freezeReason" TEXT,
    "disputedAt" TIMESTAMP(3),
    "disputeReason" TEXT,

    CONSTRAINT "EscrowAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayoutSplit" (
    "id" TEXT NOT NULL,
    "escrowAccountId" TEXT NOT NULL,
    "recipientType" TEXT NOT NULL,
    "recipientId" TEXT,
    "amount" DECIMAL(14,2) NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'PENDING',
    "scheduledFor" TIMESTAMP(3) NOT NULL,
    "processedAt" TIMESTAMP(3),
    "transactionReference" TEXT,

    CONSTRAINT "PayoutSplit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayoutMilestone" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "milestoneType" TEXT NOT NULL,
    "percentage" DECIMAL(5,2) NOT NULL,
    "achievedAt" TIMESTAMP(3),
    "otp" TEXT,
    "otpVerifiedAt" TIMESTAMP(3),
    "qrCode" TEXT,
    "qrScannedAt" TIMESTAMP(3),

    CONSTRAINT "PayoutMilestone_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CommoditySafeBand" (
    "id" TEXT NOT NULL,
    "commodityKey" TEXT NOT NULL,
    "temperatureMin" DECIMAL(8,2) NOT NULL,
    "temperatureMax" DECIMAL(8,2) NOT NULL,
    "humidityMin" DECIMAL(8,2) NOT NULL,
    "humidityMax" DECIMAL(8,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CommoditySafeBand_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CommoditySafeBand_commodityKey_key" ON "CommoditySafeBand"("commodityKey");
CREATE INDEX "CommoditySafeBand_isActive_idx" ON "CommoditySafeBand"("isActive");
INSERT INTO "CommoditySafeBand" ("id", "commodityKey", "temperatureMin", "temperatureMax", "humidityMin", "humidityMax", "updatedAt")
VALUES
    ('commodity_band_potato', 'potato', 4, 10, 90, 95, CURRENT_TIMESTAMP),
    ('commodity_band_tomato', 'tomato', 12, 15, 85, 90, CURRENT_TIMESTAMP),
    ('commodity_band_onion', 'onion', 0, 2, 65, 70, CURRENT_TIMESTAMP),
    ('commodity_band_apple', 'apple', 0, 4, 90, 95, CURRENT_TIMESTAMP);

CREATE TABLE "OperationsHandoff" (
    "id" TEXT NOT NULL,
    "enforcementActionId" TEXT NOT NULL,
    "affectedUserId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "activeTripIds" TEXT[] NOT NULL,
    "activeBookingIds" TEXT[] NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    CONSTRAINT "OperationsHandoff_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "OperationsHandoff_enforcementActionId_key" ON "OperationsHandoff"("enforcementActionId");
CREATE INDEX "OperationsHandoff_affectedUserId_status_idx" ON "OperationsHandoff"("affectedUserId", "status");
CREATE INDEX "OperationsHandoff_status_createdAt_idx" ON "OperationsHandoff"("status", "createdAt");

-- CreateTable
CREATE TABLE "DispatchPass" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "qrCode" TEXT NOT NULL,
    "otp" TEXT NOT NULL,
    "grossWeightKg" DECIMAL(14,3) NOT NULL,
    "tareWeightKg" DECIMAL(14,3) NOT NULL,
    "netWeightKg" DECIMAL(14,3) NOT NULL,
    "moisturePercentage" DECIMAL(65,30),
    "dispatchedAt" TIMESTAMP(3) NOT NULL,
    "dispatchedBy" TEXT NOT NULL,
    "locationLat" DECIMAL(10,8) NOT NULL,
    "locationLng" DECIMAL(11,8) NOT NULL,
    "imageUrl" TEXT,
    "weighSlipUrl" TEXT,

    CONSTRAINT "DispatchPass_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ElectronicPOD" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "transportId" TEXT NOT NULL,
    "buyerConfirmationMethod" TEXT NOT NULL,
    "buyerConfirmationCode" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "confirmedBy" TEXT NOT NULL,
    "destinationGrossWeightKg" DECIMAL(14,3) NOT NULL,
    "destinationTareWeightKg" DECIMAL(14,3) NOT NULL,
    "destinationNetWeightKg" DECIMAL(14,3) NOT NULL,
    "destinationMoisturePercentage" DECIMAL(65,30),
    "weightVarianceKg" DECIMAL(14,3) NOT NULL,
    "locationLat" DECIMAL(10,8) NOT NULL,
    "locationLng" DECIMAL(11,8) NOT NULL,
    "imageUrl" TEXT,
    "weighSlipUrl" TEXT,
    "status" "EPODStatus" NOT NULL DEFAULT 'PENDING',
    "disputeRaised" BOOLEAN NOT NULL DEFAULT false,
    "disputeRaisedAt" TIMESTAMP(3),
    "disputeReason" TEXT,

    CONSTRAINT "ElectronicPOD_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeeSchedule" (
    "id" TEXT NOT NULL,
    "feeType" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "rateType" TEXT NOT NULL,
    "rateValue" DECIMAL(10,2) NOT NULL,
    "minAmount" DECIMAL(12,2),
    "maxAmount" DECIMAL(12,2),
    "conditions" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveUntil" TIMESTAMP(3),

    CONSTRAINT "FeeSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FPODiscountTier" (
    "id" TEXT NOT NULL,
    "minVolumeKg" DECIMAL(14,3) NOT NULL,
    "maxVolumeKg" DECIMAL(14,3) NOT NULL,
    "discountPercentage" DECIMAL(5,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FPODiscountTier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TermsVersion" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "type" "ConsentType" NOT NULL,
    "contentUrl" TEXT NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "TermsVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsentRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "termsVersionId" TEXT NOT NULL,
    "consentType" "ConsentType" NOT NULL,
    "acceptedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT NOT NULL,
    "deviceMetadata" JSONB NOT NULL,
    "isCurrent" BOOLEAN NOT NULL DEFAULT true,
    "withdrawnAt" TIMESTAMP(3),

    CONSTRAINT "ConsentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "requestType" "DataRequestType" NOT NULL,
    "status" "DataRequestStatus" NOT NULL DEFAULT 'PENDING',
    "details" JSONB,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "processedBy" TEXT,
    "processingNotes" TEXT,

    CONSTRAINT "DataRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImmutableAuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "actorRole" "UserRole" NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "oldValues" JSONB,
    "newValues" JSONB,
    "reason" TEXT,
    "ipAddress" TEXT NOT NULL,
    "userAgent" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hash" TEXT NOT NULL,

    CONSTRAINT "ImmutableAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserRoleAssignment_userId_idx" ON "UserRoleAssignment"("userId");

-- CreateIndex
CREATE INDEX "UserRoleAssignment_role_idx" ON "UserRoleAssignment"("role");

-- CreateIndex
CREATE UNIQUE INDEX "ActiveRoleSession_userId_key" ON "ActiveRoleSession"("userId");

-- CreateIndex
CREATE INDEX "AdminPermissionAssignment_userId_idx" ON "AdminPermissionAssignment"("userId");

-- CreateIndex
CREATE INDEX "AdminPermissionAssignment_permission_idx" ON "AdminPermissionAssignment"("permission");

-- CreateIndex
CREATE UNIQUE INDEX "AdminPermissionAssignment_userId_permission_key" ON "AdminPermissionAssignment"("userId", "permission");

-- CreateIndex
CREATE UNIQUE INDEX "UserMFA_userId_key" ON "UserMFA"("userId");

-- CreateIndex
CREATE INDEX "UserMFA_userId_idx" ON "UserMFA"("userId");

-- CreateIndex
CREATE INDEX "EnforcementAction_userId_idx" ON "EnforcementAction"("userId");

-- CreateIndex
CREATE INDEX "EnforcementAction_tier_idx" ON "EnforcementAction"("tier");

-- CreateIndex
CREATE INDEX "EnforcementAction_isActive_idx" ON "EnforcementAction"("isActive");

-- CreateIndex
CREATE INDEX "Blacklist_entityType_idx" ON "Blacklist"("entityType");

-- CreateIndex
CREATE INDEX "Blacklist_isActive_idx" ON "Blacklist"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Blacklist_entityType_entityValue_key" ON "Blacklist"("entityType", "entityValue");

-- CreateIndex
CREATE INDEX "VerificationRequest_userId_idx" ON "VerificationRequest"("userId");

-- CreateIndex
CREATE INDEX "VerificationRequest_status_idx" ON "VerificationRequest"("status");

-- CreateIndex
CREATE INDEX "VerificationRequest_expiresAt_idx" ON "VerificationRequest"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "EscrowAccount_orderId_key" ON "EscrowAccount"("orderId");

-- CreateIndex
CREATE INDEX "EscrowAccount_orderId_idx" ON "EscrowAccount"("orderId");

-- CreateIndex
CREATE INDEX "EscrowAccount_status_idx" ON "EscrowAccount"("status");

-- CreateIndex
CREATE INDEX "PayoutSplit_escrowAccountId_idx" ON "PayoutSplit"("escrowAccountId");

-- CreateIndex
CREATE INDEX "PayoutSplit_recipientType_idx" ON "PayoutSplit"("recipientType");

-- CreateIndex
CREATE INDEX "PayoutSplit_status_idx" ON "PayoutSplit"("status");

-- CreateIndex
CREATE INDEX "PayoutSplit_scheduledFor_idx" ON "PayoutSplit"("scheduledFor");

-- CreateIndex
CREATE INDEX "PayoutMilestone_orderId_idx" ON "PayoutMilestone"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "PayoutMilestone_orderId_milestoneType_key" ON "PayoutMilestone"("orderId", "milestoneType");

-- CreateIndex
CREATE UNIQUE INDEX "DispatchPass_qrCode_key" ON "DispatchPass"("qrCode");

-- CreateIndex
CREATE INDEX "DispatchPass_qrCode_idx" ON "DispatchPass"("qrCode");

-- CreateIndex
CREATE UNIQUE INDEX "DispatchPass_orderId_key" ON "DispatchPass"("orderId");

-- CreateIndex
CREATE INDEX "ElectronicPOD_transportId_idx" ON "ElectronicPOD"("transportId");

-- CreateIndex
CREATE INDEX "ElectronicPOD_status_idx" ON "ElectronicPOD"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ElectronicPOD_orderId_key" ON "ElectronicPOD"("orderId");

-- CreateIndex
CREATE INDEX "FeeSchedule_feeType_idx" ON "FeeSchedule"("feeType");

-- CreateIndex
CREATE INDEX "FeeSchedule_isActive_idx" ON "FeeSchedule"("isActive");

-- CreateIndex
CREATE INDEX "FeeSchedule_effectiveFrom_effectiveUntil_idx" ON "FeeSchedule"("effectiveFrom", "effectiveUntil");

-- CreateIndex
CREATE INDEX "FPODiscountTier_isActive_idx" ON "FPODiscountTier"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "TermsVersion_version_key" ON "TermsVersion"("version");

-- CreateIndex
CREATE INDEX "TermsVersion_type_idx" ON "TermsVersion"("type");

-- CreateIndex
CREATE INDEX "TermsVersion_isActive_idx" ON "TermsVersion"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "TermsVersion_type_version_key" ON "TermsVersion"("type", "version");

-- CreateIndex
CREATE INDEX "ConsentRecord_userId_idx" ON "ConsentRecord"("userId");

-- CreateIndex
CREATE INDEX "ConsentRecord_termsVersionId_idx" ON "ConsentRecord"("termsVersionId");

-- CreateIndex
CREATE INDEX "ConsentRecord_isCurrent_idx" ON "ConsentRecord"("isCurrent");

-- CreateIndex
CREATE UNIQUE INDEX "ConsentRecord_userId_termsVersionId_consentType_key" ON "ConsentRecord"("userId", "termsVersionId", "consentType");

-- CreateIndex
CREATE INDEX "DataRequest_userId_idx" ON "DataRequest"("userId");

-- CreateIndex
CREATE INDEX "DataRequest_status_idx" ON "DataRequest"("status");

-- CreateIndex
CREATE INDEX "DataRequest_requestedAt_idx" ON "DataRequest"("requestedAt");

-- CreateIndex
CREATE INDEX "ImmutableAuditLog_actorId_idx" ON "ImmutableAuditLog"("actorId");

-- CreateIndex
CREATE INDEX "ImmutableAuditLog_entity_entityId_idx" ON "ImmutableAuditLog"("entity", "entityId");

-- CreateIndex
CREATE INDEX "ImmutableAuditLog_timestamp_idx" ON "ImmutableAuditLog"("timestamp");

-- CreateIndex
CREATE INDEX "ImmutableAuditLog_hash_idx" ON "ImmutableAuditLog"("hash");

-- AddForeignKey
ALTER TABLE "UserRoleAssignment" ADD CONSTRAINT "UserRoleAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActiveRoleSession" ADD CONSTRAINT "ActiveRoleSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminPermissionAssignment" ADD CONSTRAINT "AdminPermissionAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserMFA" ADD CONSTRAINT "UserMFA_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnforcementAction" ADD CONSTRAINT "EnforcementAction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationRequest" ADD CONSTRAINT "VerificationRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscrowAccount" ADD CONSTRAINT "EscrowAccount_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayoutSplit" ADD CONSTRAINT "PayoutSplit_escrowAccountId_fkey" FOREIGN KEY ("escrowAccountId") REFERENCES "EscrowAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayoutMilestone" ADD CONSTRAINT "PayoutMilestone_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DispatchPass" ADD CONSTRAINT "DispatchPass_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ElectronicPOD" ADD CONSTRAINT "ElectronicPOD_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentRecord" ADD CONSTRAINT "ConsentRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentRecord" ADD CONSTRAINT "ConsentRecord_termsVersionId_fkey" FOREIGN KEY ("termsVersionId") REFERENCES "TermsVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataRequest" ADD CONSTRAINT "DataRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE FUNCTION prevent_immutable_audit_log_mutation() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'ImmutableAuditLog records cannot be changed or deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "ImmutableAuditLog_no_update"
BEFORE UPDATE OR DELETE ON "ImmutableAuditLog"
FOR EACH ROW EXECUTE FUNCTION prevent_immutable_audit_log_mutation();
