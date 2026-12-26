jest.mock("../src/modules/reviews/review.repository", () => ({
  reviewRepository: {
    findFacility: jest.fn(),
    findEligibleBooking: jest.fn(),
    findUserFacilityReview: jest.fn(),
    createReview: jest.fn(),
    findReviewById: jest.fn(),
    listFacilityReviews: jest.fn(),
    listUserReviews: jest.fn(),
    updateReview: jest.fn(),
    deleteReview: jest.fn(),
    recalculateFacilityRating: jest.fn(),
  },
}));

jest.mock("../src/modules/notifications/notification.service", () => ({
  notificationService: {
    createNotification: jest.fn().mockResolvedValue({ id: "notif-1" }),
  },
}));

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    $transaction: jest.fn(async (cb: any) => {
      if (typeof cb === "function") {
        return cb({});
      }
      return Promise.all(cb);
    }),
  },
}));

import { reviewRepository } from "../src/modules/reviews/review.repository";
import { reviewService } from "../src/modules/reviews/review.service";
import { notificationService } from "../src/modules/notifications/notification.service";

describe("ReviewService (Unit Tests)", () => {
  const mockFacility = {
    id: "fac-123",
    name: "Agro Cold Warehouse",
    address: "Plot 10, Industrial Area",
    district: "Pune",
    state: "Maharashtra",
    ownerId: "owner-profile-1",
    owner: {
      id: "owner-profile-1",
      userId: "owner-user-1",
    },
    rating: 4.5,
    reviewCount: 2,
  };

  const mockReview = {
    id: "rev-1",
    userId: "farmer-user-1",
    facilityId: "fac-123",
    rating: 5,
    comment: "Excellent temperature management and prompt loading staff.",
    createdAt: new Date("2026-09-12T10:00:00Z"),
    user: { id: "farmer-user-1", name: "Ramesh Farmer" },
    facility: mockFacility,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createReview", () => {
    it("throws 400 if rating is less than 1 or greater than 5", async () => {
      await expect(
        reviewService.createReview("farmer-user-1", {
          facilityId: "fac-123",
          rating: 6,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Rating must be an integer between 1 and 5",
      });

      await expect(
        reviewService.createReview("farmer-user-1", {
          facilityId: "fac-123",
          rating: 0,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Rating must be an integer between 1 and 5",
      });
    });

    it("throws 404 if storage facility does not exist", async () => {
      (reviewRepository.findFacility as jest.Mock).mockResolvedValue(null);

      await expect(
        reviewService.createReview("farmer-user-1", {
          facilityId: "nonexistent-fac",
          rating: 5,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Storage facility not found",
      });
    });

    it("throws 403 if facility owner attempts to review their own facility", async () => {
      (reviewRepository.findFacility as jest.Mock).mockResolvedValue(mockFacility);

      await expect(
        reviewService.createReview("owner-user-1", {
          facilityId: "fac-123",
          rating: 5,
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You cannot review your own storage facility",
      });
    });

    it("throws 403 if user has no confirmed, active, or completed booking at facility", async () => {
      (reviewRepository.findFacility as jest.Mock).mockResolvedValue(mockFacility);
      (reviewRepository.findEligibleBooking as jest.Mock).mockResolvedValue(null);

      await expect(
        reviewService.createReview("farmer-user-1", {
          facilityId: "fac-123",
          rating: 5,
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        message:
          "You are only eligible to review facilities where you have a confirmed, active, or completed booking",
      });
    });

    it("throws 409 if user has already reviewed this facility", async () => {
      (reviewRepository.findFacility as jest.Mock).mockResolvedValue(mockFacility);
      (reviewRepository.findEligibleBooking as jest.Mock).mockResolvedValue({ id: "bk-1" });
      (reviewRepository.findUserFacilityReview as jest.Mock).mockResolvedValue(mockReview);

      await expect(
        reviewService.createReview("farmer-user-1", {
          facilityId: "fac-123",
          rating: 4,
        }),
      ).rejects.toMatchObject({
        statusCode: 409,
      });
    });

    it("creates review successfully, recalculates facility rating, and sends notification to facility owner", async () => {
      (reviewRepository.findFacility as jest.Mock).mockResolvedValue(mockFacility);
      (reviewRepository.findEligibleBooking as jest.Mock).mockResolvedValue({ id: "bk-1" });
      (reviewRepository.findUserFacilityReview as jest.Mock).mockResolvedValue(null);
      (reviewRepository.createReview as jest.Mock).mockResolvedValue(mockReview);
      (reviewRepository.recalculateFacilityRating as jest.Mock).mockResolvedValue({
        rating: 4.8,
        reviewCount: 3,
      });

      const result = await reviewService.createReview("farmer-user-1", {
        facilityId: "fac-123",
        rating: 5,
        comment: "Excellent temperature management and prompt loading staff.",
      });

      expect(reviewRepository.createReview).toHaveBeenCalledWith(
        {
          user: { connect: { id: "farmer-user-1" } },
          facility: { connect: { id: "fac-123" } },
          rating: 5,
          comment: "Excellent temperature management and prompt loading staff.",
        },
        expect.anything(),
      );

      expect(reviewRepository.recalculateFacilityRating).toHaveBeenCalledWith(
        "fac-123",
        expect.anything(),
      );

      expect(notificationService.createNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "owner-user-1",
          type: "STORAGE",
          title: "New Facility Review",
        }),
      );

      expect(result.id).toBe("rev-1");
      expect(result.rating).toBe(5);
      expect(result.reviewerName).toBe("Ramesh Farmer");
      expect(result.facility?.name).toBe("Agro Cold Warehouse");
    });
  });

  describe("listFacilityReviews", () => {
    it("throws 404 if facility not found", async () => {
      (reviewRepository.findFacility as jest.Mock).mockResolvedValue(null);

      await expect(
        reviewService.listFacilityReviews("nonexistent-fac", { page: 1, pageSize: 10 }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Storage facility not found",
      });
    });

    it("returns paginated reviews and average rating", async () => {
      (reviewRepository.findFacility as jest.Mock).mockResolvedValue(mockFacility);
      (reviewRepository.listFacilityReviews as jest.Mock).mockResolvedValue([[mockReview], 1]);

      const result = await reviewService.listFacilityReviews("fac-123", {
        page: 1,
        pageSize: 10,
      });

      expect(result.total).toBe(1);
      expect(result.items.length).toBe(1);
      expect(result.items[0]?.id).toBe("rev-1");
      expect(result.averageRating).toBe(4.5);
    });
  });

  describe("listMyReviews", () => {
    it("returns list of reviews authored by the user", async () => {
      (reviewRepository.listUserReviews as jest.Mock).mockResolvedValue([[mockReview], 1]);

      const result = await reviewService.listMyReviews("farmer-user-1", {
        page: 1,
        pageSize: 10,
      });

      expect(result.total).toBe(1);
      expect(result.items[0]?.userId).toBe("farmer-user-1");
    });
  });

  describe("getReview", () => {
    it("throws 404 if review does not exist", async () => {
      (reviewRepository.findReviewById as jest.Mock).mockResolvedValue(null);

      await expect(reviewService.getReview("nonexistent-rev")).rejects.toMatchObject({
        statusCode: 404,
        message: "Review not found",
      });
    });

    it("returns review detail dto when review exists", async () => {
      (reviewRepository.findReviewById as jest.Mock).mockResolvedValue(mockReview);

      const result = await reviewService.getReview("rev-1");
      expect(result.id).toBe("rev-1");
      expect(result.facilityId).toBe("fac-123");
    });
  });

  describe("updateReview", () => {
    it("throws 404 if review does not exist", async () => {
      (reviewRepository.findReviewById as jest.Mock).mockResolvedValue(null);

      await expect(
        reviewService.updateReview("farmer-user-1", "nonexistent-rev", { rating: 4 }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Review not found",
      });
    });

    it("throws 403 if non-author tries to update review", async () => {
      (reviewRepository.findReviewById as jest.Mock).mockResolvedValue(mockReview);

      await expect(
        reviewService.updateReview("other-user-999", "rev-1", { rating: 4 }),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to edit this review",
      });
    });

    it("throws 400 if updated rating is invalid", async () => {
      (reviewRepository.findReviewById as jest.Mock).mockResolvedValue(mockReview);

      await expect(
        reviewService.updateReview("farmer-user-1", "rev-1", { rating: 0 }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Rating must be an integer between 1 and 5",
      });
    });

    it("successfully updates review and recalculates rating", async () => {
      (reviewRepository.findReviewById as jest.Mock).mockResolvedValue(mockReview);
      (reviewRepository.updateReview as jest.Mock).mockResolvedValue({
        ...mockReview,
        rating: 4,
        comment: "Updated feedback",
      });
      (reviewRepository.recalculateFacilityRating as jest.Mock).mockResolvedValue({
        rating: 4.2,
        reviewCount: 2,
      });

      const result = await reviewService.updateReview("farmer-user-1", "rev-1", {
        rating: 4,
        comment: "Updated feedback",
      });

      expect(reviewRepository.updateReview).toHaveBeenCalledWith(
        "rev-1",
        {
          rating: 4,
          comment: "Updated feedback",
        },
        expect.anything(),
      );
      expect(reviewRepository.recalculateFacilityRating).toHaveBeenCalledWith(
        "fac-123",
        expect.anything(),
      );
      expect(result.rating).toBe(4);
    });
  });

  describe("deleteReview", () => {
    it("throws 404 if review does not exist", async () => {
      (reviewRepository.findReviewById as jest.Mock).mockResolvedValue(null);

      await expect(
        reviewService.deleteReview("farmer-user-1", "FARMER", "nonexistent-rev"),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Review not found",
      });
    });

    it("throws 403 if non-author, non-admin attempts to delete review", async () => {
      (reviewRepository.findReviewById as jest.Mock).mockResolvedValue(mockReview);

      await expect(
        reviewService.deleteReview("other-user-999", "FARMER", "rev-1"),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to delete this review",
      });
    });

    it("allows author to delete review and recalculates rating", async () => {
      (reviewRepository.findReviewById as jest.Mock).mockResolvedValue(mockReview);
      (reviewRepository.deleteReview as jest.Mock).mockResolvedValue(mockReview);
      (reviewRepository.recalculateFacilityRating as jest.Mock).mockResolvedValue({
        rating: 4.0,
        reviewCount: 1,
      });

      const result = await reviewService.deleteReview("farmer-user-1", "FARMER", "rev-1");

      expect(reviewRepository.deleteReview).toHaveBeenCalledWith("rev-1", expect.anything());
      expect(reviewRepository.recalculateFacilityRating).toHaveBeenCalledWith(
        "fac-123",
        expect.anything(),
      );
      expect(result).toEqual({ message: "Review deleted successfully" });
    });

    it("allows ADMIN to delete review and recalculates rating", async () => {
      (reviewRepository.findReviewById as jest.Mock).mockResolvedValue(mockReview);
      (reviewRepository.deleteReview as jest.Mock).mockResolvedValue(mockReview);
      (reviewRepository.recalculateFacilityRating as jest.Mock).mockResolvedValue({
        rating: 4.0,
        reviewCount: 1,
      });

      const result = await reviewService.deleteReview("admin-user-1", "ADMIN", "rev-1");

      expect(reviewRepository.deleteReview).toHaveBeenCalledWith("rev-1", expect.anything());
      expect(reviewRepository.recalculateFacilityRating).toHaveBeenCalledWith(
        "fac-123",
        expect.anything(),
      );
      expect(result).toEqual({ message: "Review deleted successfully" });
    });
  });
});
