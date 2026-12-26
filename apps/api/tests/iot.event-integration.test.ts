import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { NotificationType } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { iotService } from "../src/modules/iot/iot.service";

describe("IoT Cold-Chain Monitoring - Notification Event Integration", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const ownerUserId = `iot-evt-owner-${suffix}`;
  const farmerUserId = `iot-evt-farmer-${suffix}`;

  const storageOwnerProfileId = `iot-evt-owner-prof-${suffix}`;
  const farmerProfileId = `iot-evt-farmer-prof-${suffix}`;

  const storageTypeId = `iot-evt-st-${suffix}`;
  const facilityId = `iot-evt-fac-${suffix}`;
  const chamberId = `iot-evt-ch-${suffix}`;
  const cropId = `iot-evt-crop-${suffix}`;
  const bookingId = `iot-evt-bk-${suffix}`;

  let deviceId: string;
  const hardwareId = `HW-EVT-${suffix}`;

  beforeAll(async () => {
    // 1. Users
    await prisma.user.createMany({
      data: [
        { id: ownerUserId, name: "Event Storage Owner", role: "STORAGE_OWNER" },
        { id: farmerUserId, name: "Event Farmer", role: "FARMER" },
      ],
    });

    // 2. Profiles
    await prisma.storageOwner.create({
      data: { id: storageOwnerProfileId, userId: ownerUserId },
    });
    await prisma.farmerProfile.create({
      data: { id: farmerProfileId, userId: farmerUserId },
    });

    // 3. Storage Type & Facility
    await prisma.storageType.create({
      data: {
        id: storageTypeId,
        name: `Cold Storage Type ${suffix}`,
        slug: `iot-evt-cst-${suffix}`.toLowerCase(),
      },
    });

    await prisma.storageFacility.create({
      data: {
        id: facilityId,
        ownerId: storageOwnerProfileId,
        name: `Highland Controlled Store ${suffix}`,
        address: "Valley Road 5",
        district: "Shimla",
        state: "Himachal Pradesh",
        totalCapacityKg: 20000,
        availableCapacityKg: 20000,
        storageTypeId,
        status: "ACTIVE",
      },
    });

    // 4. Chamber with strict thresholds: 0°C - 4°C, 85% - 95%
    await prisma.storageChamber.create({
      data: {
        id: chamberId,
        facilityId,
        name: "Controlled Cold Chamber 01",
        capacityKg: 10000,
        temperatureMin: 0,
        temperatureMax: 4,
        humidityMin: 85,
        humidityMax: 95,
      },
    });

    // 5. Crop & Booking
    await prisma.crop.create({
      data: { id: cropId, name: `Strawberries ${suffix}`, slug: `strawberries-${suffix}` },
    });

    await prisma.storageBooking.create({
      data: {
        id: bookingId,
        bookingNumber: `BK-EVT-${suffix}`,
        farmerId: farmerUserId,
        facilityId,
        chamberId,
        cropId,
        startDate: new Date(),
        expectedEndDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        quantityKg: 500,
        status: "CONFIRMED",
        totalCost: 1500,
      },
    });

    // 6. Register sensor device
    const device = await iotService.registerDevice(ownerUserId, "STORAGE_OWNER", {
      facilityId,
      chamberId,
      deviceId: hardwareId,
      name: "Event Monitor",
      deviceType: "MULTI_SENSOR",
    });
    deviceId = device.id;
  });

  afterAll(async () => {
    await prisma.storageAlert.deleteMany({ where: { device: { facilityId } } });
    await prisma.sensorReading.deleteMany({ where: { device: { facilityId } } });
    await prisma.sensorDevice.deleteMany({ where: { facilityId } });
    await prisma.storageBooking.deleteMany({ where: { facilityId } });
    await prisma.storageChamber.deleteMany({ where: { facilityId } });
    await prisma.storageFacility.deleteMany({ where: { id: facilityId } });
    await prisma.crop.deleteMany({ where: { id: cropId } });
    await prisma.storageType.deleteMany({ where: { id: storageTypeId } });
    await prisma.farmerProfile.deleteMany({ where: { id: farmerProfileId } });
    await prisma.storageOwner.deleteMany({ where: { id: storageOwnerProfileId } });
    await prisma.notification.deleteMany({
      where: { userId: { in: [ownerUserId, farmerUserId] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [ownerUserId, farmerUserId] } },
    });
  });

  it("1. Dispatches an in-app IOT notification to facility owner when temperature exceeds max threshold", async () => {
    // Threshold max is 4°C; 9.0°C breaches threshold
    await iotService.ingestTelemetry(ownerUserId, "STORAGE_OWNER", {
      deviceId: hardwareId,
      temperature: 9.0,
      humidity: 90.0,
    });

    // Verify Notification record in DB
    const notifs = await prisma.notification.findMany({
      where: {
        userId: ownerUserId,
        type: NotificationType.IOT,
      },
      orderBy: { createdAt: "desc" },
    });

    expect(notifs.length).toBeGreaterThanOrEqual(1);
    const notif = notifs[0]!;
    expect(notif.title).toContain("High Temperature Alert");
    expect(notif.message).toContain("exceeded maximum threshold");

    const payload = notif.data as Record<string, any>;
    expect(payload.deviceId).toBe(deviceId);
    expect(payload.facilityId).toBe(facilityId);
    expect(payload.chamberId).toBe(chamberId);
    expect(payload.metric).toBe("temperature");
    expect(payload.value).toBe(9.0);
    expect(payload.threshold).toBe(4.0);
    expect(payload.severity).toBe("CRITICAL"); // delta 5.0 >= 5
  });

  it("2. Deduplicates notifications: repeated breaches with same metric do not create duplicate notifications", async () => {
    const notifsBefore = await prisma.notification.findMany({
      where: {
        userId: ownerUserId,
        type: NotificationType.IOT,
      },
    });

    // Ingest another high temperature breach for the same device
    await iotService.ingestTelemetry(ownerUserId, "STORAGE_OWNER", {
      deviceId: hardwareId,
      temperature: 9.5,
      humidity: 90.0,
    });

    const notifsAfter = await prisma.notification.findMany({
      where: {
        userId: ownerUserId,
        type: NotificationType.IOT,
      },
    });

    // Deduplication referenceId "alert:<deviceId>:temp_high" prevents duplicate creation
    expect(notifsAfter.length).toBe(notifsBefore.length);
  });

  it("3. Dispatches notification when humidity drops below min threshold", async () => {
    // Min humidity is 85%; 75% breaches threshold
    await iotService.ingestTelemetry(ownerUserId, "STORAGE_OWNER", {
      deviceId: hardwareId,
      temperature: 2.0, // normal temperature recovers temp breach
      humidity: 75.0,
    });

    const notifs = await prisma.notification.findMany({
      where: {
        userId: ownerUserId,
        type: NotificationType.IOT,
        title: { contains: "Low Humidity" },
      },
    });

    expect(notifs.length).toBe(1);
    expect(notifs[0]!.message).toContain("dropped below minimum threshold of 85%");

    const payload = notifs[0]!.data as Record<string, any>;
    expect(payload.metric).toBe("humidity");
    expect(payload.value).toBe(75.0);
    expect(payload.threshold).toBe(85.0);
  });

  it("4. Does not dispatch notifications when readings are completely normal", async () => {
    const countBefore = await prisma.notification.count({
      where: {
        userId: ownerUserId,
        type: NotificationType.IOT,
      },
    });

    // Normal readings: temp 2.5°C (0-4°C), humidity 90% (85-95%)
    await iotService.ingestTelemetry(ownerUserId, "STORAGE_OWNER", {
      deviceId: hardwareId,
      temperature: 2.5,
      humidity: 90.0,
    });

    const countAfter = await prisma.notification.count({
      where: {
        userId: ownerUserId,
        type: NotificationType.IOT,
      },
    });

    expect(countAfter).toBe(countBefore);
  });
});
