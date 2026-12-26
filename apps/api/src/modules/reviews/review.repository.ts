import { BookingStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

const reviewInclude = {
  user: {
    select: {
      id: true,
      name: true,
    },
  },
  facility: {
    select: {
      id: true,
      name: true,
      address: true,
      district: true,
      state: true,
      ownerId: true,
    },
  },
} as const;

export const reviewRepository = {
  async findFacility(facilityId: string, tx: Prisma.TransactionClient | typeof prisma = prisma) {
    return tx.storageFacility.findUnique({
      where: { id: facilityId },
      include: {
        owner: {
          select: {
            id: true,
            userId: true,
          },
        },
      },
    });
  },

  async findEligibleBooking(
    userId: string,
    facilityId: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.storageBooking.findFirst({
      where: {
        farmerId: userId,
        facilityId,
        status: {
          in: [BookingStatus.CONFIRMED, BookingStatus.ACTIVE, BookingStatus.COMPLETED],
        },
      },
    });
  },

  async findUserFacilityReview(
    userId: string,
    facilityId: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.review.findFirst({
      where: {
        userId,
        facilityId,
      },
      include: reviewInclude,
    });
  },

  async createReview(
    data: Prisma.ReviewCreateInput,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.review.create({
      data,
      include: reviewInclude,
    });
  },

  async findReviewById(id: string, tx: Prisma.TransactionClient | typeof prisma = prisma) {
    return tx.review.findUnique({
      where: { id },
      include: reviewInclude,
    });
  },

  async listFacilityReviews(facilityId: string, options: { page: number; pageSize: number }) {
    const skip = (options.page - 1) * options.pageSize;
    const take = options.pageSize;

    return prisma.$transaction([
      prisma.review.findMany({
        where: { facilityId },
        include: reviewInclude,
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.review.count({ where: { facilityId } }),
    ]);
  },

  async listUserReviews(userId: string, options: { page: number; pageSize: number }) {
    const skip = (options.page - 1) * options.pageSize;
    const take = options.pageSize;

    return prisma.$transaction([
      prisma.review.findMany({
        where: { userId },
        include: reviewInclude,
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.review.count({ where: { userId } }),
    ]);
  },

  async updateReview(
    id: string,
    data: Prisma.ReviewUpdateInput,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.review.update({
      where: { id },
      data,
      include: reviewInclude,
    });
  },

  async deleteReview(id: string, tx: Prisma.TransactionClient | typeof prisma = prisma) {
    return tx.review.delete({
      where: { id },
    });
  },

  async recalculateFacilityRating(
    facilityId: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    const stats = await tx.review.aggregate({
      where: { facilityId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    const avgRating =
      stats._avg.rating !== null ? new Prisma.Decimal(stats._avg.rating.toFixed(2)) : null;

    return tx.storageFacility.update({
      where: { id: facilityId },
      data: {
        rating: avgRating,
        reviewCount: stats._count.rating,
      },
    });
  },
};
