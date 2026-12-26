import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { AlertSeverity, AlertStatus } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { iotService } from "../src/modules/iot/iot.service";

describe("IoT Cold-Chain Monitoring Engine - PostgreSQL Integration", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const ownerUserId = `iot-owner-${suffix}`;
  const otherOwnerUserId = `iot-other-owner-${suffix}`;
  const farmerUserId = `iot-farmer-${suffix}`;
  const unbookedFarmerUserId = `iot-nobooking-${suffix}`;
  const adminUserId = `iot-admin-${suffix}`;

  const storageOwnerProfileId = `iot-owner-prof-${suffix}`;
  const otherStorageOwnerProfileId = `iot-other-prof-${suffix}`;
  const farmerProfileId = `iot-farmer-prof-${suffix}`;
  const unbookedFarmerProfileId = `iot-nobooking-prof-${suffix}`;

  const storageTypeId = `iot-st-${suffix}`;
  const facilityId = `iot-fac-${suffix}`;
  const otherFacilityId = `iot-other-fac-${suffix}`;
  const chamberId = `iot-ch-${suffix}`;
  const cropId = `iot-crop-${suffix}`;
  const bookingId = `iot-bk-${suffix}`;

  let chamberDeviceId: string;
  const chamberHardwareId = `HW-CHAMBER-${suffix}`;
  let facilityDeviceId: string;
  const facilityHardwareId = `HW-FACILITY-${suffix}`;

  beforeAll(async () => {
    // 1. Users
    await prisma.user.createMany({
      data: [
        { id: ownerUserId, name: "Storage Owner Alpha", role: "STORAGE_OWNER" },
        { id: otherOwnerUserId, name: "Storage Owner Beta", role: "STORAGE_OWNER" },
        { id: farmerUserId, name: "Farmer Booking Client", role: "FARMER" },
        { id: unbookedFarmerUserId, name: "Unrelated Farmer", role: "FARMER" },
        { id: adminUserId, name: "IoT Platform Admin", role: "ADMIN" },
      ],
    });

    // 2. Profiles
    await prisma.storageOwner.createMany({
      data: [
        { id: storageOwnerProfileId, userId: ownerUserId },
        { id: otherStorageOwnerProfileId, userId: otherOwnerUserId },
      ],
    });

    await prisma.farmerProfile.createMany({
      data: [
        { id: farmerProfileId, userId: farmerUserId },
        { id: unbookedFarmerProfileId, userId: unbookedFarmerUserId },
      ],
    });

    // 3. Storage Type
    await prisma.storageType.create({
      data: {
        id: storageTypeId,
        name: `Cold Storage Type ${suffix}`,
        slug: `iot-cst-${suffix}`.toLowerCase(),
      },
    });

    // 4. Facilities
    await prisma.storageFacility.create({
      data: {
        id: facilityId,
        ownerId: storageOwnerProfileId,
        name: `Evergreen Cold Store ${suffix}`,
        address: "Cold Chain Park 4",
        district: "Nashik",
        state: "Maharashtra",
        totalCapacityKg: 50000,
        availableCapacityKg: 50000,
        storageTypeId,
        status: "ACTIVE",
        temperatureMin: 2,
        temperatureMax: 10,
        humidityMin: 70,
        humidityMax: 95,
      },
    });

    await prisma.storageFacility.create({
      data: {
        id: otherFacilityId,
        ownerId: otherStorageOwnerProfileId,
        name: `Other Cold Store ${suffix}`,
        address: "South Road",
        district: "Pune",
        state: "Maharashtra",
        totalCapacityKg: 30000,
        availableCapacityKg: 30000,
        storageTypeId,
        status: "ACTIVE",
      },
    });

    // 5. Chamber with strict thresholds
    await prisma.storageChamber.create({
      data: {
        id: chamberId,
        facilityId,
        name: "Apple Chamber 01",
        capacityKg: 20000,
        temperatureMin: 1, // Strict: 1°C to 5°C
        temperatureMax: 5,
        humidityMin: 80, // Strict: 80% to 90%
        humidityMax: 90,
      },
    });

    // 6. Crop
    await prisma.crop.create({
      data: { id: cropId, name: `Kashmiri Apples ${suffix}`, slug: `kash-apples-${suffix}` },
    });

    // 7. Booking for farmer in chamberId
    await prisma.storageBooking.create({
      data: {
        id: bookingId,
        bookingNumber: `BK-IOT-${suffix}`,
        farmerId: farmerUserId,
        facilityId,
        chamberId,
        cropId,
        startDate: new Date(),
        expectedEndDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        quantityKg: 1000,
        status: "CONFIRMED",
        totalCost: 2500,
      },
    });
  });

  afterAll(async () => {
    // Cleanup order: Alerts -> Readings -> Devices -> Bookings -> Chambers -> Facilities -> Crops -> StorageTypes -> Profiles -> Users
    await prisma.storageAlert.deleteMany({
      where: { device: { facilityId: { in: [facilityId, otherFacilityId] } } },
    });
    await prisma.sensorReading.deleteMany({
      where: { device: { facilityId: { in: [facilityId, otherFacilityId] } } },
    });
    await prisma.sensorDevice.deleteMany({
      where: { facilityId: { in: [facilityId, otherFacilityId] } },
    });
    await prisma.storageBooking.deleteMany({ where: { facilityId } });
    await prisma.storageChamber.deleteMany({ where: { facilityId } });
    await prisma.storageFacility.deleteMany({
      where: { id: { in: [facilityId, otherFacilityId] } },
    });
    await prisma.crop.deleteMany({ where: { id: cropId } });
    await prisma.storageType.deleteMany({ where: { id: storageTypeId } });
    await prisma.farmerProfile.deleteMany({
      where: { id: { in: [farmerProfileId, unbookedFarmerProfileId] } },
    });
    await prisma.storageOwner.deleteMany({
      where: { id: { in: [storageOwnerProfileId, otherStorageOwnerProfileId] } },
    });
    await prisma.notification.deleteMany({
      where: {
        userId: {
          in: [ownerUserId, otherOwnerUserId, farmerUserId, unbookedFarmerUserId, adminUserId],
        },
      },
    });
    await prisma.user.deleteMany({
      where: {
        id: {
          in: [ownerUserId, otherOwnerUserId, farmerUserId, unbookedFarmerUserId, adminUserId],
        },
      },
    });
  });

  describe("1. Sensor Device Registration", () => {
    it("rejects unauthorized user (farmer or non-owner) with 403", async () => {
      await expect(
        iotService.registerDevice(farmerUserId, "FARMER", {
          facilityId,
          chamberId,
          deviceId: chamberHardwareId,
          name: "Chamber Probe",
          deviceType: "MULTI_SENSOR",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to register devices for this facility",
      });

      await expect(
        iotService.registerDevice(otherOwnerUserId, "STORAGE_OWNER", {
          facilityId,
          chamberId,
          deviceId: chamberHardwareId,
          name: "Chamber Probe",
          deviceType: "MULTI_SENSOR",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
      });
    });

    it("allows facility owner to register a chamber sensor device", async () => {
      const device = await iotService.registerDevice(ownerUserId, "STORAGE_OWNER", {
        facilityId,
        chamberId,
        deviceId: chamberHardwareId,
        name: "Chamber Alpha Probe",
        deviceType: "MULTI_SENSOR",
      });

      expect(device.id).toBeDefined();
      expect(device.deviceId).toBe(chamberHardwareId);
      expect(device.facilityId).toBe(facilityId);
      expect(device.chamberId).toBe(chamberId);
      expect(device.name).toBe("Chamber Alpha Probe");
      expect(device.isActive).toBe(true);

      chamberDeviceId = device.id;
    });

    it("rejects duplicate hardware deviceId with 409 Conflict", async () => {
      await expect(
        iotService.registerDevice(ownerUserId, "STORAGE_OWNER", {
          facilityId,
          chamberId,
          deviceId: chamberHardwareId,
          name: "Duplicate Probe",
          deviceType: "MULTI_SENSOR",
        }),
      ).rejects.toMatchObject({
        statusCode: 409,
        message: "A device with this hardware ID is already registered",
      });
    });

    it("allows ADMIN to register a facility-level sensor device", async () => {
      const device = await iotService.registerDevice(adminUserId, "ADMIN", {
        facilityId,
        deviceId: facilityHardwareId,
        name: "Facility Ambient Monitor",
        deviceType: "THERMOMETER",
      });

      expect(device.id).toBeDefined();
      expect(device.deviceId).toBe(facilityHardwareId);
      expect(device.chamberId).toBeFalsy();

      facilityDeviceId = device.id;
    });
  });

  describe("2. Device Retrieval & Access Control", () => {
    it("allows facility owner to get device by ID", async () => {
      const device = await iotService.getDevice(ownerUserId, "STORAGE_OWNER", chamberDeviceId);
      expect(device.id).toBe(chamberDeviceId);
      expect(device.deviceId).toBe(chamberHardwareId);
    });

    it("allows farmer with active chamber booking to view chamber device", async () => {
      const device = await iotService.getDevice(farmerUserId, "FARMER", chamberDeviceId);
      expect(device.id).toBe(chamberDeviceId);
      expect(device.facilityName).toContain("Evergreen Cold Store");
    });

    it("rejects farmer without booking with 403 Forbidden", async () => {
      await expect(
        iotService.getDevice(unbookedFarmerUserId, "FARMER", chamberDeviceId),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to view this sensor device",
      });
    });

    it("rejects unrelated storage owner with 403 Forbidden", async () => {
      await expect(
        iotService.getDevice(otherOwnerUserId, "STORAGE_OWNER", chamberDeviceId),
      ).rejects.toMatchObject({
        statusCode: 403,
      });
    });

    it("allows ADMIN to view any sensor device", async () => {
      const device = await iotService.getDevice(adminUserId, "ADMIN", chamberDeviceId);
      expect(device.id).toBe(chamberDeviceId);
    });
  });

  describe("3. Device Listing", () => {
    it("lists devices owned by storage owner", async () => {
      const list = await iotService.listDevices(ownerUserId, "STORAGE_OWNER", {});
      expect(list.items.length).toBe(2);
      expect(list.total).toBe(2);
      const ids = list.items.map((d) => d.id);
      expect(ids).toContain(chamberDeviceId);
      expect(ids).toContain(facilityDeviceId);
    });

    it("lists devices accessible to farmer with active booking", async () => {
      const list = await iotService.listDevices(farmerUserId, "FARMER", {});
      expect(list.items.length).toBeGreaterThanOrEqual(1);
      const ids = list.items.map((d) => d.id);
      expect(ids).toContain(chamberDeviceId);
    });

    it("returns empty list for farmer with no active bookings", async () => {
      const list = await iotService.listDevices(unbookedFarmerUserId, "FARMER", {});
      expect(list.items.length).toBe(0);
      expect(list.total).toBe(0);
    });

    it("allows ADMIN to list all system devices", async () => {
      const list = await iotService.listDevices(adminUserId, "ADMIN", {});
      expect(list.items.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("4. Telemetry Ingestion & Threshold Breaches", () => {
    it("rejects unauthorized user from submitting telemetry", async () => {
      await expect(
        iotService.ingestTelemetry(farmerUserId, "FARMER", {
          deviceId: chamberHardwareId,
          temperature: 3.0,
          humidity: 85,
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to submit telemetry for this device",
      });
    });

    it("ingests normal telemetry reading within chamber thresholds without creating alerts", async () => {
      const reading = await iotService.ingestTelemetry(ownerUserId, "STORAGE_OWNER", {
        deviceId: chamberHardwareId,
        temperature: 3.2, // Within 1°C - 5°C
        humidity: 85.0, // Within 80% - 90%
        co2: 405,
        oxygen: 20.8,
        doorOpen: false,
        powerOn: true,
      });

      expect(reading.id).toBeDefined();
      expect(reading.temperature).toBe(3.2);
      expect(reading.humidity).toBe(85.0);

      // Verify device lastSeenAt was updated
      const deviceInDb = await prisma.sensorDevice.findUnique({
        where: { id: chamberDeviceId },
      });
      expect(deviceInDb?.lastSeenAt).not.toBeNull();

      // Verify no open alerts exist
      const alerts = await prisma.storageAlert.findMany({
        where: { deviceId: chamberDeviceId, status: AlertStatus.OPEN },
      });
      expect(alerts.length).toBe(0);
    });

    it("detects high temperature breach: creates WARNING alert when delta < 5°C", async () => {
      // Chamber max is 5.0°C; 7.5°C is delta 2.5°C (< 5°C => WARNING)
      await iotService.ingestTelemetry(ownerUserId, "STORAGE_OWNER", {
        deviceId: chamberHardwareId,
        temperature: 7.5,
        humidity: 85.0,
      });

      const alerts = await prisma.storageAlert.findMany({
        where: { deviceId: chamberDeviceId, status: AlertStatus.OPEN },
      });
      expect(alerts.length).toBe(1);
      expect(alerts[0]!.title).toBe("High Temperature Alert");
      expect(alerts[0]!.severity).toBe(AlertSeverity.WARNING);
      expect(Number(alerts[0]!.triggeredValue)).toBe(7.5);
      expect(Number(alerts[0]!.thresholdValue)).toBe(5.0);
    });

    it("detects critical temperature breach: creates CRITICAL alert when delta >= 5°C", async () => {
      // Chamber max is 5.0°C; 11.5°C is delta 6.5°C (>= 5°C => CRITICAL)
      await iotService.ingestTelemetry(adminUserId, "ADMIN", {
        deviceId: chamberHardwareId,
        temperature: 11.5,
      });

      const criticalAlerts = await prisma.storageAlert.findMany({
        where: {
          deviceId: chamberDeviceId,
          status: AlertStatus.OPEN,
          severity: AlertSeverity.CRITICAL,
        },
      });
      expect(criticalAlerts.length).toBeGreaterThanOrEqual(1);
      expect(Number(criticalAlerts[0]!.triggeredValue)).toBe(11.5);
    });

    it("detects low humidity breach: creates WARNING alert", async () => {
      // Chamber min humidity is 80%; 72% is a breach
      await iotService.ingestTelemetry(ownerUserId, "STORAGE_OWNER", {
        deviceId: chamberHardwareId,
        temperature: 3.0,
        humidity: 72.0,
      });

      const humAlerts = await prisma.storageAlert.findMany({
        where: {
          deviceId: chamberDeviceId,
          status: AlertStatus.OPEN,
          title: "Low Humidity Alert",
        },
      });
      expect(humAlerts.length).toBe(1);
      expect(Number(humAlerts[0]!.triggeredValue)).toBe(72.0);
      expect(Number(humAlerts[0]!.thresholdValue)).toBe(80.0);
    });
  });

  describe("5. Failure-to-Recovery (Automatic Resolution)", () => {
    it("automatically resolves open temperature and humidity alerts when readings return to normal", async () => {
      // Check that alerts are currently OPEN before recovery
      const openAlertsBefore = await prisma.storageAlert.findMany({
        where: { deviceId: chamberDeviceId, status: AlertStatus.OPEN },
      });
      expect(openAlertsBefore.length).toBeGreaterThan(0);

      // Ingest optimal readings: Temp 3.0°C (1-5°C), Humidity 85% (80-90%)
      await iotService.ingestTelemetry(ownerUserId, "STORAGE_OWNER", {
        deviceId: chamberHardwareId,
        temperature: 3.0,
        humidity: 85.0,
      });

      // Verify all temperature and humidity alerts for this device are now RESOLVED
      const openAlertsAfter = await prisma.storageAlert.findMany({
        where: { deviceId: chamberDeviceId, status: AlertStatus.OPEN },
      });
      expect(openAlertsAfter.length).toBe(0);

      const resolvedAlerts = await prisma.storageAlert.findMany({
        where: { deviceId: chamberDeviceId, status: AlertStatus.RESOLVED },
      });
      expect(resolvedAlerts.length).toBeGreaterThanOrEqual(1);
      for (const alert of resolvedAlerts) {
        expect(alert.resolvedAt).not.toBeNull();
      }
    });
  });

  describe("6. Latest Telemetry & Climate Condition Status", () => {
    it("returns OPTIMAL condition when all alerts are resolved and reading is recent", async () => {
      const latest = await iotService.getLatestTelemetry(farmerUserId, "FARMER", chamberDeviceId);

      expect(latest.conditionStatus).toBe("OPTIMAL");
      expect(latest.activeAlertsCount).toBe(0);
      expect(latest.latestReading?.temperature).toBe(3.0);
      expect(latest.latestReading?.humidity).toBe(85.0);
      expect(latest.thresholds.temperatureMin).toBe(1);
      expect(latest.thresholds.temperatureMax).toBe(5);
    });

    it("returns chamber telemetry for booking screens via chamber device lookup", async () => {
      const chamberDevices = await iotService.listDevices(farmerUserId, "FARMER", { chamberId });
      expect(chamberDevices.items.length).toBeGreaterThanOrEqual(1);

      const chamberReading = await iotService.getLatestTelemetry(
        farmerUserId,
        "FARMER",
        chamberDevices.items[0]!.id,
      );

      expect(chamberReading.device.chamberId).toBe(chamberId);
      expect(chamberReading.device.facilityId).toBe(facilityId);
      expect(chamberReading.conditionStatus).toBe("OPTIMAL");
      expect(chamberReading.latestReading?.temperature).toBe(3.0);
    });
  });

  describe("7. Telemetry History", () => {
    it("returns paginated historical sensor readings", async () => {
      const history = await iotService.getTelemetryHistory(
        ownerUserId,
        "STORAGE_OWNER",
        chamberDeviceId,
        { page: 1, pageSize: 10 },
      );

      expect(history.items.length).toBeGreaterThanOrEqual(4);
      expect(history.total).toBeGreaterThanOrEqual(4);
      expect(history.page).toBe(1);
      expect(history.pageSize).toBe(10);
      // Readings should be ordered latest first
      expect(new Date(history.items[0]!.recordedAt).getTime()).toBeGreaterThanOrEqual(
        new Date(history.items[1]!.recordedAt).getTime(),
      );
    });

    it("rejects unauthorized farmer from accessing telemetry history", async () => {
      await expect(
        iotService.getTelemetryHistory(unbookedFarmerUserId, "FARMER", chamberDeviceId, {}),
      ).rejects.toMatchObject({
        statusCode: 403,
      });
    });
  });

  describe("8. Alert Management Lifecycle", () => {
    let manualAlertId: string;

    beforeAll(async () => {
      // Cause a low temperature breach to have an active alert
      await iotService.ingestTelemetry(ownerUserId, "STORAGE_OWNER", {
        deviceId: chamberHardwareId,
        temperature: -2.0, // Below min (1°C)
      });

      const openAlerts = await prisma.storageAlert.findMany({
        where: { deviceId: chamberDeviceId, status: AlertStatus.OPEN },
      });
      expect(openAlerts.length).toBeGreaterThan(0);
      manualAlertId = openAlerts[0]!.id;
    });

    it("lists alerts filtered by status and facility", async () => {
      const alerts = await iotService.listAlerts(ownerUserId, "STORAGE_OWNER", {
        status: "OPEN",
        facilityId,
      });

      expect(alerts.items.length).toBeGreaterThanOrEqual(1);
      expect(alerts.items.some((a) => a.id === manualAlertId)).toBe(true);
    });

    it("rejects unauthorized user from changing alert status", async () => {
      await expect(
        iotService.updateAlertStatus(farmerUserId, "FARMER", manualAlertId, {
          status: "ACKNOWLEDGED",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to update this alert",
      });
    });

    it("allows facility owner to ACKNOWLEDGE an alert", async () => {
      const updated = await iotService.updateAlertStatus(
        ownerUserId,
        "STORAGE_OWNER",
        manualAlertId,
        { status: "ACKNOWLEDGED" },
      );

      expect(updated.id).toBe(manualAlertId);
      expect(updated.status).toBe("ACKNOWLEDGED");
      expect(updated.resolvedAt).toBeNull();
    });

    it("allows facility owner to RESOLVE an alert", async () => {
      const updated = await iotService.updateAlertStatus(
        ownerUserId,
        "STORAGE_OWNER",
        manualAlertId,
        { status: "RESOLVED" },
      );

      expect(updated.id).toBe(manualAlertId);
      expect(updated.status).toBe("RESOLVED");
      expect(updated.resolvedAt).not.toBeNull();
    });
  });

  describe("9. Alert Retrieval by ID (getAlert)", () => {
    let testAlertId: string;

    beforeAll(async () => {
      // Create a test alert
      const created = await prisma.storageAlert.create({
        data: {
          deviceId: chamberDeviceId,
          severity: AlertSeverity.WARNING,
          status: AlertStatus.OPEN,
          title: "Test Probe Alert",
          message: "Probe reading above threshold",
          triggeredValue: 7.2,
          thresholdValue: 5.0,
        },
      });
      testAlertId = created.id;
    });

    it("allows facility owner to get alert by ID", async () => {
      const alert = await iotService.getAlert(ownerUserId, "STORAGE_OWNER", testAlertId);
      expect(alert.id).toBe(testAlertId);
      expect(alert.title).toBe("Test Probe Alert");
    });

    it("allows booked farmer to view alert for their chamber", async () => {
      const alert = await iotService.getAlert(farmerUserId, "FARMER", testAlertId);
      expect(alert.id).toBe(testAlertId);
    });

    it("rejects unbooked farmer with 403 Forbidden", async () => {
      await expect(
        iotService.getAlert(unbookedFarmerUserId, "FARMER", testAlertId),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to view this alert",
      });
    });

    it("allows ADMIN to view alert", async () => {
      const alert = await iotService.getAlert(adminUserId, "ADMIN", testAlertId);
      expect(alert.id).toBe(testAlertId);
    });

    it("throws 404 for unknown alert ID", async () => {
      await expect(
        iotService.getAlert(ownerUserId, "STORAGE_OWNER", "non-existent-alert-id"),
      ).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe("10. Direct Alert Resolution (resolveAlert)", () => {
    let resolvableAlertId: string;

    beforeAll(async () => {
      const created = await prisma.storageAlert.create({
        data: {
          deviceId: chamberDeviceId,
          severity: AlertSeverity.CRITICAL,
          status: AlertStatus.OPEN,
          title: "Critical High Temp Alert",
          message: "Critical breach occurred",
          triggeredValue: 12.0,
          thresholdValue: 5.0,
        },
      });
      resolvableAlertId = created.id;
    });

    it("rejects unauthorized farmer from resolving alert", async () => {
      await expect(
        iotService.resolveAlert(farmerUserId, "FARMER", resolvableAlertId),
      ).rejects.toMatchObject({
        statusCode: 403,
      });
    });

    it("allows facility owner to directly resolve alert", async () => {
      const resolved = await iotService.resolveAlert(
        ownerUserId,
        "STORAGE_OWNER",
        resolvableAlertId,
      );
      expect(resolved.id).toBe(resolvableAlertId);
      expect(resolved.status).toBe("RESOLVED");
      expect(resolved.resolvedAt).not.toBeNull();
    });
  });

  describe("11. Global Telemetry & Latest Reading Queries", () => {
    it("allows facility owner to query global telemetry with metric filter and pagination", async () => {
      const telemetry = await iotService.getTelemetry(ownerUserId, "STORAGE_OWNER", {
        facilityId,
        metric: "temperature",
        page: 1,
        pageSize: 10,
      });

      expect(telemetry.items.length).toBeGreaterThanOrEqual(1);
      expect(telemetry.total).toBeGreaterThanOrEqual(1);
      expect(telemetry.items[0]?.temperature).not.toBeNull();
    });

    it("allows booked farmer to query telemetry for booked facility", async () => {
      const telemetry = await iotService.getTelemetry(farmerUserId, "FARMER", {
        facilityId,
        chamberId,
      });

      expect(telemetry.items.length).toBeGreaterThanOrEqual(1);
    });

    it("rejects unbooked farmer with 403 Forbidden", async () => {
      await expect(
        iotService.getTelemetry(unbookedFarmerUserId, "FARMER", {
          facilityId,
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
      });
    });

    it("queries latest telemetry globally by facilityId", async () => {
      const latest = await iotService.getLatestTelemetryGlobal(ownerUserId, "STORAGE_OWNER", {
        facilityId,
      });

      expect(latest.device.facilityId).toBe(facilityId);
      expect(latest.latestReading).not.toBeNull();
    });

    it("queries latest telemetry globally by chamberId", async () => {
      const latest = await iotService.getLatestTelemetryGlobal(farmerUserId, "FARMER", {
        chamberId,
      });

      expect(latest.device.chamberId).toBe(chamberId);
    });
  });
});
