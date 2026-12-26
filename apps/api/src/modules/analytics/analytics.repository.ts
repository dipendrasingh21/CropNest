import {
  AlertStatus,
  BookingStatus,
  DisputeStatus,
  ListingStatus,
  OrderStatus,
  Prisma,
} from "@prisma/client";
import { prisma } from "../../lib/prisma";

export interface DateFilter {
  start?: Date;
  end?: Date;
}

function buildDateWhere(filter?: DateFilter) {
  if (!filter?.start && !filter?.end) return undefined;
  const where: Prisma.DateTimeFilter = {};
  if (filter.start) where.gte = filter.start;
  if (filter.end) where.lte = filter.end;
  return where;
}

export const analyticsRepository = {
  async getFarmerAnalyticsData(farmerId: string, dateFilter?: DateFilter) {
    const createdAt = buildDateWhere(dateFilter);

    const [produceLots, bookings, orders, activeChamberAlerts, openDisputes] = await Promise.all([
      prisma.produceLot.findMany({
        where: { farmerId, ...(createdAt ? { createdAt } : {}) },
        select: {
          id: true,
          status: true,
          originalQuantityKg: true,
          currentQuantityKg: true,
          soldQuantityKg: true,
        },
      }),

      prisma.storageBooking.findMany({
        where: { farmerId, ...(createdAt ? { createdAt } : {}) },
        select: {
          status: true,
          quantityKg: true,
          totalCost: true,
        },
      }),

      prisma.order.findMany({
        where: {
          farmerId,
          ...(createdAt ? { createdAt } : {}),
        },
        select: {
          status: true,
          totalAmount: true,
          subtotal: true,
          items: {
            select: {
              quantityKg: true,
            },
          },
        },
      }),

      // Active IoT alerts in chambers where farmer has an active booking
      prisma.storageAlert.count({
        where: {
          status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] },
          device: {
            chamber: {
              bookings: {
                some: {
                  farmerId,
                  status: BookingStatus.ACTIVE,
                },
              },
            },
          },
        },
      }),

      // Open disputes for this farmer
      prisma.dispute.count({
        where: {
          status: { in: [DisputeStatus.OPEN, DisputeStatus.UNDER_REVIEW, DisputeStatus.ESCALATED] },
          OR: [{ openedById: farmerId }, { order: { farmerId } }],
        },
      }),
    ]);

    return {
      produceLots,
      bookings,
      orders,
      activeChamberAlerts,
      openDisputes,
    };
  },

  async findStorageOwnerByUserId(userId: string) {
    return prisma.storageOwner.findUnique({ where: { userId } });
  },

  async getStorageOwnerAnalyticsData(
    ownerId: string,
    facilityId?: string,
    dateFilter?: DateFilter,
  ) {
    const createdAt = buildDateWhere(dateFilter);

    const facilityWhere: Prisma.StorageFacilityWhereInput = {
      ownerId,
      ...(facilityId ? { id: facilityId } : {}),
    };

    const [facilities, bookings, sensorDeviceCount, alerts] = await Promise.all([
      prisma.storageFacility.findMany({
        where: facilityWhere,
        include: {
          chambers: true,
        },
      }),

      prisma.storageBooking.findMany({
        where: {
          facility: facilityWhere,
          ...(createdAt ? { createdAt } : {}),
        },
        select: {
          status: true,
          quantityKg: true,
          totalCost: true,
        },
      }),

      prisma.sensorDevice.count({
        where: {
          facility: facilityWhere,
        },
      }),

      prisma.storageAlert.findMany({
        where: {
          device: {
            facility: facilityWhere,
          },
          status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] },
        },
        select: {
          severity: true,
        },
      }),
    ]);

    return {
      facilities,
      bookings,
      sensorDeviceCount,
      alerts,
    };
  },

  async getPlatformAnalyticsData(dateFilter?: DateFilter) {
    const createdAt = buildDateWhere(dateFilter);

    const [
      usersByRole,
      totalUsers,
      chambersAggregate,
      occupiedAggregate,
      totalFacilities,
      activeListings,
      orders,
      openDisputes,
      sensorDeviceCount,
      activeAlertsCount,
    ] = await Promise.all([
      prisma.user.groupBy({
        by: ["role"],
        _count: { id: true },
      }),

      prisma.user.count(),

      prisma.storageChamber.aggregate({
        _sum: {
          capacityKg: true,
          occupiedKg: true,
        },
      }),

      prisma.storageBooking.aggregate({
        where: { status: BookingStatus.ACTIVE },
        _sum: { quantityKg: true },
      }),

      prisma.storageFacility.count(),

      prisma.lotListing.count({
        where: { status: ListingStatus.ACTIVE },
      }),

      prisma.order.findMany({
        where: {
          status: {
            in: [
              OrderStatus.PAID,
              OrderStatus.PROCESSING,
              OrderStatus.READY_FOR_DISPATCH,
              OrderStatus.DISPATCHED,
              OrderStatus.IN_TRANSIT,
              OrderStatus.DELIVERED,
              OrderStatus.COMPLETED,
            ],
          },
          ...(createdAt ? { createdAt } : {}),
        },
        select: {
          status: true,
          totalAmount: true,
        },
      }),

      prisma.dispute.count({
        where: {
          status: { in: [DisputeStatus.OPEN, DisputeStatus.UNDER_REVIEW, DisputeStatus.ESCALATED] },
        },
      }),

      prisma.sensorDevice.count(),

      prisma.storageAlert.count({
        where: {
          status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] },
        },
      }),
    ]);

    return {
      usersByRole,
      totalUsers,
      chambersAggregate,
      occupiedAggregate,
      totalFacilities,
      activeListings,
      orders,
      openDisputes,
      sensorDeviceCount,
      activeAlertsCount,
    };
  },
};
