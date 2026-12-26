import {
  AlertSeverity,
  BookingStatus,
  ChamberStatus,
  LotStatus,
  OrderStatus,
  Prisma,
  UserRole,
} from "@prisma/client";
import type {
  AnalyticsQueryParams,
  FarmerAnalyticsDto,
  PlatformAnalyticsDto,
  StorageOwnerAnalyticsDto,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { analyticsRepository, type DateFilter } from "./analytics.repository";

function parseDateFilter(query: AnalyticsQueryParams): DateFilter | undefined {
  if (!query.startDate && !query.endDate) return undefined;

  const start = query.startDate ? new Date(query.startDate) : undefined;
  const end = query.endDate ? new Date(query.endDate) : undefined;

  if (start && isNaN(start.getTime())) {
    throw new AppError("Invalid startDate format", { code: "BAD_REQUEST", statusCode: 400 });
  }
  if (end && isNaN(end.getTime())) {
    throw new AppError("Invalid endDate format", { code: "BAD_REQUEST", statusCode: 400 });
  }
  if (start && end && start > end) {
    throw new AppError("startDate cannot be after endDate", {
      code: "INVALID_DATE_RANGE",
      statusCode: 400,
    });
  }

  return { start, end };
}

function formatDecimal(val: Prisma.Decimal | number | null | undefined): string {
  if (val === null || val === undefined) return "0.00";
  if (typeof val === "number") return val.toFixed(2);
  return Number(val).toFixed(2);
}

export const analyticsService = {
  async getFarmerAnalytics(
    callerId: string,
    callerRole: string,
    query: AnalyticsQueryParams,
  ): Promise<FarmerAnalyticsDto> {
    // IDOR Protection: regular farmer can only view their own analytics
    let targetFarmerId = callerId;
    if (callerRole === "ADMIN" || callerRole === "SUPER_ADMIN") {
      targetFarmerId = query.farmerId ?? callerId;
    } else {
      if (query.farmerId && query.farmerId !== callerId) {
        throw new AppError("You are not authorized to view this farmer's analytics", {
          code: "FORBIDDEN",
          statusCode: 403,
        });
      }
    }

    const dateFilter = parseDateFilter(query);
    const data = await analyticsRepository.getFarmerAnalyticsData(targetFarmerId, dateFilter);

    // 1. Produce computations
    const totalLots = data.produceLots.length;
    let totalQuantityKg = 0;
    let storedKg = 0;
    let activeLots = 0;

    const storedStatuses = new Set<LotStatus>([
      LotStatus.DEPOSITED,
      LotStatus.STORED,
      LotStatus.LISTED,
      LotStatus.PARTIALLY_SOLD,
      LotStatus.RESERVED,
    ]);

    const terminalStatuses = new Set<LotStatus>([
      LotStatus.COMPLETED,
      LotStatus.EXPIRED,
      LotStatus.DISPOSED,
    ]);

    for (const lot of data.produceLots) {
      totalQuantityKg += Number(lot.originalQuantityKg);
      if (storedStatuses.has(lot.status)) {
        storedKg += Number(lot.currentQuantityKg);
      }
      if (!terminalStatuses.has(lot.status)) {
        activeLots++;
      }
    }

    // 2. Storage bookings computations
    let activeBookings = 0;
    let totalBookedKg = 0;
    let totalStorageSpendDecimal = new Prisma.Decimal(0);

    for (const booking of data.bookings) {
      if (booking.status === BookingStatus.ACTIVE || booking.status === BookingStatus.CONFIRMED) {
        activeBookings++;
        totalBookedKg += Number(booking.quantityKg);
      }
      if (
        booking.status === BookingStatus.ACTIVE ||
        booking.status === BookingStatus.CONFIRMED ||
        booking.status === BookingStatus.COMPLETED
      ) {
        totalStorageSpendDecimal = totalStorageSpendDecimal.add(booking.totalCost);
      }
    }

    // 3. Sales computations
    let completedOrders = 0;
    let grossRevenueDecimal = new Prisma.Decimal(0);
    let totalSoldKg = 0;

    for (const order of data.orders) {
      if (order.status === OrderStatus.DELIVERED || order.status === OrderStatus.COMPLETED) {
        completedOrders++;
        grossRevenueDecimal = grossRevenueDecimal.add(order.totalAmount);
        for (const item of order.items) {
          totalSoldKg += Number(item.quantityKg);
        }
      }
    }

    const avgPricePerKg =
      totalSoldKg > 0 ? (Number(grossRevenueDecimal) / totalSoldKg).toFixed(2) : "0.00";

    return {
      farmerId: targetFarmerId,
      produce: {
        totalLots,
        totalQuantityKg: Number(totalQuantityKg.toFixed(2)),
        storedKg: Number(storedKg.toFixed(2)),
        activeLots,
      },
      storage: {
        activeBookings,
        totalBookedKg: Number(totalBookedKg.toFixed(2)),
        totalStorageSpend: formatDecimal(totalStorageSpendDecimal),
      },
      sales: {
        completedOrders,
        grossRevenue: formatDecimal(grossRevenueDecimal),
        totalSoldKg: Number(totalSoldKg.toFixed(2)),
        avgPricePerKg,
      },
      quality: {
        activeAlerts: data.activeChamberAlerts,
        openDisputes: data.openDisputes,
      },
    };
  },

  async getStorageOwnerAnalytics(
    callerId: string,
    callerRole: string,
    query: AnalyticsQueryParams,
  ): Promise<StorageOwnerAnalyticsDto> {
    const owner = await analyticsRepository.findStorageOwnerByUserId(callerId);
    if (!owner && callerRole !== "ADMIN" && callerRole !== "SUPER_ADMIN") {
      throw new AppError("Storage owner profile not found", {
        code: "FORBIDDEN",
        statusCode: 403,
      });
    }

    const ownerId = owner ? owner.id : callerId;
    const dateFilter = parseDateFilter(query);

    const data = await analyticsRepository.getStorageOwnerAnalyticsData(
      ownerId,
      query.facilityId,
      dateFilter,
    );

    // If a specific facility was requested, ensure it belongs to this owner
    if (query.facilityId && data.facilities.length === 0) {
      throw new AppError("Facility not found or not owned by caller", {
        code: "FORBIDDEN",
        statusCode: 403,
      });
    }

    // 1. Facilities & Chambers
    const totalFacilities = data.facilities.length;
    let totalChambers = 0;
    let totalCapacityKg = 0;
    let utilizedCapacityKg = 0;
    let availableChambers = 0;
    let fullChambers = 0;

    for (const facility of data.facilities) {
      for (const chamber of facility.chambers) {
        totalChambers++;
        totalCapacityKg += Number(chamber.capacityKg);
        utilizedCapacityKg += Number(chamber.occupiedKg);

        if (chamber.status === ChamberStatus.AVAILABLE) {
          availableChambers++;
        } else if (chamber.status === ChamberStatus.FULL) {
          fullChambers++;
        }
      }
    }

    const occupancyPercentage =
      totalCapacityKg > 0 ? Number(((utilizedCapacityKg / totalCapacityKg) * 100).toFixed(2)) : 0;

    // 2. Bookings & Revenue
    let activeBookings = 0;
    let pendingBookings = 0;
    let completedBookings = 0;
    let totalRevenueDecimal = new Prisma.Decimal(0);

    for (const booking of data.bookings) {
      if (booking.status === BookingStatus.ACTIVE || booking.status === BookingStatus.CONFIRMED) {
        activeBookings++;
      } else if (booking.status === BookingStatus.PENDING) {
        pendingBookings++;
      } else if (booking.status === BookingStatus.COMPLETED) {
        completedBookings++;
      }

      if (
        booking.status === BookingStatus.ACTIVE ||
        booking.status === BookingStatus.CONFIRMED ||
        booking.status === BookingStatus.COMPLETED
      ) {
        totalRevenueDecimal = totalRevenueDecimal.add(booking.totalCost);
      }
    }

    // 3. IoT Alerts Health
    const openAlerts = data.alerts.length;
    let criticalAlerts = 0;
    for (const alert of data.alerts) {
      if (alert.severity === AlertSeverity.CRITICAL) {
        criticalAlerts++;
      }
    }

    return {
      ownerId,
      facilities: {
        totalFacilities,
        totalChambers,
        totalCapacityKg: Number(totalCapacityKg.toFixed(2)),
      },
      occupancy: {
        utilizedCapacityKg: Number(utilizedCapacityKg.toFixed(2)),
        occupancyPercentage,
        availableChambers,
        fullChambers,
      },
      bookings: {
        activeBookings,
        pendingBookings,
        completedBookings,
      },
      revenue: {
        totalRevenue: formatDecimal(totalRevenueDecimal),
      },
      iotHealth: {
        activeDevices: data.sensorDeviceCount,
        openAlerts,
        criticalAlerts,
      },
    };
  },

  async getPlatformAnalytics(
    callerRole: string,
    query: AnalyticsQueryParams,
  ): Promise<PlatformAnalyticsDto> {
    if (callerRole !== "ADMIN" && callerRole !== "SUPER_ADMIN") {
      throw new AppError("Admin access required for platform analytics", {
        code: "FORBIDDEN",
        statusCode: 403,
      });
    }

    const dateFilter = parseDateFilter(query);
    const data = await analyticsRepository.getPlatformAnalyticsData(dateFilter);

    // 1. Users
    let farmers = 0;
    let buyers = 0;
    let storageOwners = 0;
    let transporters = 0;

    for (const group of data.usersByRole) {
      if (group.role === UserRole.FARMER) farmers = group._count.id;
      else if (group.role === UserRole.BUYER) buyers = group._count.id;
      else if (group.role === UserRole.STORAGE_OWNER) storageOwners = group._count.id;
      else if (group.role === UserRole.TRANSPORTER) transporters = group._count.id;
    }

    // 2. Storage
    const totalCapacityKg = Number(data.chambersAggregate._sum.capacityKg ?? 0);
    const occupiedCapacityKg = Number(data.chambersAggregate._sum.occupiedKg ?? 0);
    const globalUtilizationRate =
      totalCapacityKg > 0 ? Number(((occupiedCapacityKg / totalCapacityKg) * 100).toFixed(2)) : 0;

    // 3. Marketplace
    let completedOrders = 0;
    let platformGmvDecimal = new Prisma.Decimal(0);

    for (const order of data.orders) {
      platformGmvDecimal = platformGmvDecimal.add(order.totalAmount);
      if (order.status === OrderStatus.COMPLETED) {
        completedOrders++;
      }
    }

    return {
      users: {
        totalUsers: data.totalUsers,
        farmers,
        buyers,
        storageOwners,
        transporters,
      },
      storage: {
        totalFacilities: data.totalFacilities,
        totalCapacityKg: Number(totalCapacityKg.toFixed(2)),
        occupiedCapacityKg: Number(occupiedCapacityKg.toFixed(2)),
        globalUtilizationRate,
      },
      marketplace: {
        activeListings: data.activeListings,
        completedOrders,
        platformGmv: formatDecimal(platformGmvDecimal),
        openDisputes: data.openDisputes,
      },
      coldChain: {
        activeDevices: data.sensorDeviceCount,
        activeAlerts: data.activeAlertsCount,
      },
    };
  },
};
