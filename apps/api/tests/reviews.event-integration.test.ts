import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { reviewService } from "../src/modules/reviews/review.service";

describe("Reviews & Ratings - Notification Event Integration", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const farmerUserId = `rev-event-farmer-${suffix}`;
  const ownerUserId = `rev-event-owner-${suffix}`;

  const storageOwnerProfileId = `rev-event-owner-profile-${suffix}`;
  const storageTypeId = `rev-event-storage-type-${suffix}`;
  const facilityId = `rev-event-facility-${suffix}`;
  const chamberId = `rev-event-chamber-${suffix}`;
  const cropId = `rev-event-crop-${suffix}`;
  const bookingId = `rev-event-bk-${suffix}`;

  beforeAll(async () => {
    // 1. Users
    await prisma.user.createMany({
      data: [
        { id: farmerUserId, name: "Event Farmer Anand", role: "FARMER" },
        { id: ownerUserId, name: "Event Storage Owner", role: "STORAGE_OWNER" },
      ],
    });

    // 2. Profiles
    await prisma.storageOwner.create({
      data: { id: storageOwnerProfileId, userId: ownerUserId },
    });
    await prisma.farmerProfile.create({
      data: { id: farmerUserId, userId: farmerUserId },
    });

    // 3. Storage Type & Facility
    await prisma.storageType.create({
      data: {
        id: storageTypeId,
        name: `Cold Storage Type ${suffix}`,
        slug: `cet-${suffix}`.toLowerCase(),
      },
    });

    await prisma.storageFacility.create({
      data: {
        id: facilityId,
        ownerId: storageOwnerProfileId,
        name: `Highland Cold Store ${suffix}`,
        address: "Valley Highway Road",
        district: "Shimla",
        state: "Himachal Pradesh",
        totalCapacityKg: 10000,
        availableCapacityKg: 10000,
        storageTypeId,
        status: "ACTIVE",
        rating: null,
        reviewCount: 0,
      },
    });

    await prisma.storageChamber.create({
      data: {
        id: chamberId,
        facilityId,
        name: "Chamber 101",
        capacityKg: 5000,
      },
    });

    // 4. Crop & Eligible Booking
    await prisma.crop.create({
      data: { id: cropId, name: `Cherries ${suffix}`, slug: `cherries-${suffix}` },
    });

    await prisma.storageBooking.create({
      data: {
        id: bookingId,
        bookingNumber: `BK-CH-${suffix}`,
        farmerId: farmerUserId,
        facilityId,
        chamberId,
        cropId,
        startDate: new Date(),
        expectedEndDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        quantityKg: 200,
        status: "CONFIRMED",
        totalCost: 800,
      },
    });
  });

  afterAll(async () => {
    // Cleanup
    await prisma.review.deleteMany({ where: { facilityId } });
    await prisma.notification.deleteMany({
      where: { userId: { in: [farmerUserId, ownerUserId] } },
    });
    await prisma.storageBooking.deleteMany({ where: { id: bookingId } });
    await prisma.crop.deleteMany({ where: { id: cropId } });
    await prisma.storageChamber.deleteMany({ where: { id: chamberId } });
    await prisma.storageFacility.deleteMany({ where: { id: facilityId } });
    await prisma.storageType.deleteMany({ where: { id: storageTypeId } });
    await prisma.storageOwner.deleteMany({ where: { id: storageOwnerProfileId } });
    await prisma.farmerProfile.deleteMany({ where: { id: farmerUserId } });
    await prisma.user.deleteMany({
      where: { id: { in: [farmerUserId, ownerUserId] } },
    });
  });

  it("triggers an in-app STORAGE notification to the facility owner upon review creation", async () => {
    const review = await reviewService.createReview(farmerUserId, {
      facilityId,
      rating: 5,
      comment: "Top notch cold chain preservation. Cherries stayed crisp!",
    });

    expect(review.id).toBeDefined();

    // Check notification delivered to facility owner
    const ownerNotification = await prisma.notification.findFirst({
      where: {
        userId: ownerUserId,
        type: "STORAGE",
      },
    });

    expect(ownerNotification).not.toBeNull();
    expect(ownerNotification?.title).toBe("New Facility Review");
    expect(ownerNotification?.message).toContain("Highland Cold Store");
    expect(ownerNotification?.message).toContain("5-star");

    const data = ownerNotification?.data as {
      facilityId?: string;
      reviewId?: string;
      rating?: number;
    };
    expect(data?.facilityId).toBe(facilityId);
    expect(data?.reviewId).toBe(review.id);
    expect(data?.rating).toBe(5);

    // Verify reviewer themselves did not receive self-notification
    const reviewerNotification = await prisma.notification.findFirst({
      where: {
        userId: farmerUserId,
        type: "STORAGE",
      },
    });
    expect(reviewerNotification).toBeNull();
  });
});
