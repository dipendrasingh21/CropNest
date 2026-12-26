-- CreateEnum
CREATE TYPE "FPOMembershipStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "FPOPayoutStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'PAID');

-- AlterTable
ALTER TABLE "FPOMembership" ADD COLUMN     "reviewedAt" TIMESTAMP(3),
ADD COLUMN     "reviewedById" TEXT,
ADD COLUMN     "status" "FPOMembershipStatus" NOT NULL DEFAULT 'PENDING';

-- CreateTable
CREATE TABLE "FPOPayout" (
    "id" TEXT NOT NULL,
    "fpoId" TEXT NOT NULL,
    "memberUserId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "paidById" TEXT,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "reason" TEXT NOT NULL,
    "status" "FPOPayoutStatus" NOT NULL DEFAULT 'PENDING',
    "reviewNote" TEXT,
    "paymentReference" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FPOPayout_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FPOPayout_fpoId_status_idx" ON "FPOPayout"("fpoId", "status");

-- CreateIndex
CREATE INDEX "FPOPayout_memberUserId_createdAt_idx" ON "FPOPayout"("memberUserId", "createdAt");

-- CreateIndex
CREATE INDEX "FPOMembership_status_idx" ON "FPOMembership"("status");

-- AddForeignKey
ALTER TABLE "FPOMembership" ADD CONSTRAINT "FPOMembership_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FPOPayout" ADD CONSTRAINT "FPOPayout_fpoId_fkey" FOREIGN KEY ("fpoId") REFERENCES "FPO"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FPOPayout" ADD CONSTRAINT "FPOPayout_memberUserId_fkey" FOREIGN KEY ("memberUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FPOPayout" ADD CONSTRAINT "FPOPayout_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FPOPayout" ADD CONSTRAINT "FPOPayout_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FPOPayout" ADD CONSTRAINT "FPOPayout_paidById_fkey" FOREIGN KEY ("paidById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
