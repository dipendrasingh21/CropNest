import path from "node:path";

import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { bookingService } from "../src/modules/bookings/booking.service";

describe("REAL DATABASE CONCURRENCY - double booking against cap=100", () => {
  it("accepts one of 80 kg and 40 kg concurrently, then rejects the other", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const ownerUserId = `concurrency-owner-user-${suffix}`;
    const farmerUserId = `concurrency-farmer-user-${suffix}`;
    const ownerId = `concurrency-owner-${suffix}`;
    const cropId = `concurrency-crop-${suffix}`;
    const storageTypeId = `concurrency-storage-type-${suffix}`;
    const facilityId = `concurrency-facility-${suffix}`;
    const chamberId = `concurrency-chamber-${suffix}`;
    const lotId = `concurrency-lot-${suffix}`;
    const secondLotId = `concurrency-lot-second-${suffix}`;
    const priceId = `concurrency-price-${suffix}`;
    const bookingIds: string[] = [];

    try {
      await prisma.user.createMany({
        data: [
          { id: ownerUserId, name: "Concurrency Storage Owner", role: "STORAGE_OWNER" },
          { id: farmerUserId, name: "Concurrency Farmer", role: "FARMER" },
        ],
      });
      await prisma.storageOwner.create({ data: { id: ownerId, userId: ownerUserId } });
      await prisma.crop.create({ data: { id: cropId, name: "Concurrency Crop", slug: cropId } });
      await prisma.storageType.create({
        data: { id: storageTypeId, name: "Concurrency Storage", slug: storageTypeId },
      });
      await prisma.storageFacility.create({
        data: {
          id: facilityId,
          ownerId,
          storageTypeId,
          name: "Concurrency Facility",
          address: "Test Address",
          district: "Test District",
          state: "Test State",
          totalCapacityKg: 100,
          availableCapacityKg: 100,
        },
      });
      await prisma.storageChamber.create({
        data: { id: chamberId, facilityId, name: "Concurrency Chamber", capacityKg: 100 },
      });
      await prisma.produceLot.create({
        data: {
          id: lotId,
          lotNumber: `CONCURRENCY-${suffix}`,
          farmerId: farmerUserId,
          cropId,
          originalQuantityKg: 200,
          currentQuantityKg: 200,
        },
      });
      await prisma.produceLot.create({
        data: {
          id: secondLotId,
          lotNumber: `CONCURRENCY-SECOND-${suffix}`,
          farmerId: farmerUserId,
          cropId,
          originalQuantityKg: 200,
          currentQuantityKg: 200,
        },
      });
      await prisma.storagePrice.create({
        data: {
          id: priceId,
          facilityId,
          unit: "PER_KG_PER_DAY",
          price: new Prisma.Decimal("0.50"),
          effectiveFrom: new Date(0),
        },
      });

      const startDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const endDate = new Date(Date.now() + 31 * 24 * 60 * 60 * 1000);
      const results = await Promise.allSettled([
        bookingService.createBooking(farmerUserId, {
          facilityId,
          chamberId,
          produceLotId: lotId,
          cropId,
          quantityKg: 80,
          startDate,
          endDate,
        }),
        bookingService.createBooking(farmerUserId, {
          facilityId,
          chamberId,
          produceLotId: secondLotId,
          cropId,
          quantityKg: 40,
          startDate,
          endDate,
        }),
      ]);

      const successfulBookings = results.filter((result) => result.status === "fulfilled");
      const capacityConflicts = results.filter(
        (result) =>
          result.status === "rejected" &&
          result.reason?.code === "CAPACITY_UNAVAILABLE" &&
          result.reason?.statusCode === 409,
      );

      expect(successfulBookings).toHaveLength(1);
      expect(capacityConflicts).toHaveLength(1);

      const bookings = await prisma.storageBooking.findMany({
        where: {
          facilityId,
          chamberId,
          startDate: { lt: endDate },
          expectedEndDate: { gt: startDate },
        },
        select: { id: true, quantityKg: true, status: true },
      });
      bookingIds.push(...bookings.map((booking) => booking.id));
      const finalReserved = bookings
        .filter((booking) => ["PENDING", "CONFIRMED", "ACTIVE"].includes(booking.status))
        .reduce((total, booking) => total.plus(booking.quantityKg), new Prisma.Decimal(0));

      expect(bookings).toHaveLength(1);
      expect(finalReserved.lte(100)).toBe(true);
    } finally {
      await prisma.storageBooking.deleteMany({ where: { facilityId } });
      await prisma.storageBooking.deleteMany({ where: { id: { in: bookingIds } } });
      await prisma.produceLot.deleteMany({ where: { id: lotId } });
      await prisma.produceLot.deleteMany({ where: { id: secondLotId } });
      await prisma.storagePrice.deleteMany({ where: { id: priceId } });
      await prisma.storageChamber.deleteMany({ where: { id: chamberId } });
      await prisma.storageFacility.deleteMany({ where: { id: facilityId } });
      await prisma.storageType.deleteMany({ where: { id: storageTypeId } });
      await prisma.crop.deleteMany({ where: { id: cropId } });
      await prisma.storageOwner.deleteMany({ where: { id: ownerId } });
      await prisma.user.deleteMany({ where: { id: { in: [ownerUserId, farmerUserId] } } });
    }
  });
});
