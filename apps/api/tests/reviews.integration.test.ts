import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { reviewService } from "../src/modules/reviews/review.service";

describe("Reviews & Ratings Engine - PostgreSQL Integration", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const farmerUserId = `rev-farmer-${suffix}`;
  const farmer2UserId = `rev-farmer2-${suffix}`;
  const unbookedFarmerUserId = `rev-nobooking-${suffix}`;
  const ownerUserId = `rev-owner-${suffix}`;
  const adminUserId = `rev-admin-${suffix}`;

  const storageOwnerProfileId = `rev-owner-profile-${suffix}`;
  const storageTypeId = `rev-storage-type-${suffix}`;
  const facilityId = `rev-facility-${suffix}`;
  const chamberId = `rev-chamber-${suffix}`;
  const cropId = `rev-crop-${suffix}`;

  const bookingId1 = `rev-bk-1-${suffix}`;
  const bookingId2 = `rev-bk-2-${suffix}`;
  const cancelledBookingId = `rev-bk-cancelled-${suffix}`;

  let createdReviewId: string;
  let createdReview2Id: string;

  beforeAll(async () => {
    // 1. Users
    await prisma.user.createMany({
      data: [
        { id: farmerUserId, name: "Reviewer Farmer One", role: "FARMER" },
        { id: farmer2UserId, name: "Reviewer Farmer Two", role: "FARMER" },
        { id: unbookedFarmerUserId, name: "Unbooked Farmer", role: "FARMER" },
        { id: ownerUserId, name: "Facility Owner", role: "STORAGE_OWNER" },
        { id: adminUserId, name: "Admin User", role: "ADMIN" },
      ],
    });

    // 2. Profiles
    await prisma.storageOwner.create({
      data: { id: storageOwnerProfileId, userId: ownerUserId },
    });
    await prisma.farmerProfile.createMany({
      data: [
        { id: farmerUserId, userId: farmerUserId },
        { id: farmer2UserId, userId: farmer2UserId },
        { id: unbookedFarmerUserId, userId: unbookedFarmerUserId },
      ],
    });

    // 3. Storage Type & Facility
    await prisma.storageType.create({
      data: {
        id: storageTypeId,
        name: `Cold Storage Type ${suffix}`,
        slug: `cst-${suffix}`.toLowerCase(),
      },
    });

    await prisma.storageFacility.create({
      data: {
        id: facilityId,
        ownerId: storageOwnerProfileId,
        name: `Sunrise Cold Store ${suffix}`,
        address: "Industrial Area Gate 3",
        district: "Nashik",
        state: "Maharashtra",
        totalCapacityKg: 50000,
        availableCapacityKg: 50000,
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
        name: "Chamber A",
        capacityKg: 25000,
      },
    });

    // 4. Crop
    await prisma.crop.create({
      data: { id: cropId, name: `Apples ${suffix}`, slug: `apples-${suffix}` },
    });

    // 5. Bookings
    const today = new Date();
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Eligible booking for farmer 1 (CONFIRMED)
    await prisma.storageBooking.create({
      data: {
        id: bookingId1,
        bookingNumber: `BK1-${suffix}`,
        farmerId: farmerUserId,
        facilityId,
        chamberId,
        cropId,
        startDate: today,
        expectedEndDate: nextWeek,
        quantityKg: 500,
        status: "CONFIRMED",
        totalCost: 1500,
      },
    });

    // Eligible booking for farmer 2 (COMPLETED)
    await prisma.storageBooking.create({
      data: {
        id: bookingId2,
        bookingNumber: `BK2-${suffix}`,
        farmerId: farmer2UserId,
        facilityId,
        chamberId,
        cropId,
        startDate: today,
        expectedEndDate: nextWeek,
        quantityKg: 500,
        status: "COMPLETED",
        totalCost: 1500,
      },
    });

    // Non-qualifying booking for unbooked farmer (CANCELLED)
    await prisma.storageBooking.create({
      data: {
        id: cancelledBookingId,
        bookingNumber: `BKC-${suffix}`,
        farmerId: unbookedFarmerUserId,
        facilityId,
        chamberId,
        cropId,
        startDate: today,
        expectedEndDate: nextWeek,
        quantityKg: 500,
        status: "CANCELLED",
        totalCost: 1500,
      },
    });
  });

  afterAll(async () => {
    // Cleanup in reverse dependency order
    await prisma.review.deleteMany({ where: { facilityId } });
    await prisma.notification.deleteMany({
      where: {
        userId: { in: [farmerUserId, farmer2UserId, ownerUserId, adminUserId] },
      },
    });
    await prisma.storageBooking.deleteMany({
      where: { id: { in: [bookingId1, bookingId2, cancelledBookingId] } },
    });
    await prisma.crop.deleteMany({ where: { id: cropId } });
    await prisma.storageChamber.deleteMany({ where: { id: chamberId } });
    await prisma.storageFacility.deleteMany({ where: { id: facilityId } });
    await prisma.storageType.deleteMany({ where: { id: storageTypeId } });
    await prisma.storageOwner.deleteMany({ where: { id: storageOwnerProfileId } });
    await prisma.farmerProfile.deleteMany({
      where: { id: { in: [farmerUserId, farmer2UserId, unbookedFarmerUserId] } },
    });
    await prisma.user.deleteMany({
      where: {
        id: {
          in: [farmerUserId, farmer2UserId, unbookedFarmerUserId, ownerUserId, adminUserId],
        },
      },
    });
  });

  it("1. Rejects facility owner self-review with 403", async () => {
    await expect(
      reviewService.createReview(ownerUserId, {
        facilityId,
        rating: 5,
        comment: "Best cold store in town!",
      }),
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "You cannot review your own storage facility",
    });
  });

  it("2. Rejects farmer without qualifying booking with 403", async () => {
    await expect(
      reviewService.createReview(unbookedFarmerUserId, {
        facilityId,
        rating: 4,
        comment: "Trying to review with only cancelled booking",
      }),
    ).rejects.toMatchObject({
      statusCode: 403,
      message:
        "You are only eligible to review facilities where you have a confirmed, active, or completed booking",
    });
  });

  it("3. Successfully creates review for eligible farmer and updates facility rating", async () => {
    const review = await reviewService.createReview(farmerUserId, {
      facilityId,
      rating: 5,
      comment: "Outstanding temperature control and very clean chambers.",
    });

    expect(review.id).toBeDefined();
    expect(review.rating).toBe(5);
    expect(review.facilityId).toBe(facilityId);
    expect(review.reviewerName).toBe("Reviewer Farmer One");
    createdReviewId = review.id;

    // Verify facility rating and reviewCount in DB
    const facility = await prisma.storageFacility.findUnique({
      where: { id: facilityId },
    });
    expect(facility?.reviewCount).toBe(1);
    expect(Number(facility?.rating)).toBe(5.0);
  });

  it("4. Rejects duplicate review from same user with 409", async () => {
    await expect(
      reviewService.createReview(farmerUserId, {
        facilityId,
        rating: 4,
        comment: "Trying to post a second review",
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it("5. Allows second eligible farmer to review and recalculates average rating", async () => {
    const review2 = await reviewService.createReview(farmer2UserId, {
      facilityId,
      rating: 3,
      comment: "Good overall, but loading took slightly longer than expected.",
    });

    expect(review2.id).toBeDefined();
    expect(review2.rating).toBe(3);
    createdReview2Id = review2.id;

    // Verify facility average rating: (5 + 3) / 2 = 4.0
    const facility = await prisma.storageFacility.findUnique({
      where: { id: facilityId },
    });
    expect(facility?.reviewCount).toBe(2);
    expect(Number(facility?.rating)).toBe(4.0);
  });

  it("6. Retrieves facility reviews with pagination and correct average rating", async () => {
    const response = await reviewService.listFacilityReviews(facilityId, {
      page: 1,
      pageSize: 10,
    });

    expect(response.total).toBe(2);
    expect(response.items.length).toBe(2);
    expect(response.averageRating).toBe(4.0);
  });

  it("7. Retrieves user reviews via listMyReviews", async () => {
    const response = await reviewService.listMyReviews(farmerUserId, {
      page: 1,
      pageSize: 10,
    });

    expect(response.total).toBe(1);
    expect(response.items[0]?.id).toBe(createdReviewId);
    expect(response.items[0]?.rating).toBe(5);
  });

  it("8. Retrieves review details by ID", async () => {
    const detail = await reviewService.getReview(createdReviewId);

    expect(detail.id).toBe(createdReviewId);
    expect(detail.facilityId).toBe(facilityId);
    expect(detail.facility?.name).toContain("Sunrise Cold Store");
  });

  it("9. Rejects unauthorized update attempts (IDOR guard) with 403", async () => {
    await expect(
      reviewService.updateReview(farmer2UserId, createdReviewId, {
        rating: 1,
        comment: "Malicious update attempt",
      }),
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "You are not authorized to edit this review",
    });
  });

  it("10. Allows author to update rating and recalculates facility rating", async () => {
    // Farmer 1 updates rating from 5 to 4: new average (4 + 3) / 2 = 3.5
    const updated = await reviewService.updateReview(farmerUserId, createdReviewId, {
      rating: 4,
      comment: "Updated: Great chambers, slightly high demand during peak season.",
    });

    expect(updated.rating).toBe(4);
    expect(updated.comment).toContain("Updated:");

    const facility = await prisma.storageFacility.findUnique({
      where: { id: facilityId },
    });
    expect(facility?.reviewCount).toBe(2);
    expect(Number(facility?.rating)).toBe(3.5);
  });

  it("11. Rejects unauthorized delete attempts with 403", async () => {
    await expect(
      reviewService.deleteReview(farmer2UserId, "FARMER", createdReviewId),
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "You are not authorized to delete this review",
    });
  });

  it("12. Allows author to delete review and recalculates facility rating", async () => {
    // Farmer 1 deletes review: remaining review rating is 3, count 1
    const result = await reviewService.deleteReview(farmerUserId, "FARMER", createdReviewId);
    expect(result).toEqual({ message: "Review deleted successfully" });

    const facility = await prisma.storageFacility.findUnique({
      where: { id: facilityId },
    });
    expect(facility?.reviewCount).toBe(1);
    expect(Number(facility?.rating)).toBe(3.0);
  });

  it("13. Allows ADMIN to delete review and resets facility rating to null when count reaches 0", async () => {
    // Admin deletes farmer 2's review
    const result = await reviewService.deleteReview(adminUserId, "ADMIN", createdReview2Id);
    expect(result).toEqual({ message: "Review deleted successfully" });

    const facility = await prisma.storageFacility.findUnique({
      where: { id: facilityId },
    });
    expect(facility?.reviewCount).toBe(0);
    expect(facility?.rating).toBeNull();
  });
});
