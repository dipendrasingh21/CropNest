import type {
  CreateReviewRequest,
  ReviewDetailDto,
  ReviewListResponse,
  ReviewQueryParams,
  ReviewSummaryDto,
  UpdateReviewRequest,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { notificationService } from "../notifications/notification.service";
import { reviewRepository } from "./review.repository";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function mapReviewSummary(
  review: NonNullable<Awaited<ReturnType<typeof reviewRepository.findReviewById>>>,
): ReviewSummaryDto {
  return {
    id: review.id,
    userId: review.userId,
    reviewerName: review.user?.name,
    facilityId: review.facilityId,
    facilityName: review.facility?.name,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
  };
}

function mapReviewDetail(
  review: NonNullable<Awaited<ReturnType<typeof reviewRepository.findReviewById>>>,
): ReviewDetailDto {
  const summary = mapReviewSummary(review);
  return {
    ...summary,
    facility: review.facility
      ? {
          id: review.facility.id,
          name: review.facility.name,
          address: review.facility.address,
          district: review.facility.district,
          state: review.facility.state,
          ownerId: review.facility.ownerId,
        }
      : null,
  };
}

// In-flight concurrency lock to prevent duplicate review submissions on the same facility
const inFlightReviews = new Map<string, Promise<ReviewDetailDto>>();

export const reviewService = {
  async createReview(userId: string, input: CreateReviewRequest): Promise<ReviewDetailDto> {
    const lockKey = `review:${userId}:${input.facilityId}`;
    const existingInFlight = inFlightReviews.get(lockKey);
    if (existingInFlight) {
      return await existingInFlight;
    }

    const promise = (async () => {
      // Validate rating range
      if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
        throw new AppError("Rating must be an integer between 1 and 5", {
          code: "BAD_REQUEST",
          statusCode: 400,
        });
      }

      // 1. Verify facility exists
      const facility = await reviewRepository.findFacility(input.facilityId);
      if (!facility) {
        throw notFound("Storage facility");
      }

      // 2. Prevent facility owner from reviewing their own facility
      if (facility.owner?.userId === userId || facility.ownerId === userId) {
        throw new AppError("You cannot review your own storage facility", {
          code: "FORBIDDEN",
          statusCode: 403,
        });
      }

      // 3. Verify user has an eligible (CONFIRMED, ACTIVE, or COMPLETED) booking
      const eligibleBooking = await reviewRepository.findEligibleBooking(userId, input.facilityId);
      if (!eligibleBooking) {
        throw new AppError(
          "You are only eligible to review facilities where you have a confirmed, active, or completed booking",
          {
            code: "REVIEW_NOT_ELIGIBLE",
            statusCode: 403,
          },
        );
      }

      // 4. Duplicate protection: only one review per user per facility
      const existingReview = await reviewRepository.findUserFacilityReview(
        userId,
        input.facilityId,
      );
      if (existingReview) {
        throw new AppError(
          "You have already reviewed this facility. You can update your existing review instead.",
          {
            code: "REVIEW_ALREADY_EXISTS",
            statusCode: 409,
          },
        );
      }

      // 5. Create review and recalculate facility aggregate rating in a transaction
      const review = await prisma.$transaction(async (tx) => {
        const created = await reviewRepository.createReview(
          {
            user: { connect: { id: userId } },
            facility: { connect: { id: input.facilityId } },
            rating: input.rating,
            comment: input.comment,
          },
          tx,
        );

        await reviewRepository.recalculateFacilityRating(input.facilityId, tx);
        return created;
      });

      // 6. Notify facility owner of new review
      if (facility.owner?.userId) {
        try {
          await notificationService.createNotification({
            userId: facility.owner.userId,
            type: "STORAGE",
            title: "New Facility Review",
            message: `A new ${input.rating}-star review was posted for ${facility.name}.`,
            data: {
              facilityId: facility.id,
              facilityName: facility.name,
              rating: input.rating,
              reviewId: review.id,
            },
          });
        } catch (error) {
          console.error("Failed to send review notification to storage owner:", error);
        }
      }

      return mapReviewDetail(review);
    })();

    inFlightReviews.set(lockKey, promise);
    try {
      return await promise;
    } finally {
      inFlightReviews.delete(lockKey);
    }
  },

  async getReview(reviewId: string): Promise<ReviewDetailDto> {
    const review = await reviewRepository.findReviewById(reviewId);
    if (!review) {
      throw notFound("Review");
    }
    return mapReviewDetail(review);
  },

  async listFacilityReviews(
    facilityId: string,
    params: ReviewQueryParams,
  ): Promise<ReviewListResponse> {
    const facility = await reviewRepository.findFacility(facilityId);
    if (!facility) {
      throw notFound("Storage facility");
    }

    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));

    const [items, total] = await reviewRepository.listFacilityReviews(facilityId, {
      page,
      pageSize,
    });

    const averageRating = facility.rating ? Number(facility.rating) : null;

    return {
      items: items.map((r) => mapReviewSummary(r)),
      total,
      page,
      pageSize,
      averageRating,
    };
  },

  async listMyReviews(userId: string, params: ReviewQueryParams): Promise<ReviewListResponse> {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));

    const [items, total] = await reviewRepository.listUserReviews(userId, {
      page,
      pageSize,
    });

    return {
      items: items.map((r) => mapReviewSummary(r)),
      total,
      page,
      pageSize,
    };
  },

  async updateReview(
    userId: string,
    reviewId: string,
    input: UpdateReviewRequest,
  ): Promise<ReviewDetailDto> {
    const review = await reviewRepository.findReviewById(reviewId);
    if (!review) {
      throw notFound("Review");
    }

    // IDOR protection: only the author can edit
    if (review.userId !== userId) {
      throw new AppError("You are not authorized to edit this review", {
        code: "FORBIDDEN",
        statusCode: 403,
      });
    }

    if (
      input.rating !== undefined &&
      (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5)
    ) {
      throw new AppError("Rating must be an integer between 1 and 5", {
        code: "BAD_REQUEST",
        statusCode: 400,
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await reviewRepository.updateReview(
        reviewId,
        {
          ...(input.rating !== undefined ? { rating: input.rating } : {}),
          ...(input.comment !== undefined ? { comment: input.comment } : {}),
        },
        tx,
      );

      if (result.facilityId) {
        await reviewRepository.recalculateFacilityRating(result.facilityId, tx);
      }

      return result;
    });

    return mapReviewDetail(updated);
  },

  async deleteReview(
    userId: string,
    userRole: string,
    reviewId: string,
  ): Promise<{ message: string }> {
    const review = await reviewRepository.findReviewById(reviewId);
    if (!review) {
      throw notFound("Review");
    }

    // Authorization: only the author or ADMIN can delete
    const isAuthor = review.userId === userId;
    const isAdmin = userRole === "ADMIN" || userRole === "SUPER_ADMIN";

    if (!isAuthor && !isAdmin) {
      throw new AppError("You are not authorized to delete this review", {
        code: "FORBIDDEN",
        statusCode: 403,
      });
    }

    const facilityId = review.facilityId;

    await prisma.$transaction(async (tx) => {
      await reviewRepository.deleteReview(reviewId, tx);

      if (facilityId) {
        await reviewRepository.recalculateFacilityRating(facilityId, tx);
      }
    });

    return { message: "Review deleted successfully" };
  },
};
