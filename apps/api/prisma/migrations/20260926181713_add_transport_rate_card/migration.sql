-- CreateTable
CREATE TABLE "TransportRateCard" (
    "id" TEXT NOT NULL,
    "transporterId" TEXT,
    "vehicleType" TEXT NOT NULL,
    "baseFare" DECIMAL(10,2) NOT NULL,
    "ratePerKm" DECIMAL(10,2) NOT NULL,
    "perKgRate" DECIMAL(10,2) NOT NULL,
    "minCharge" DECIMAL(10,2) NOT NULL,
    "refrigeratedSurcharge" DECIMAL(10,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportRateCard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TransportRateCard_transporterId_vehicleType_isActive_idx" ON "TransportRateCard"("transporterId", "vehicleType", "isActive");

-- CreateIndex
CREATE INDEX "TransportRateCard_vehicleType_isActive_idx" ON "TransportRateCard"("vehicleType", "isActive");

-- CreateIndex
CREATE INDEX "TransportRateCard_effectiveFrom_effectiveUntil_idx" ON "TransportRateCard"("effectiveFrom", "effectiveUntil");

-- AddForeignKey
ALTER TABLE "TransportRateCard" ADD CONSTRAINT "TransportRateCard_transporterId_fkey" FOREIGN KEY ("transporterId") REFERENCES "Transporter"("id") ON DELETE SET NULL ON UPDATE CASCADE;
