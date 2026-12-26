import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import {
  AlertSeverity,
  AlertStatus,
  BookingStatus,
  ChamberStatus,
  DisputeStatus,
  LotStatus,
  OrderStatus,
  StorageStatus,
  UserRole,
} from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { analyticsService } from "../src/modules/analytics/analytics.service";

describe("Platform Intelligence & Analytics Engine - PostgreSQL Integration", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const farmer1Id = `an-f1-${suffix}`;
  const farmer2Id = `an-f2-${suffix}`;
  const ownerUserId = `an-owner-u-${suffix}`;
  const ownerRecordId = `an-owner-r-${suffix}`;
  const buyerId = `an-buyer-${suffix}`;
  const adminId = `an-admin-${suffix}`;
  const cropId = `an-crop-${suffix}`;
  const storageTypeId = `an-stype-${suffix}`;
  const facilityId = `an-fac-${suffix}`;
  const chamberId = `an-cham-${suffix}`;
  const bookingId = `an-bk-${suffix}`;
  const lotId = `an-lot-${suffix}`;
  const orderId = `an-ord-${suffix}`;
  const orderItemId = `an-oi-${suffix}`;
  const disputeId = `an-disp-${suffix}`;
  const deviceId = `an-dev-${suffix}`;
  const alertId = `an-alt-${suffix}`;

  beforeAll(async () => {
    // 1. Create Users
    await prisma.user.createMany({
      data: [
        { id: farmer1Id, name: "Analytics Farmer 1", role: UserRole.FARMER },
        { id: farmer2Id, name: "Analytics Farmer 2", role: UserRole.FARMER },
        { id: ownerUserId, name: "Analytics Storage Owner", role: UserRole.STORAGE_OWNER },
        { id: buyerId, name: "Analytics Buyer", role: UserRole.BUYER },
        { id: adminId, name: "Analytics Admin", role: UserRole.ADMIN },
      ],
    });

    // 2. Create StorageOwner profile
    await prisma.storageOwner.create({
      data: {
        id: ownerRecordId,
        userId: ownerUserId,
        businessName: `Owner Business ${suffix}`,
      },
    });

    // 3. Create Crop & StorageType
    await prisma.crop.create({
      data: { id: cropId, name: `Analytics Crop ${suffix}`, slug: `crop-${suffix}` },
    });

    await prisma.storageType.create({
      data: { id: storageTypeId, name: `Analytics Type ${suffix}`, slug: `stype-${suffix}` },
    });

    // 4. Create Storage Facility & Chamber
    await prisma.storageFacility.create({
      data: {
        id: facilityId,
        ownerId: ownerRecordId,
        name: `Analytics Facility ${suffix}`,
        address: "Industrial Area 5",
        district: "Nashik",
        state: "Maharashtra",
        storageTypeId,
        status: StorageStatus.ACTIVE,
      },
    });

    await prisma.storageChamber.create({
      data: {
        id: chamberId,
        facilityId,
        name: "Chamber A",
        capacityKg: 5000,
        occupiedKg: 2000,
        status: ChamberStatus.PARTIALLY_OCCUPIED,
      },
    });

    // 5. Create Storage Booking
    await prisma.storageBooking.create({
      data: {
        id: bookingId,
        bookingNumber: `BK-AN-${suffix}`,
        farmerId: farmer1Id,
        facilityId,
        chamberId,
        cropId,
        quantityKg: 2000,
        startDate: new Date(),
        expectedEndDate: new Date(Date.now() + 30 * 86400000),
        status: BookingStatus.ACTIVE,
        totalCost: 6000,
      },
    });

    // 6. Create Produce Lot
    await prisma.produceLot.create({
      data: {
        id: lotId,
        lotNumber: `LOT-AN-${suffix}`,
        farmerId: farmer1Id,
        cropId,
        facilityId,
        chamberId,
        originalQuantityKg: 3000,
        currentQuantityKg: 2000,
        soldQuantityKg: 1000,
        status: LotStatus.STORED,
      },
    });

    // 7. Create Order & OrderItem
    await prisma.order.create({
      data: {
        id: orderId,
        orderNumber: `ORD-AN-${suffix}`,
        buyerId,
        farmerId: farmer1Id,
        status: OrderStatus.COMPLETED,
        subtotal: 20000,
        totalAmount: 20000,
      },
    });

    await prisma.orderItem.create({
      data: {
        id: orderItemId,
        orderId,
        lotId,
        quantityKg: 500,
        pricePerKg: 40,
        totalAmount: 20000,
      },
    });

    // 8. Create Dispute
    await prisma.dispute.create({
      data: {
        id: disputeId,
        orderId,
        openedById: buyerId,
        reason: "Weight variance on unloading",
        status: DisputeStatus.OPEN,
      },
    });

    // 9. Create Sensor Device & Storage Alert
    await prisma.sensorDevice.create({
      data: {
        id: deviceId,
        deviceId: `DEV-AN-${suffix}`,
        name: `Device ${suffix}`,
        deviceType: "TEMPERATURE_HUMIDITY",
        facilityId,
        chamberId,
      },
    });

    await prisma.storageAlert.create({
      data: {
        id: alertId,
        deviceId,
        title: "Temperature High",
        message: "Chamber temperature exceeded 8 C",
        triggeredValue: 12.5,
        thresholdValue: 8.0,
        severity: AlertSeverity.WARNING,
        status: AlertStatus.OPEN,
      },
    });
  });

  afterAll(async () => {
    // Cleanup in reverse dependency order
    await prisma.storageAlert.deleteMany({ where: { deviceId } });
    await prisma.sensorDevice.deleteMany({ where: { id: deviceId } });
    await prisma.dispute.deleteMany({ where: { orderId } });
    await prisma.orderItem.deleteMany({ where: { orderId } });
    await prisma.order.deleteMany({ where: { id: orderId } });
    await prisma.produceLot.deleteMany({ where: { id: lotId } });
    await prisma.storageBooking.deleteMany({ where: { id: bookingId } });
    await prisma.storageChamber.deleteMany({ where: { facilityId } });
    await prisma.storageFacility.deleteMany({ where: { id: facilityId } });
    await prisma.storageType.deleteMany({ where: { id: storageTypeId } });
    await prisma.crop.deleteMany({ where: { id: cropId } });
    await prisma.storageOwner.deleteMany({ where: { id: ownerRecordId } });
    await prisma.user.deleteMany({
      where: {
        id: { in: [farmer1Id, farmer2Id, ownerUserId, buyerId, adminId] },
      },
    });
    await prisma.$disconnect();
  });

  describe("Farmer Analytics", () => {
    it("aggregates produce, storage, sales, and quality metrics correctly from PostgreSQL", async () => {
      const analytics = await analyticsService.getFarmerAnalytics(farmer1Id, "FARMER", {});

      expect(analytics.farmerId).toBe(farmer1Id);
      // Produce
      expect(analytics.produce.totalLots).toBe(1);
      expect(analytics.produce.totalQuantityKg).toBe(3000);
      expect(analytics.produce.storedKg).toBe(2000);
      expect(analytics.produce.activeLots).toBe(1);

      // Storage
      expect(analytics.storage.activeBookings).toBe(1);
      expect(analytics.storage.totalBookedKg).toBe(2000);
      expect(analytics.storage.totalStorageSpend).toBe("6000.00");

      // Sales
      expect(analytics.sales.completedOrders).toBe(1);
      expect(analytics.sales.grossRevenue).toBe("20000.00");
      expect(analytics.sales.totalSoldKg).toBe(500);
      expect(analytics.sales.avgPricePerKg).toBe("40.00");

      // Quality & alerts
      expect(analytics.quality.activeAlerts).toBe(1);
      expect(analytics.quality.openDisputes).toBe(1);
    });

    it("enforces IDOR protection: Farmer 2 cannot inspect Farmer 1's analytics", async () => {
      await expect(
        analyticsService.getFarmerAnalytics(farmer2Id, "FARMER", {
          farmerId: farmer1Id,
        }),
      ).rejects.toThrow("You are not authorized to view this farmer's analytics");
    });

    it("returns clean zero metrics for a farmer with no records", async () => {
      const analytics = await analyticsService.getFarmerAnalytics(farmer2Id, "FARMER", {});

      expect(analytics.produce.totalLots).toBe(0);
      expect(analytics.produce.storedKg).toBe(0);
      expect(analytics.storage.activeBookings).toBe(0);
      expect(analytics.storage.totalStorageSpend).toBe("0.00");
      expect(analytics.sales.grossRevenue).toBe("0.00");
      expect(analytics.sales.avgPricePerKg).toBe("0.00");
      expect(analytics.quality.activeAlerts).toBe(0);
    });
  });

  describe("Storage Owner Analytics", () => {
    it("aggregates facility capacity, occupancy, and booking revenue from PostgreSQL", async () => {
      const analytics = await analyticsService.getStorageOwnerAnalytics(
        ownerUserId,
        "STORAGE_OWNER",
        {},
      );

      expect(analytics.ownerId).toBe(ownerRecordId);
      expect(analytics.facilities.totalFacilities).toBe(1);
      expect(analytics.facilities.totalChambers).toBe(1);
      expect(analytics.facilities.totalCapacityKg).toBe(5000);
      expect(analytics.occupancy.utilizedCapacityKg).toBe(2000);
      expect(analytics.occupancy.occupancyPercentage).toBe(40);
      expect(analytics.bookings.activeBookings).toBe(1);
      expect(analytics.revenue.totalRevenue).toBe("6000.00");
      expect(analytics.iotHealth.activeDevices).toBe(1);
      expect(analytics.iotHealth.openAlerts).toBe(1);
    });

    it("allows filtering storage analytics to a specific owned facility", async () => {
      const analytics = await analyticsService.getStorageOwnerAnalytics(
        ownerUserId,
        "STORAGE_OWNER",
        {
          facilityId,
        },
      );

      expect(analytics.facilities.totalFacilities).toBe(1);
      expect(analytics.facilities.totalCapacityKg).toBe(5000);
    });

    it("rejects inspecting a facility not owned by caller (403)", async () => {
      await expect(
        analyticsService.getStorageOwnerAnalytics(ownerUserId, "STORAGE_OWNER", {
          facilityId: "non-existent-facility",
        }),
      ).rejects.toThrow("Facility not found or not owned by caller");
    });
  });

  describe("Platform Analytics", () => {
    it("allows ADMIN to retrieve platform-wide metrics with GMV and user distributions", async () => {
      const analytics = await analyticsService.getPlatformAnalytics("ADMIN", {});

      expect(analytics.users.totalUsers).toBeGreaterThanOrEqual(5);
      expect(analytics.users.farmers).toBeGreaterThanOrEqual(2);
      expect(analytics.users.buyers).toBeGreaterThanOrEqual(1);
      expect(analytics.storage.totalFacilities).toBeGreaterThanOrEqual(1);
      expect(analytics.storage.totalCapacityKg).toBeGreaterThanOrEqual(5000);
      expect(analytics.storage.occupiedCapacityKg).toBeGreaterThanOrEqual(2000);
      expect(analytics.marketplace.completedOrders).toBeGreaterThanOrEqual(1);
      expect(parseFloat(analytics.marketplace.platformGmv)).toBeGreaterThanOrEqual(20000);
      expect(analytics.marketplace.openDisputes).toBeGreaterThanOrEqual(1);
      expect(analytics.coldChain.activeDevices).toBeGreaterThanOrEqual(1);
    });

    it("rejects non-admin role attempting platform analytics (403 Forbidden)", async () => {
      await expect(analyticsService.getPlatformAnalytics("FARMER", {})).rejects.toThrow(
        "Admin access required for platform analytics",
      );
    });
  });

  describe("Date Filtering", () => {
    it("applies date filter bounds accurately", async () => {
      const pastStart = new Date(Date.now() - 365 * 86400000).toISOString();
      const futureEnd = new Date(Date.now() + 86400000).toISOString();

      const analytics = await analyticsService.getFarmerAnalytics(farmer1Id, "FARMER", {
        startDate: pastStart,
        endDate: futureEnd,
      });

      expect(analytics.produce.totalLots).toBe(1);
      expect(analytics.sales.completedOrders).toBe(1);
    });

    it("returns zero counts when date range is in the past before records were created", async () => {
      const ancientStart = new Date("2020-01-01T00:00:00.000Z").toISOString();
      const ancientEnd = new Date("2020-01-02T00:00:00.000Z").toISOString();

      const analytics = await analyticsService.getFarmerAnalytics(farmer1Id, "FARMER", {
        startDate: ancientStart,
        endDate: ancientEnd,
      });

      expect(analytics.produce.totalLots).toBe(0);
      expect(analytics.sales.completedOrders).toBe(0);
      expect(analytics.sales.grossRevenue).toBe("0.00");
    });
  });
});
