jest.mock("../src/modules/analytics/analytics.repository", () => ({
  analyticsRepository: {
    getFarmerAnalyticsData: jest.fn(),
    findStorageOwnerByUserId: jest.fn(),
    getStorageOwnerAnalyticsData: jest.fn(),
    getPlatformAnalyticsData: jest.fn(),
  },
}));

import {
  AlertSeverity,
  BookingStatus,
  ChamberStatus,
  LotStatus,
  OrderStatus,
  Prisma,
  UserRole,
} from "@prisma/client";
import { analyticsRepository } from "../src/modules/analytics/analytics.repository";
import { analyticsService } from "../src/modules/analytics/analytics.service";

describe("AnalyticsService (Unit)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getFarmerAnalytics", () => {
    it("computes produce, storage, sales, and quality metrics accurately", async () => {
      (analyticsRepository.getFarmerAnalyticsData as jest.Mock).mockResolvedValue({
        produceLots: [
          {
            id: "lot-1",
            status: LotStatus.STORED,
            originalQuantityKg: new Prisma.Decimal(1000),
            currentQuantityKg: new Prisma.Decimal(800),
            soldQuantityKg: new Prisma.Decimal(200),
          },
          {
            id: "lot-2",
            status: LotStatus.LISTED,
            originalQuantityKg: new Prisma.Decimal(500),
            currentQuantityKg: new Prisma.Decimal(500),
            soldQuantityKg: new Prisma.Decimal(0),
          },
        ],
        bookings: [
          {
            status: BookingStatus.ACTIVE,
            quantityKg: new Prisma.Decimal(800),
            totalCost: new Prisma.Decimal(2400),
          },
          {
            status: BookingStatus.COMPLETED,
            quantityKg: new Prisma.Decimal(500),
            totalCost: new Prisma.Decimal(1500),
          },
        ],
        orders: [
          {
            status: OrderStatus.COMPLETED,
            totalAmount: new Prisma.Decimal(15000),
            subtotal: new Prisma.Decimal(14000),
            items: [{ quantityKg: new Prisma.Decimal(300) }],
          },
          {
            status: OrderStatus.DELIVERED,
            totalAmount: new Prisma.Decimal(10000),
            subtotal: new Prisma.Decimal(9500),
            items: [{ quantityKg: new Prisma.Decimal(200) }],
          },
        ],
        activeChamberAlerts: 1,
        openDisputes: 0,
      });

      const result = await analyticsService.getFarmerAnalytics("farmer-1", "FARMER", {});

      expect(result.farmerId).toBe("farmer-1");
      // Produce
      expect(result.produce.totalLots).toBe(2);
      expect(result.produce.totalQuantityKg).toBe(1500);
      expect(result.produce.storedKg).toBe(1300);
      expect(result.produce.activeLots).toBe(2);
      // Storage
      expect(result.storage.activeBookings).toBe(1);
      expect(result.storage.totalBookedKg).toBe(800);
      expect(result.storage.totalStorageSpend).toBe("3900.00");
      // Sales
      expect(result.sales.completedOrders).toBe(2);
      expect(result.sales.grossRevenue).toBe("25000.00");
      expect(result.sales.totalSoldKg).toBe(500);
      expect(result.sales.avgPricePerKg).toBe("50.00");
      // Quality
      expect(result.quality.activeAlerts).toBe(1);
      expect(result.quality.openDisputes).toBe(0);
    });

    it("handles zero/empty state cleanly without NaN, null, or division by zero", async () => {
      (analyticsRepository.getFarmerAnalyticsData as jest.Mock).mockResolvedValue({
        produceLots: [],
        bookings: [],
        orders: [],
        activeChamberAlerts: 0,
        openDisputes: 0,
      });

      const result = await analyticsService.getFarmerAnalytics("farmer-empty", "FARMER", {});

      expect(result.produce.totalLots).toBe(0);
      expect(result.produce.totalQuantityKg).toBe(0);
      expect(result.produce.storedKg).toBe(0);
      expect(result.storage.activeBookings).toBe(0);
      expect(result.storage.totalStorageSpend).toBe("0.00");
      expect(result.sales.completedOrders).toBe(0);
      expect(result.sales.grossRevenue).toBe("0.00");
      expect(result.sales.avgPricePerKg).toBe("0.00");
    });

    it("rejects non-admin caller attempting to inspect another farmer's metrics (403 IDOR)", async () => {
      await expect(
        analyticsService.getFarmerAnalytics("farmer-1", "FARMER", {
          farmerId: "farmer-2",
        }),
      ).rejects.toThrow("You are not authorized to view this farmer's analytics");
    });

    it("allows ADMIN to inspect any farmer's metrics", async () => {
      (analyticsRepository.getFarmerAnalyticsData as jest.Mock).mockResolvedValue({
        produceLots: [],
        bookings: [],
        orders: [],
        activeChamberAlerts: 0,
        openDisputes: 0,
      });

      const result = await analyticsService.getFarmerAnalytics("admin-user", "ADMIN", {
        farmerId: "target-farmer-99",
      });

      expect(result.farmerId).toBe("target-farmer-99");
      expect(analyticsRepository.getFarmerAnalyticsData).toHaveBeenCalledWith(
        "target-farmer-99",
        undefined,
      );
    });

    it("rejects invalid date range where startDate is after endDate (400)", async () => {
      await expect(
        analyticsService.getFarmerAnalytics("farmer-1", "FARMER", {
          startDate: "2026-12-01T00:00:00.000Z",
          endDate: "2026-01-01T00:00:00.000Z",
        }),
      ).rejects.toThrow("startDate cannot be after endDate");
    });
  });

  describe("getStorageOwnerAnalytics", () => {
    it("computes facilities, chambers, occupancy percentage, and revenue accurately", async () => {
      (analyticsRepository.findStorageOwnerByUserId as jest.Mock).mockResolvedValue({
        id: "owner-rec-1",
        userId: "owner-user-1",
      });

      (analyticsRepository.getStorageOwnerAnalyticsData as jest.Mock).mockResolvedValue({
        facilities: [
          {
            id: "fac-1",
            chambers: [
              {
                id: "ch-1",
                capacityKg: new Prisma.Decimal(10000),
                occupiedKg: new Prisma.Decimal(7500),
                status: ChamberStatus.PARTIALLY_OCCUPIED,
              },
              {
                id: "ch-2",
                capacityKg: new Prisma.Decimal(10000),
                occupiedKg: new Prisma.Decimal(10000),
                status: ChamberStatus.FULL,
              },
            ],
          },
        ],
        bookings: [
          {
            status: BookingStatus.ACTIVE,
            quantityKg: new Prisma.Decimal(7500),
            totalCost: new Prisma.Decimal(15000),
          },
          {
            status: BookingStatus.PENDING,
            quantityKg: new Prisma.Decimal(2000),
            totalCost: new Prisma.Decimal(4000),
          },
        ],
        sensorDeviceCount: 4,
        alerts: [{ severity: AlertSeverity.WARNING }, { severity: AlertSeverity.CRITICAL }],
      });

      const result = await analyticsService.getStorageOwnerAnalytics(
        "owner-user-1",
        "STORAGE_OWNER",
        {},
      );

      expect(result.ownerId).toBe("owner-rec-1");
      expect(result.facilities.totalFacilities).toBe(1);
      expect(result.facilities.totalChambers).toBe(2);
      expect(result.facilities.totalCapacityKg).toBe(20000);
      expect(result.occupancy.utilizedCapacityKg).toBe(17500);
      expect(result.occupancy.occupancyPercentage).toBe(87.5);
      expect(result.occupancy.fullChambers).toBe(1);
      expect(result.bookings.activeBookings).toBe(1);
      expect(result.bookings.pendingBookings).toBe(1);
      expect(result.revenue.totalRevenue).toBe("15000.00");
      expect(result.iotHealth.activeDevices).toBe(4);
      expect(result.iotHealth.openAlerts).toBe(2);
      expect(result.iotHealth.criticalAlerts).toBe(1);
    });

    it("returns zero occupancy cleanly when storage owner has no chambers", async () => {
      (analyticsRepository.findStorageOwnerByUserId as jest.Mock).mockResolvedValue({
        id: "owner-empty",
        userId: "owner-user-empty",
      });

      (analyticsRepository.getStorageOwnerAnalyticsData as jest.Mock).mockResolvedValue({
        facilities: [],
        bookings: [],
        sensorDeviceCount: 0,
        alerts: [],
      });

      const result = await analyticsService.getStorageOwnerAnalytics(
        "owner-user-empty",
        "STORAGE_OWNER",
        {},
      );

      expect(result.facilities.totalFacilities).toBe(0);
      expect(result.facilities.totalCapacityKg).toBe(0);
      expect(result.occupancy.occupancyPercentage).toBe(0);
      expect(result.revenue.totalRevenue).toBe("0.00");
    });

    it("rejects non-existent storage owner profile (403)", async () => {
      (analyticsRepository.findStorageOwnerByUserId as jest.Mock).mockResolvedValue(null);

      await expect(
        analyticsService.getStorageOwnerAnalytics("unknown-user", "STORAGE_OWNER", {}),
      ).rejects.toThrow("Storage owner profile not found");
    });
  });

  describe("getPlatformAnalytics", () => {
    it("allows ADMIN to compute platform-wide intelligence metrics", async () => {
      (analyticsRepository.getPlatformAnalyticsData as jest.Mock).mockResolvedValue({
        usersByRole: [
          { role: UserRole.FARMER, _count: { id: 10 } },
          { role: UserRole.BUYER, _count: { id: 5 } },
          { role: UserRole.STORAGE_OWNER, _count: { id: 2 } },
          { role: UserRole.TRANSPORTER, _count: { id: 3 } },
        ],
        totalUsers: 20,
        chambersAggregate: {
          _sum: {
            capacityKg: new Prisma.Decimal(100000),
            occupiedKg: new Prisma.Decimal(60000),
          },
        },
        occupiedAggregate: {
          _sum: { quantityKg: new Prisma.Decimal(60000) },
        },
        totalFacilities: 4,
        activeListings: 8,
        orders: [
          { status: OrderStatus.COMPLETED, totalAmount: new Prisma.Decimal(50000) },
          { status: OrderStatus.DELIVERED, totalAmount: new Prisma.Decimal(30000) },
        ],
        openDisputes: 1,
        sensorDeviceCount: 12,
        activeAlertsCount: 2,
      });

      const result = await analyticsService.getPlatformAnalytics("ADMIN", {});

      expect(result.users.totalUsers).toBe(20);
      expect(result.users.farmers).toBe(10);
      expect(result.users.buyers).toBe(5);
      expect(result.storage.totalFacilities).toBe(4);
      expect(result.storage.totalCapacityKg).toBe(100000);
      expect(result.storage.occupiedCapacityKg).toBe(60000);
      expect(result.storage.globalUtilizationRate).toBe(60);
      expect(result.marketplace.activeListings).toBe(8);
      expect(result.marketplace.platformGmv).toBe("80000.00");
      expect(result.marketplace.openDisputes).toBe(1);
      expect(result.coldChain.activeDevices).toBe(12);
      expect(result.coldChain.activeAlerts).toBe(2);
    });

    it("rejects non-admin role attempting to query platform analytics (403 Forbidden)", async () => {
      await expect(analyticsService.getPlatformAnalytics("FARMER", {})).rejects.toThrow(
        "Admin access required for platform analytics",
      );
    });
  });
});
