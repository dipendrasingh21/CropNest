-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('FARMER', 'BUYER', 'STORAGE_OWNER', 'TRANSPORTER', 'FPO', 'ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "StorageStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'MAINTENANCE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "ChamberStatus" AS ENUM ('AVAILABLE', 'PARTIALLY_OCCUPIED', 'FULL', 'MAINTENANCE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "StoragePricingUnit" AS ENUM ('PER_KG_PER_DAY', 'PER_KG_PER_MONTH', 'PER_TON_PER_DAY', 'PER_TON_PER_MONTH', 'FIXED', 'CUSTOM');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'ACTIVE', 'COMPLETED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "LotStatus" AS ENUM ('CREATED', 'BOOKED', 'DEPOSITED', 'STORED', 'LISTED', 'PARTIALLY_SOLD', 'RESERVED', 'SOLD', 'DISPATCHED', 'COMPLETED', 'EXPIRED', 'DISPOSED');

-- CreateEnum
CREATE TYPE "LotMovementType" AS ENUM ('CREATED', 'BOOKED', 'DEPOSITED', 'MOVED_IN', 'MOVED_OUT', 'ADJUSTMENT', 'SOLD', 'RESERVED', 'RELEASED', 'DISPATCHED');

-- CreateEnum
CREATE TYPE "ListingStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'SOLD_OUT', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'COUNTERED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'CONFIRMED', 'PAYMENT_PENDING', 'PAID', 'PROCESSING', 'READY_FOR_DISPATCH', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CANCELLED', 'REFUNDED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentType" AS ENUM ('STORAGE_BOOKING', 'MARKETPLACE_ORDER', 'TRANSPORT', 'REFUND', 'COMMISSION');

-- CreateEnum
CREATE TYPE "TransportStatus" AS ENUM ('PENDING', 'ASSIGNED', 'ACCEPTED', 'PICKUP_STARTED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AlertSeverity" AS ENUM ('INFO', 'WARNING', 'CRITICAL');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED');

-- CreateEnum
CREATE TYPE "DisputeStatus" AS ENUM ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'REJECTED', 'ESCALATED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('BOOKING', 'STORAGE', 'LOT', 'MARKETPLACE', 'ORDER', 'PAYMENT', 'TRANSPORT', 'IOT', 'DISPUTE', 'SYSTEM');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('IDENTITY', 'BUSINESS', 'STORAGE_LICENSE', 'FACILITY_DOCUMENT', 'VEHICLE_DOCUMENT', 'FARM_DOCUMENT', 'OTHER');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "passwordHash" TEXT,
    "name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "avatarUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastLoginAt" TIMESTAMP(3),
    "createdAtIp" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FarmerProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "farmerCode" TEXT,
    "village" TEXT,
    "district" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "totalLandArea" DECIMAL(12,2),
    "landUnit" TEXT,
    "preferredLanguage" TEXT DEFAULT 'hi',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FarmerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuyerProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "buyerCode" TEXT,
    "businessName" TEXT,
    "buyerType" TEXT,
    "gstNumber" TEXT,
    "panNumber" TEXT,
    "address" TEXT,
    "village" TEXT,
    "district" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BuyerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageOwner" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ownerCode" TEXT,
    "businessName" TEXT,
    "gstNumber" TEXT,
    "panNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageOwner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FPO" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "registrationNumber" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "village" TEXT,
    "district" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FPO_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FPOMembership" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fpoId" TEXT NOT NULL,
    "designation" TEXT,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FPOMembership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Farm" (
    "id" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "village" TEXT,
    "district" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "totalArea" DECIMAL(12,2),
    "areaUnit" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Farm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FarmPlot" (
    "id" TEXT NOT NULL,
    "farmId" TEXT NOT NULL,
    "name" TEXT,
    "area" DECIMAL(12,2),
    "areaUnit" TEXT,
    "soilType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FarmPlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Crop" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameHindi" TEXT,
    "slug" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Crop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CropVariety" (
    "id" TEXT NOT NULL,
    "cropId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameHindi" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CropVariety_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Grade" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Grade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageFacility" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT NOT NULL,
    "village" TEXT,
    "district" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pincode" TEXT,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "phone" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "status" "StorageStatus" NOT NULL DEFAULT 'ACTIVE',
    "totalCapacityKg" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "availableCapacityKg" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "minimumBookingKg" DECIMAL(14,3),
    "maximumBookingKg" DECIMAL(14,3),
    "temperatureMin" DECIMAL(8,2),
    "temperatureMax" DECIMAL(8,2),
    "humidityMin" DECIMAL(8,2),
    "humidityMax" DECIMAL(8,2),
    "powerBackup" BOOLEAN NOT NULL DEFAULT false,
    "solarPower" BOOLEAN NOT NULL DEFAULT false,
    "insurance" BOOLEAN NOT NULL DEFAULT false,
    "loadingFacility" BOOLEAN NOT NULL DEFAULT false,
    "unloadingFacility" BOOLEAN NOT NULL DEFAULT false,
    "preCooling" BOOLEAN NOT NULL DEFAULT false,
    "grading" BOOLEAN NOT NULL DEFAULT false,
    "packing" BOOLEAN NOT NULL DEFAULT false,
    "rating" DECIMAL(3,2),
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "storageTypeId" TEXT NOT NULL,

    CONSTRAINT "StorageFacility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageChamber" (
    "id" TEXT NOT NULL,
    "facilityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "capacityKg" DECIMAL(14,3) NOT NULL,
    "occupiedKg" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "temperatureMin" DECIMAL(8,2),
    "temperatureMax" DECIMAL(8,2),
    "humidityMin" DECIMAL(8,2),
    "humidityMax" DECIMAL(8,2),
    "status" "ChamberStatus" NOT NULL DEFAULT 'AVAILABLE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageChamber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageFeature" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StorageFeature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageFacilityFeature" (
    "id" TEXT NOT NULL,
    "facilityId" TEXT NOT NULL,
    "featureId" TEXT NOT NULL,

    CONSTRAINT "StorageFacilityFeature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageCropCompatibility" (
    "id" TEXT NOT NULL,
    "storageTypeId" TEXT NOT NULL,
    "cropId" TEXT NOT NULL,
    "minTemperature" DECIMAL(8,2),
    "maxTemperature" DECIMAL(8,2),
    "minHumidity" DECIMAL(8,2),
    "maxHumidity" DECIMAL(8,2),
    "notes" TEXT,

    CONSTRAINT "StorageCropCompatibility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StoragePrice" (
    "id" TEXT NOT NULL,
    "facilityId" TEXT NOT NULL,
    "name" TEXT,
    "unit" "StoragePricingUnit" NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "minimumQuantityKg" DECIMAL(14,3),
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveTo" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoragePrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageBooking" (
    "id" TEXT NOT NULL,
    "bookingNumber" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "facilityId" TEXT NOT NULL,
    "chamberId" TEXT,
    "cropId" TEXT NOT NULL,
    "varietyId" TEXT,
    "quantityKg" DECIMAL(14,3) NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "expectedEndDate" TIMESTAMP(3) NOT NULL,
    "actualStartDate" TIMESTAMP(3),
    "actualEndDate" TIMESTAMP(3),
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING',
    "storageCost" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "serviceCost" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "transportCost" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalCost" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProduceLot" (
    "id" TEXT NOT NULL,
    "lotNumber" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "cropId" TEXT NOT NULL,
    "varietyId" TEXT,
    "gradeId" TEXT,
    "farmId" TEXT,
    "facilityId" TEXT,
    "chamberId" TEXT,
    "bookingId" TEXT,
    "originalQuantityKg" DECIMAL(14,3) NOT NULL,
    "currentQuantityKg" DECIMAL(14,3) NOT NULL,
    "reservedQuantityKg" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "soldQuantityKg" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "harvestDate" TIMESTAMP(3),
    "storageDate" TIMESTAMP(3),
    "expectedExitDate" TIMESTAMP(3),
    "status" "LotStatus" NOT NULL DEFAULT 'CREATED',
    "estimatedValue" DECIMAL(14,2),
    "storageCostAccrued" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProduceLot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LotMovement" (
    "id" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "type" "LotMovementType" NOT NULL,
    "quantityKg" DECIMAL(14,3),
    "fromFacilityId" TEXT,
    "toFacilityId" TEXT,
    "referenceId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LotMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LotListing" (
    "id" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "quantityKg" DECIMAL(14,3) NOT NULL,
    "pricePerKg" DECIMAL(12,2) NOT NULL,
    "minimumOrderKg" DECIMAL(14,3),
    "maximumOrderKg" DECIMAL(14,3),
    "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LotListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LotOffer" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "quantityKg" DECIMAL(14,3) NOT NULL,
    "offeredPricePerKg" DECIMAL(12,2) NOT NULL,
    "message" TEXT,
    "status" "OfferStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LotOffer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "farmerId" TEXT,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "subtotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "transportCost" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "platformFee" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "tax" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "deliveryAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "quantityKg" DECIMAL(14,3) NOT NULL,
    "pricePerKg" DECIMAL(12,2) NOT NULL,
    "totalAmount" DECIMAL(14,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "paymentNumber" TEXT NOT NULL,
    "orderId" TEXT,
    "userId" TEXT NOT NULL,
    "type" "PaymentType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "provider" TEXT,
    "providerPaymentId" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transporter" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "transporterCode" TEXT,
    "companyName" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Transporter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransportVehicle" (
    "id" TEXT NOT NULL,
    "transporterId" TEXT NOT NULL,
    "vehicleNumber" TEXT NOT NULL,
    "vehicleType" TEXT NOT NULL,
    "capacityKg" DECIMAL(14,3) NOT NULL,
    "refrigerated" BOOLEAN NOT NULL DEFAULT false,
    "insulated" BOOLEAN NOT NULL DEFAULT false,
    "minTemperature" DECIMAL(8,2),
    "maxTemperature" DECIMAL(8,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportVehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransportBooking" (
    "id" TEXT NOT NULL,
    "transporterId" TEXT,
    "vehicleId" TEXT,
    "orderId" TEXT,
    "pickupAddress" TEXT NOT NULL,
    "deliveryAddress" TEXT NOT NULL,
    "quantityKg" DECIMAL(14,3) NOT NULL,
    "status" "TransportStatus" NOT NULL DEFAULT 'PENDING',
    "price" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "pickupAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "proofOfDeliveryUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SensorDevice" (
    "id" TEXT NOT NULL,
    "facilityId" TEXT NOT NULL,
    "chamberId" TEXT,
    "deviceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "deviceType" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSeenAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SensorDevice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SensorReading" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "temperature" DECIMAL(8,3),
    "humidity" DECIMAL(8,3),
    "co2" DECIMAL(10,3),
    "oxygen" DECIMAL(10,3),
    "doorOpen" BOOLEAN,
    "powerOn" BOOLEAN,
    "recordedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SensorReading_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageAlert" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "severity" "AlertSeverity" NOT NULL,
    "status" "AlertStatus" NOT NULL DEFAULT 'OPEN',
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "triggeredValue" DECIMAL(12,3),
    "thresholdValue" DECIMAL(12,3),
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketPrice" (
    "id" TEXT NOT NULL,
    "cropId" TEXT NOT NULL,
    "varietyId" TEXT,
    "marketName" TEXT NOT NULL,
    "district" TEXT,
    "state" TEXT,
    "minimumPrice" DECIMAL(12,2),
    "maximumPrice" DECIMAL(12,2),
    "modalPrice" DECIMAL(12,2),
    "priceDate" TIMESTAMP(3) NOT NULL,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MarketPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "data" JSONB,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "facilityId" TEXT,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dispute" (
    "id" TEXT NOT NULL,
    "orderId" TEXT,
    "openedById" TEXT NOT NULL,
    "status" "DisputeStatus" NOT NULL DEFAULT 'OPEN',
    "reason" TEXT NOT NULL,
    "description" TEXT,
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "Dispute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "DocumentType" NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verifiedAt" TIMESTAMP(3),

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Commission" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "percentage" DECIMAL(6,3),
    "fixedAmount" DECIMAL(12,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Commission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "oldData" JSONB,
    "newData" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_status_idx" ON "User"("status");

-- CreateIndex
CREATE INDEX "User_verificationStatus_idx" ON "User"("verificationStatus");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "FarmerProfile_userId_key" ON "FarmerProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "FarmerProfile_farmerCode_key" ON "FarmerProfile"("farmerCode");

-- CreateIndex
CREATE UNIQUE INDEX "BuyerProfile_userId_key" ON "BuyerProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "BuyerProfile_buyerCode_key" ON "BuyerProfile"("buyerCode");

-- CreateIndex
CREATE UNIQUE INDEX "StorageOwner_userId_key" ON "StorageOwner"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "StorageOwner_ownerCode_key" ON "StorageOwner"("ownerCode");

-- CreateIndex
CREATE UNIQUE INDEX "FPO_registrationNumber_key" ON "FPO"("registrationNumber");

-- CreateIndex
CREATE UNIQUE INDEX "FPOMembership_userId_key" ON "FPOMembership"("userId");

-- CreateIndex
CREATE INDEX "FPOMembership_fpoId_idx" ON "FPOMembership"("fpoId");

-- CreateIndex
CREATE INDEX "Farm_farmerId_idx" ON "Farm"("farmerId");

-- CreateIndex
CREATE INDEX "Farm_district_state_idx" ON "Farm"("district", "state");

-- CreateIndex
CREATE INDEX "FarmPlot_farmId_idx" ON "FarmPlot"("farmId");

-- CreateIndex
CREATE UNIQUE INDEX "Crop_slug_key" ON "Crop"("slug");

-- CreateIndex
CREATE INDEX "Crop_name_idx" ON "Crop"("name");

-- CreateIndex
CREATE INDEX "Crop_isActive_idx" ON "Crop"("isActive");

-- CreateIndex
CREATE INDEX "CropVariety_cropId_idx" ON "CropVariety"("cropId");

-- CreateIndex
CREATE UNIQUE INDEX "CropVariety_cropId_name_key" ON "CropVariety"("cropId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Grade_name_key" ON "Grade"("name");

-- CreateIndex
CREATE UNIQUE INDEX "StorageType_slug_key" ON "StorageType"("slug");

-- CreateIndex
CREATE INDEX "StorageFacility_ownerId_idx" ON "StorageFacility"("ownerId");

-- CreateIndex
CREATE INDEX "StorageFacility_district_state_idx" ON "StorageFacility"("district", "state");

-- CreateIndex
CREATE INDEX "StorageFacility_status_idx" ON "StorageFacility"("status");

-- CreateIndex
CREATE INDEX "StorageFacility_verificationStatus_idx" ON "StorageFacility"("verificationStatus");

-- CreateIndex
CREATE INDEX "StorageFacility_latitude_longitude_idx" ON "StorageFacility"("latitude", "longitude");

-- CreateIndex
CREATE INDEX "StorageChamber_facilityId_idx" ON "StorageChamber"("facilityId");

-- CreateIndex
CREATE INDEX "StorageChamber_status_idx" ON "StorageChamber"("status");

-- CreateIndex
CREATE UNIQUE INDEX "StorageFeature_slug_key" ON "StorageFeature"("slug");

-- CreateIndex
CREATE INDEX "StorageFacilityFeature_facilityId_idx" ON "StorageFacilityFeature"("facilityId");

-- CreateIndex
CREATE UNIQUE INDEX "StorageFacilityFeature_facilityId_featureId_key" ON "StorageFacilityFeature"("facilityId", "featureId");

-- CreateIndex
CREATE INDEX "StorageCropCompatibility_cropId_idx" ON "StorageCropCompatibility"("cropId");

-- CreateIndex
CREATE UNIQUE INDEX "StorageCropCompatibility_storageTypeId_cropId_key" ON "StorageCropCompatibility"("storageTypeId", "cropId");

-- CreateIndex
CREATE INDEX "StoragePrice_facilityId_idx" ON "StoragePrice"("facilityId");

-- CreateIndex
CREATE INDEX "StoragePrice_isActive_idx" ON "StoragePrice"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "StorageBooking_bookingNumber_key" ON "StorageBooking"("bookingNumber");

-- CreateIndex
CREATE INDEX "StorageBooking_farmerId_idx" ON "StorageBooking"("farmerId");

-- CreateIndex
CREATE INDEX "StorageBooking_facilityId_idx" ON "StorageBooking"("facilityId");

-- CreateIndex
CREATE INDEX "StorageBooking_status_idx" ON "StorageBooking"("status");

-- CreateIndex
CREATE INDEX "StorageBooking_startDate_expectedEndDate_idx" ON "StorageBooking"("startDate", "expectedEndDate");

-- CreateIndex
CREATE UNIQUE INDEX "ProduceLot_lotNumber_key" ON "ProduceLot"("lotNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ProduceLot_bookingId_key" ON "ProduceLot"("bookingId");

-- CreateIndex
CREATE INDEX "ProduceLot_farmerId_idx" ON "ProduceLot"("farmerId");

-- CreateIndex
CREATE INDEX "ProduceLot_cropId_idx" ON "ProduceLot"("cropId");

-- CreateIndex
CREATE INDEX "ProduceLot_status_idx" ON "ProduceLot"("status");

-- CreateIndex
CREATE INDEX "ProduceLot_facilityId_idx" ON "ProduceLot"("facilityId");

-- CreateIndex
CREATE INDEX "ProduceLot_lotNumber_idx" ON "ProduceLot"("lotNumber");

-- CreateIndex
CREATE INDEX "LotMovement_lotId_idx" ON "LotMovement"("lotId");

-- CreateIndex
CREATE INDEX "LotMovement_createdAt_idx" ON "LotMovement"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "LotListing_lotId_key" ON "LotListing"("lotId");

-- CreateIndex
CREATE INDEX "LotListing_farmerId_idx" ON "LotListing"("farmerId");

-- CreateIndex
CREATE INDEX "LotListing_status_idx" ON "LotListing"("status");

-- CreateIndex
CREATE INDEX "LotListing_pricePerKg_idx" ON "LotListing"("pricePerKg");

-- CreateIndex
CREATE INDEX "LotOffer_buyerId_idx" ON "LotOffer"("buyerId");

-- CreateIndex
CREATE INDEX "LotOffer_listingId_idx" ON "LotOffer"("listingId");

-- CreateIndex
CREATE INDEX "LotOffer_status_idx" ON "LotOffer"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");

-- CreateIndex
CREATE INDEX "Order_buyerId_idx" ON "Order"("buyerId");

-- CreateIndex
CREATE INDEX "Order_farmerId_idx" ON "Order"("farmerId");

-- CreateIndex
CREATE INDEX "Order_status_idx" ON "Order"("status");

-- CreateIndex
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt");

-- CreateIndex
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");

-- CreateIndex
CREATE INDEX "OrderItem_lotId_idx" ON "OrderItem"("lotId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_paymentNumber_key" ON "Payment"("paymentNumber");

-- CreateIndex
CREATE INDEX "Payment_userId_idx" ON "Payment"("userId");

-- CreateIndex
CREATE INDEX "Payment_orderId_idx" ON "Payment"("orderId");

-- CreateIndex
CREATE INDEX "Payment_status_idx" ON "Payment"("status");

-- CreateIndex
CREATE INDEX "Payment_providerPaymentId_idx" ON "Payment"("providerPaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "Transporter_userId_key" ON "Transporter"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Transporter_transporterCode_key" ON "Transporter"("transporterCode");

-- CreateIndex
CREATE UNIQUE INDEX "TransportVehicle_vehicleNumber_key" ON "TransportVehicle"("vehicleNumber");

-- CreateIndex
CREATE INDEX "TransportVehicle_transporterId_idx" ON "TransportVehicle"("transporterId");

-- CreateIndex
CREATE INDEX "TransportVehicle_isActive_idx" ON "TransportVehicle"("isActive");

-- CreateIndex
CREATE INDEX "TransportBooking_transporterId_idx" ON "TransportBooking"("transporterId");

-- CreateIndex
CREATE INDEX "TransportBooking_vehicleId_idx" ON "TransportBooking"("vehicleId");

-- CreateIndex
CREATE INDEX "TransportBooking_orderId_idx" ON "TransportBooking"("orderId");

-- CreateIndex
CREATE INDEX "TransportBooking_status_idx" ON "TransportBooking"("status");

-- CreateIndex
CREATE UNIQUE INDEX "SensorDevice_deviceId_key" ON "SensorDevice"("deviceId");

-- CreateIndex
CREATE INDEX "SensorDevice_facilityId_idx" ON "SensorDevice"("facilityId");

-- CreateIndex
CREATE INDEX "SensorDevice_chamberId_idx" ON "SensorDevice"("chamberId");

-- CreateIndex
CREATE INDEX "SensorReading_deviceId_idx" ON "SensorReading"("deviceId");

-- CreateIndex
CREATE INDEX "SensorReading_recordedAt_idx" ON "SensorReading"("recordedAt");

-- CreateIndex
CREATE INDEX "StorageAlert_deviceId_idx" ON "StorageAlert"("deviceId");

-- CreateIndex
CREATE INDEX "StorageAlert_status_idx" ON "StorageAlert"("status");

-- CreateIndex
CREATE INDEX "StorageAlert_severity_idx" ON "StorageAlert"("severity");

-- CreateIndex
CREATE INDEX "MarketPrice_cropId_idx" ON "MarketPrice"("cropId");

-- CreateIndex
CREATE INDEX "MarketPrice_varietyId_idx" ON "MarketPrice"("varietyId");

-- CreateIndex
CREATE INDEX "MarketPrice_marketName_idx" ON "MarketPrice"("marketName");

-- CreateIndex
CREATE INDEX "MarketPrice_priceDate_idx" ON "MarketPrice"("priceDate");

-- CreateIndex
CREATE INDEX "Notification_userId_idx" ON "Notification"("userId");

-- CreateIndex
CREATE INDEX "Notification_isRead_idx" ON "Notification"("isRead");

-- CreateIndex
CREATE INDEX "Notification_createdAt_idx" ON "Notification"("createdAt");

-- CreateIndex
CREATE INDEX "Review_userId_idx" ON "Review"("userId");

-- CreateIndex
CREATE INDEX "Review_facilityId_idx" ON "Review"("facilityId");

-- CreateIndex
CREATE INDEX "Dispute_orderId_idx" ON "Dispute"("orderId");

-- CreateIndex
CREATE INDEX "Dispute_openedById_idx" ON "Dispute"("openedById");

-- CreateIndex
CREATE INDEX "Dispute_status_idx" ON "Dispute"("status");

-- CreateIndex
CREATE INDEX "Document_userId_idx" ON "Document"("userId");

-- CreateIndex
CREATE INDEX "Document_type_idx" ON "Document"("type");

-- CreateIndex
CREATE INDEX "Document_verificationStatus_idx" ON "Document"("verificationStatus");

-- CreateIndex
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");

-- CreateIndex
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "FarmerProfile" ADD CONSTRAINT "FarmerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuyerProfile" ADD CONSTRAINT "BuyerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageOwner" ADD CONSTRAINT "StorageOwner_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FPOMembership" ADD CONSTRAINT "FPOMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FPOMembership" ADD CONSTRAINT "FPOMembership_fpoId_fkey" FOREIGN KEY ("fpoId") REFERENCES "FPO"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Farm" ADD CONSTRAINT "Farm_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmPlot" ADD CONSTRAINT "FarmPlot_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CropVariety" ADD CONSTRAINT "CropVariety_cropId_fkey" FOREIGN KEY ("cropId") REFERENCES "Crop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageFacility" ADD CONSTRAINT "StorageFacility_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "StorageOwner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageFacility" ADD CONSTRAINT "StorageFacility_storageTypeId_fkey" FOREIGN KEY ("storageTypeId") REFERENCES "StorageType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageChamber" ADD CONSTRAINT "StorageChamber_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "StorageFacility"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageFacilityFeature" ADD CONSTRAINT "StorageFacilityFeature_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "StorageFacility"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageFacilityFeature" ADD CONSTRAINT "StorageFacilityFeature_featureId_fkey" FOREIGN KEY ("featureId") REFERENCES "StorageFeature"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageCropCompatibility" ADD CONSTRAINT "StorageCropCompatibility_storageTypeId_fkey" FOREIGN KEY ("storageTypeId") REFERENCES "StorageType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageCropCompatibility" ADD CONSTRAINT "StorageCropCompatibility_cropId_fkey" FOREIGN KEY ("cropId") REFERENCES "Crop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoragePrice" ADD CONSTRAINT "StoragePrice_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "StorageFacility"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageBooking" ADD CONSTRAINT "StorageBooking_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageBooking" ADD CONSTRAINT "StorageBooking_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "StorageFacility"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageBooking" ADD CONSTRAINT "StorageBooking_chamberId_fkey" FOREIGN KEY ("chamberId") REFERENCES "StorageChamber"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageBooking" ADD CONSTRAINT "StorageBooking_cropId_fkey" FOREIGN KEY ("cropId") REFERENCES "Crop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageBooking" ADD CONSTRAINT "StorageBooking_varietyId_fkey" FOREIGN KEY ("varietyId") REFERENCES "CropVariety"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProduceLot" ADD CONSTRAINT "ProduceLot_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProduceLot" ADD CONSTRAINT "ProduceLot_cropId_fkey" FOREIGN KEY ("cropId") REFERENCES "Crop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProduceLot" ADD CONSTRAINT "ProduceLot_varietyId_fkey" FOREIGN KEY ("varietyId") REFERENCES "CropVariety"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProduceLot" ADD CONSTRAINT "ProduceLot_gradeId_fkey" FOREIGN KEY ("gradeId") REFERENCES "Grade"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProduceLot" ADD CONSTRAINT "ProduceLot_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProduceLot" ADD CONSTRAINT "ProduceLot_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "StorageFacility"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProduceLot" ADD CONSTRAINT "ProduceLot_chamberId_fkey" FOREIGN KEY ("chamberId") REFERENCES "StorageChamber"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProduceLot" ADD CONSTRAINT "ProduceLot_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "StorageBooking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LotMovement" ADD CONSTRAINT "LotMovement_lotId_fkey" FOREIGN KEY ("lotId") REFERENCES "ProduceLot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LotListing" ADD CONSTRAINT "LotListing_lotId_fkey" FOREIGN KEY ("lotId") REFERENCES "ProduceLot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LotListing" ADD CONSTRAINT "LotListing_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LotOffer" ADD CONSTRAINT "LotOffer_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "LotListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LotOffer" ADD CONSTRAINT "LotOffer_lotId_fkey" FOREIGN KEY ("lotId") REFERENCES "ProduceLot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LotOffer" ADD CONSTRAINT "LotOffer_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_lotId_fkey" FOREIGN KEY ("lotId") REFERENCES "ProduceLot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transporter" ADD CONSTRAINT "Transporter_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportVehicle" ADD CONSTRAINT "TransportVehicle_transporterId_fkey" FOREIGN KEY ("transporterId") REFERENCES "Transporter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_transporterId_fkey" FOREIGN KEY ("transporterId") REFERENCES "Transporter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "TransportVehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SensorDevice" ADD CONSTRAINT "SensorDevice_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "StorageFacility"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SensorDevice" ADD CONSTRAINT "SensorDevice_chamberId_fkey" FOREIGN KEY ("chamberId") REFERENCES "StorageChamber"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SensorReading" ADD CONSTRAINT "SensorReading_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "SensorDevice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageAlert" ADD CONSTRAINT "StorageAlert_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "SensorDevice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketPrice" ADD CONSTRAINT "MarketPrice_cropId_fkey" FOREIGN KEY ("cropId") REFERENCES "Crop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarketPrice" ADD CONSTRAINT "MarketPrice_varietyId_fkey" FOREIGN KEY ("varietyId") REFERENCES "CropVariety"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "StorageFacility"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispute" ADD CONSTRAINT "Dispute_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispute" ADD CONSTRAINT "Dispute_openedById_fkey" FOREIGN KEY ("openedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
