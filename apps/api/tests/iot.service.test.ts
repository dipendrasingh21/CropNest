jest.mock("../src/modules/iot/iot.repository", () => ({
  iotRepository: {
    findFacility: jest.fn(),
    findChamber: jest.fn(),
    findDeviceById: jest.fn(),
    findDeviceByHardwareId: jest.fn(),
    createDevice: jest.fn(),
    updateDevice: jest.fn(),
    listDevices: jest.fn(),
    listFacilityIdsForOwner: jest.fn(),
    listFacilityIdsForFarmer: jest.fn(),
    hasUserBookingAccess: jest.fn(),
    createReading: jest.fn(),
    getLatestReading: jest.fn(),
    listTelemetry: jest.fn(),
    listTelemetryGlobal: jest.fn(),
    findLatestReadingGlobal: jest.fn(),
    createAlert: jest.fn(),
    resolveAlerts: jest.fn(),
    findAlertById: jest.fn(),
    listAlerts: jest.fn(),
    updateAlertStatus: jest.fn(),
    countActiveAlertsForDevice: jest.fn(),
    findOpenAlerts: jest.fn(),
  },
}));

jest.mock("../src/modules/notifications/notification.service", () => ({
  notificationService: {
    createNotification: jest.fn().mockResolvedValue({ id: "notif-iot-1" }),
  },
}));

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    storageBooking: { findMany: jest.fn().mockResolvedValue([]) },
    commoditySafeBand: { findMany: jest.fn().mockResolvedValue([]) },
    $transaction: jest.fn(async (cb: any) => {
      if (typeof cb === "function") {
        return cb({});
      }
      return Promise.all(cb);
    }),
  },
}));

import { AlertSeverity, AlertStatus, NotificationType } from "@prisma/client";
import { iotRepository } from "../src/modules/iot/iot.repository";
import { iotService } from "../src/modules/iot/iot.service";
import { notificationService } from "../src/modules/notifications/notification.service";

describe("IoTService (Unit Tests)", () => {
  const mockFacility = {
    id: "fac-1",
    name: "Apex Cold Store",
    temperatureMin: 2,
    temperatureMax: 8,
    humidityMin: 80,
    humidityMax: 95,
    owner: {
      id: "owner-prof-1",
      userId: "owner-user-1",
    },
  };

  const mockChamber = {
    id: "ch-1",
    facilityId: "fac-1",
    name: "Chamber A",
    temperatureMin: 0,
    temperatureMax: 4,
    humidityMin: 85,
    humidityMax: 92,
  };

  const mockDevice = {
    id: "dev-uuid-1",
    facilityId: "fac-1",
    chamberId: "ch-1",
    deviceId: "HW-SENS-001",
    name: "Main Thermostat",
    deviceType: "THERMOMETER",
    isActive: true,
    lastSeenAt: new Date("2026-09-12T10:00:00Z"),
    createdAt: new Date("2026-09-12T09:00:00Z"),
    updatedAt: new Date("2026-09-12T10:00:00Z"),
    facility: mockFacility,
    chamber: mockChamber,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("registerDevice", () => {
    it("throws 404 if facility not found", async () => {
      (iotRepository.findFacility as jest.Mock).mockResolvedValue(null);

      await expect(
        iotService.registerDevice("owner-user-1", "STORAGE_OWNER", {
          facilityId: "nonexistent-fac",
          deviceId: "HW-101",
          name: "Test Sensor",
          deviceType: "THERMOMETER",
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Storage facility not found",
      });
    });

    it("throws 403 if user is not the facility owner and not ADMIN", async () => {
      (iotRepository.findFacility as jest.Mock).mockResolvedValue(mockFacility);

      await expect(
        iotService.registerDevice("other-user", "STORAGE_OWNER", {
          facilityId: "fac-1",
          deviceId: "HW-101",
          name: "Test Sensor",
          deviceType: "THERMOMETER",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to register devices for this facility",
      });
    });

    it("throws 400 if chamber does not belong to facility", async () => {
      (iotRepository.findFacility as jest.Mock).mockResolvedValue(mockFacility);
      (iotRepository.findChamber as jest.Mock).mockResolvedValue({
        id: "foreign-ch",
        facilityId: "different-facility",
        name: "Foreign Chamber",
      });

      await expect(
        iotService.registerDevice("owner-user-1", "STORAGE_OWNER", {
          facilityId: "fac-1",
          chamberId: "foreign-ch",
          deviceId: "HW-101",
          name: "Test Sensor",
          deviceType: "THERMOMETER",
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Chamber does not belong to this facility",
      });
    });

    it("throws 409 if hardware deviceId is already registered", async () => {
      (iotRepository.findFacility as jest.Mock).mockResolvedValue(mockFacility);
      (iotRepository.findChamber as jest.Mock).mockResolvedValue(mockChamber);
      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue(mockDevice);

      await expect(
        iotService.registerDevice("owner-user-1", "STORAGE_OWNER", {
          facilityId: "fac-1",
          chamberId: "ch-1",
          deviceId: "HW-SENS-001",
          name: "Duplicate Sensor",
          deviceType: "THERMOMETER",
        }),
      ).rejects.toMatchObject({
        statusCode: 409,
        message: "A device with this hardware ID is already registered",
      });
    });

    it("successfully creates device for facility owner or ADMIN", async () => {
      (iotRepository.findFacility as jest.Mock).mockResolvedValue(mockFacility);
      (iotRepository.findChamber as jest.Mock).mockResolvedValue(mockChamber);
      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue(null);
      (iotRepository.createDevice as jest.Mock).mockResolvedValue(mockDevice);

      const result = await iotService.registerDevice("admin-user", "ADMIN", {
        facilityId: "fac-1",
        chamberId: "ch-1",
        deviceId: "HW-SENS-001",
        name: "Main Thermostat",
        deviceType: "THERMOMETER",
      });

      expect(result.id).toBe("dev-uuid-1");
      expect(result.deviceId).toBe("HW-SENS-001");
      expect(result.facilityName).toBe("Apex Cold Store");
      expect(result.chamberName).toBe("Chamber A");
    });
  });

  describe("getDevice", () => {
    it("throws 404 if device is not found", async () => {
      (iotRepository.findDeviceById as jest.Mock).mockResolvedValue(null);
      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue(null);

      await expect(
        iotService.getDevice("owner-user-1", "STORAGE_OWNER", "unknown-dev"),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Sensor device not found",
      });
    });

    it("allows ADMIN and facility owner to view device", async () => {
      (iotRepository.findDeviceById as jest.Mock).mockResolvedValue(mockDevice);

      const ownerResult = await iotService.getDevice("owner-user-1", "STORAGE_OWNER", "dev-uuid-1");
      expect(ownerResult.deviceId).toBe("HW-SENS-001");

      const adminResult = await iotService.getDevice("admin-1", "ADMIN", "dev-uuid-1");
      expect(adminResult.deviceId).toBe("HW-SENS-001");
    });

    it("allows FARMER with active booking to view device", async () => {
      (iotRepository.findDeviceById as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.hasUserBookingAccess as jest.Mock).mockResolvedValue(true);

      const result = await iotService.getDevice("farmer-1", "FARMER", "dev-uuid-1");
      expect(result.deviceId).toBe("HW-SENS-001");
      expect(iotRepository.hasUserBookingAccess).toHaveBeenCalledWith("farmer-1", "fac-1", "ch-1");
    });

    it("throws 403 if FARMER has no booking access to facility/chamber", async () => {
      (iotRepository.findDeviceById as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.hasUserBookingAccess as jest.Mock).mockResolvedValue(false);

      await expect(
        iotService.getDevice("farmer-unauthorized", "FARMER", "dev-uuid-1"),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to view this sensor device",
      });
    });
  });

  describe("ingestTelemetry", () => {
    it("throws 404 if sensor device does not exist", async () => {
      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue(null);
      (iotRepository.findDeviceById as jest.Mock).mockResolvedValue(null);

      await expect(
        iotService.ingestTelemetry("owner-user-1", "STORAGE_OWNER", {
          deviceId: "HW-UNKNOWN",
          temperature: 4.0,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Sensor device not found",
      });
    });

    it("throws 400 if sensor device is inactive", async () => {
      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue({
        ...mockDevice,
        isActive: false,
      });

      await expect(
        iotService.ingestTelemetry("owner-user-1", "STORAGE_OWNER", {
          deviceId: "HW-SENS-001",
          temperature: 4.0,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Cannot ingest telemetry for inactive device",
      });
    });

    it("throws 403 if caller is not facility owner and not ADMIN", async () => {
      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue(mockDevice);

      await expect(
        iotService.ingestTelemetry("unauthorized-user", "STORAGE_OWNER", {
          deviceId: "HW-SENS-001",
          temperature: 3.5,
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to submit telemetry for this device",
      });
    });

    it("records normal reading and auto-resolves any active alerts", async () => {
      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.createReading as jest.Mock).mockResolvedValue({
        id: "read-1",
        deviceId: "dev-uuid-1",
        temperature: 2.5,
        humidity: 88,
        co2: 400,
        oxygen: 20.9,
        doorOpen: false,
        powerOn: true,
        recordedAt: new Date("2026-09-12T10:05:00Z"),
      });

      const reading = await iotService.ingestTelemetry("owner-user-1", "STORAGE_OWNER", {
        deviceId: "HW-SENS-001",
        temperature: 2.5,
        humidity: 88,
      });

      expect(reading.id).toBe("read-1");
      expect(reading.temperature).toBe(2.5);
      expect(iotRepository.createReading).toHaveBeenCalled();
      // Verify auto-recovery calls
      expect(iotRepository.resolveAlerts).toHaveBeenCalledWith(
        "dev-uuid-1",
        "High Temperature Alert",
        expect.any(Date),
      );
      expect(iotRepository.resolveAlerts).toHaveBeenCalledWith(
        "dev-uuid-1",
        "Low Temperature Alert",
        expect.any(Date),
      );
      expect(iotRepository.resolveAlerts).toHaveBeenCalledWith(
        "dev-uuid-1",
        "High Humidity Alert",
        expect.any(Date),
      );
      expect(iotRepository.resolveAlerts).toHaveBeenCalledWith(
        "dev-uuid-1",
        "Low Humidity Alert",
        expect.any(Date),
      );
      expect(iotRepository.createAlert).not.toHaveBeenCalled();
      expect(notificationService.createNotification).not.toHaveBeenCalled();
    });

    it("creates WARNING alert and dispatches notification on minor high temperature breach", async () => {
      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.createReading as jest.Mock).mockResolvedValue({
        id: "read-high-temp-warn",
        deviceId: "dev-uuid-1",
        temperature: 6.5, // Chamber max is 4 -> delta = 2.5 (< 5 => WARNING)
        humidity: 88,
        co2: null,
        oxygen: null,
        doorOpen: null,
        powerOn: null,
        recordedAt: new Date(),
      });

      await iotService.ingestTelemetry("owner-user-1", "STORAGE_OWNER", {
        deviceId: "HW-SENS-001",
        temperature: 6.5,
        humidity: 88,
      });

      expect(iotRepository.createAlert).toHaveBeenCalledWith({
        device: { connect: { id: "dev-uuid-1" } },
        severity: AlertSeverity.WARNING,
        status: AlertStatus.OPEN,
        title: "High Temperature Alert",
        message: expect.stringContaining("Temperature of 6.5°C exceeded maximum threshold of 4°C"),
        triggeredValue: 6.5,
        thresholdValue: 4,
      });

      expect(notificationService.createNotification).toHaveBeenCalledWith(
        {
          userId: "owner-user-1",
          type: NotificationType.IOT,
          title: "Cold-Chain Alert: High Temperature Alert",
          message: expect.stringContaining("exceeded maximum threshold"),
          data: expect.objectContaining({
            deviceId: "dev-uuid-1",
            metric: "temperature",
            severity: AlertSeverity.WARNING,
            value: 6.5,
            threshold: 4,
          }),
        },
        {
          preventDuplicates: true,
          referenceId: "alert:dev-uuid-1:temp_high",
        },
      );
    });

    it("creates CRITICAL alert on high temperature breach with delta >= 5", async () => {
      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.createReading as jest.Mock).mockResolvedValue({
        id: "read-high-temp-crit",
        deviceId: "dev-uuid-1",
        temperature: 12.0, // Chamber max is 4 -> delta = 8 (>= 5 => CRITICAL)
        humidity: 88,
        recordedAt: new Date(),
      });

      await iotService.ingestTelemetry("admin-user", "ADMIN", {
        deviceId: "HW-SENS-001",
        temperature: 12.0,
      });

      expect(iotRepository.createAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: AlertSeverity.CRITICAL,
          title: "High Temperature Alert",
          triggeredValue: 12.0,
        }),
      );
    });

    it("creates WARNING alert and dispatches notification on low temperature breach", async () => {
      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.createReading as jest.Mock).mockResolvedValue({
        id: "read-low-temp",
        deviceId: "dev-uuid-1",
        temperature: -2.0, // Chamber min is 0 -> delta = 2 (< 5 => WARNING)
        humidity: 88,
        recordedAt: new Date(),
      });

      await iotService.ingestTelemetry("owner-user-1", "STORAGE_OWNER", {
        deviceId: "HW-SENS-001",
        temperature: -2.0,
      });

      expect(iotRepository.createAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: AlertSeverity.WARNING,
          title: "Low Temperature Alert",
          triggeredValue: -2.0,
          thresholdValue: 0,
        }),
      );

      expect(notificationService.createNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Cold-Chain Alert: Low Temperature Alert",
        }),
        expect.objectContaining({
          referenceId: "alert:dev-uuid-1:temp_low",
        }),
      );
    });

    it("creates alert on humidity breaches (high and low)", async () => {
      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.createReading as jest.Mock).mockResolvedValue({
        id: "read-hum",
        deviceId: "dev-uuid-1",
        temperature: 2.0,
        humidity: 70, // Chamber min is 85 -> breach
        recordedAt: new Date(),
      });

      await iotService.ingestTelemetry("owner-user-1", "STORAGE_OWNER", {
        deviceId: "HW-SENS-001",
        temperature: 2.0,
        humidity: 70,
      });

      expect(iotRepository.createAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Low Humidity Alert",
          triggeredValue: 70,
          thresholdValue: 85,
        }),
      );
    });

    it("falls back to facility thresholds when chamber thresholds are null", async () => {
      const deviceWithoutChamberThresholds = {
        ...mockDevice,
        chamber: {
          id: "ch-none",
          facilityId: "fac-1",
          name: "Unset Chamber",
          temperatureMin: null,
          temperatureMax: null,
          humidityMin: null,
          humidityMax: null,
        },
      };

      (iotRepository.findDeviceByHardwareId as jest.Mock).mockResolvedValue(
        deviceWithoutChamberThresholds,
      );
      (iotRepository.createReading as jest.Mock).mockResolvedValue({
        id: "read-fallback",
        deviceId: "dev-uuid-1",
        temperature: 10, // Facility max is 8
        humidity: 85,
        recordedAt: new Date(),
      });

      await iotService.ingestTelemetry("owner-user-1", "STORAGE_OWNER", {
        deviceId: "HW-SENS-001",
        temperature: 10,
      });

      expect(iotRepository.createAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "High Temperature Alert",
          triggeredValue: 10,
          thresholdValue: 8, // from facility
        }),
      );
    });
  });

  describe("getLatestTelemetry", () => {
    it("returns OPTIMAL condition when no active alerts exist", async () => {
      (iotRepository.findDeviceById as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.getLatestReading as jest.Mock).mockResolvedValue({
        id: "reading-latest",
        deviceId: "dev-uuid-1",
        temperature: 2.0,
        humidity: 90,
        co2: 410,
        oxygen: 20.9,
        doorOpen: false,
        powerOn: true,
        recordedAt: new Date("2026-09-12T10:10:00Z"),
      });
      (iotRepository.countActiveAlertsForDevice as jest.Mock).mockResolvedValue(0);

      const latest = await iotService.getLatestTelemetry(
        "owner-user-1",
        "STORAGE_OWNER",
        "dev-uuid-1",
      );

      expect(latest.conditionStatus).toBe("OPTIMAL");
      expect(latest.activeAlertsCount).toBe(0);
      expect(latest.latestReading?.temperature).toBe(2.0);
    });

    it("returns WARNING condition when active warning alert exists", async () => {
      (iotRepository.findDeviceById as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.getLatestReading as jest.Mock).mockResolvedValue({
        id: "reading-latest",
        deviceId: "dev-uuid-1",
        temperature: 5.5,
        humidity: 90,
        recordedAt: new Date(),
      });
      (iotRepository.countActiveAlertsForDevice as jest.Mock).mockResolvedValue(1);
      (iotRepository.findOpenAlerts as jest.Mock).mockResolvedValue([
        { severity: AlertSeverity.WARNING },
      ]);

      const latest = await iotService.getLatestTelemetry(
        "owner-user-1",
        "STORAGE_OWNER",
        "dev-uuid-1",
      );
      expect(latest.conditionStatus).toBe("WARNING");
      expect(latest.activeAlertsCount).toBe(1);
    });

    it("returns CRITICAL condition when critical alert exists", async () => {
      (iotRepository.findDeviceById as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.getLatestReading as jest.Mock).mockResolvedValue({
        id: "reading-latest",
        deviceId: "dev-uuid-1",
        temperature: 15.0,
        humidity: 90,
        recordedAt: new Date(),
      });
      (iotRepository.countActiveAlertsForDevice as jest.Mock).mockResolvedValue(1);
      (iotRepository.findOpenAlerts as jest.Mock).mockResolvedValue([
        { severity: AlertSeverity.CRITICAL },
      ]);

      const latest = await iotService.getLatestTelemetry(
        "owner-user-1",
        "STORAGE_OWNER",
        "dev-uuid-1",
      );
      expect(latest.conditionStatus).toBe("CRITICAL");
    });

    it("returns OFFLINE if device is inactive or lastSeenAt is null", async () => {
      (iotRepository.findDeviceById as jest.Mock).mockResolvedValue({
        ...mockDevice,
        lastSeenAt: null,
      });
      (iotRepository.getLatestReading as jest.Mock).mockResolvedValue(null);
      (iotRepository.countActiveAlertsForDevice as jest.Mock).mockResolvedValue(0);

      const latest = await iotService.getLatestTelemetry(
        "owner-user-1",
        "STORAGE_OWNER",
        "dev-uuid-1",
      );
      expect(latest.conditionStatus).toBe("OFFLINE");
    });
  });

  describe("updateAlertStatus", () => {
    const mockAlert = {
      id: "alert-1",
      deviceId: "dev-uuid-1",
      severity: AlertSeverity.WARNING,
      status: AlertStatus.OPEN,
      title: "High Temperature Alert",
      message: "Temperature exceeded threshold",
      triggeredValue: 5.5,
      thresholdValue: 4.0,
      resolvedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      device: mockDevice,
    };

    it("throws 404 if alert does not exist", async () => {
      (iotRepository.findAlertById as jest.Mock).mockResolvedValue(null);

      await expect(
        iotService.updateAlertStatus("owner-user-1", "STORAGE_OWNER", "unknown-alert", {
          status: "ACKNOWLEDGED",
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Storage alert not found",
      });
    });

    it("throws 403 if caller is not facility owner and not ADMIN", async () => {
      (iotRepository.findAlertById as jest.Mock).mockResolvedValue(mockAlert);

      await expect(
        iotService.updateAlertStatus("farmer-user", "FARMER", "alert-1", {
          status: "ACKNOWLEDGED",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to update this alert",
      });
    });

    it("allows facility owner to acknowledge and resolve alert", async () => {
      (iotRepository.findAlertById as jest.Mock).mockResolvedValue(mockAlert);
      (iotRepository.updateAlertStatus as jest.Mock).mockResolvedValue({
        ...mockAlert,
        status: AlertStatus.ACKNOWLEDGED,
      });

      const ackResult = await iotService.updateAlertStatus(
        "owner-user-1",
        "STORAGE_OWNER",
        "alert-1",
        { status: "ACKNOWLEDGED" },
      );
      expect(ackResult.status).toBe("ACKNOWLEDGED");
      expect(iotRepository.updateAlertStatus).toHaveBeenCalledWith(
        "alert-1",
        AlertStatus.ACKNOWLEDGED,
        null,
      );

      (iotRepository.updateAlertStatus as jest.Mock).mockResolvedValue({
        ...mockAlert,
        status: AlertStatus.RESOLVED,
        resolvedAt: new Date(),
      });

      const resolveResult = await iotService.updateAlertStatus(
        "owner-user-1",
        "STORAGE_OWNER",
        "alert-1",
        { status: "RESOLVED" },
      );
      expect(resolveResult.status).toBe("RESOLVED");
      expect(iotRepository.updateAlertStatus).toHaveBeenCalledWith(
        "alert-1",
        AlertStatus.RESOLVED,
        expect.any(Date),
      );
    });
  });

  describe("getAlert", () => {
    const mockAlert = {
      id: "alert-100",
      deviceId: "dev-uuid-1",
      severity: AlertSeverity.WARNING,
      status: AlertStatus.OPEN,
      title: "High Temperature Alert",
      message: "Temperature exceeded threshold",
      triggeredValue: 6.5,
      thresholdValue: 4.0,
      resolvedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      device: mockDevice,
    };

    it("throws 404 if alert is not found", async () => {
      (iotRepository.findAlertById as jest.Mock).mockResolvedValue(null);

      await expect(
        iotService.getAlert("owner-user-1", "STORAGE_OWNER", "unknown-alert"),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: "Storage alert not found",
      });
    });

    it("throws 403 if user is unauthorized", async () => {
      (iotRepository.findAlertById as jest.Mock).mockResolvedValue(mockAlert);
      (iotRepository.hasUserBookingAccess as jest.Mock).mockResolvedValue(false);

      await expect(
        iotService.getAlert("unauthorized-user", "FARMER", "alert-100"),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to view this alert",
      });
    });

    it("allows facility owner, booked farmer, and ADMIN to view alert", async () => {
      (iotRepository.findAlertById as jest.Mock).mockResolvedValue(mockAlert);

      // Facility owner
      const ownerRes = await iotService.getAlert("owner-user-1", "STORAGE_OWNER", "alert-100");
      expect(ownerRes.id).toBe("alert-100");

      // Booked farmer
      (iotRepository.hasUserBookingAccess as jest.Mock).mockResolvedValue(true);
      const farmerRes = await iotService.getAlert("farmer-user-1", "FARMER", "alert-100");
      expect(farmerRes.id).toBe("alert-100");

      // ADMIN
      const adminRes = await iotService.getAlert("admin-user-1", "ADMIN", "alert-100");
      expect(adminRes.id).toBe("alert-100");
    });
  });

  describe("resolveAlert", () => {
    it("delegates to updateAlertStatus with RESOLVED status", async () => {
      const mockAlert = {
        id: "alert-101",
        deviceId: "dev-uuid-1",
        severity: AlertSeverity.WARNING,
        status: AlertStatus.RESOLVED,
        title: "High Temperature Alert",
        message: "Temperature exceeded threshold",
        triggeredValue: 6.5,
        thresholdValue: 4.0,
        resolvedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        device: mockDevice,
      };

      (iotRepository.findAlertById as jest.Mock).mockResolvedValue(mockAlert);
      (iotRepository.updateAlertStatus as jest.Mock).mockResolvedValue(mockAlert);

      const result = await iotService.resolveAlert("owner-user-1", "STORAGE_OWNER", "alert-101");
      expect(result.status).toBe("RESOLVED");
      expect(iotRepository.updateAlertStatus).toHaveBeenCalledWith(
        "alert-101",
        AlertStatus.RESOLVED,
        expect.any(Date),
      );
    });
  });

  describe("getTelemetry (Global)", () => {
    const mockReading = {
      id: "reading-1",
      deviceId: "dev-uuid-1",
      temperature: 3.5,
      humidity: 86.0,
      co2: null,
      oxygen: null,
      doorOpen: false,
      powerOn: true,
      recordedAt: new Date(),
    };

    it("queries global telemetry with role-based scoping and pagination", async () => {
      (iotRepository.listTelemetryGlobal as jest.Mock).mockResolvedValue([[mockReading], 1]);

      const result = await iotService.getTelemetry("admin-user-1", "ADMIN", {
        page: 1,
        pageSize: 20,
        metric: "temperature",
      });

      expect(result.items.length).toBe(1);
      expect(result.total).toBe(1);
      expect(result.items[0]?.temperature).toBe(3.5);
      expect(iotRepository.listTelemetryGlobal).toHaveBeenCalledWith(
        expect.objectContaining({
          metric: "temperature",
        }),
        { page: 1, pageSize: 20 },
      );
    });

    it("throws 403 for unauthorized facility query", async () => {
      (iotRepository.listFacilityIdsForOwner as jest.Mock).mockResolvedValue(["fac-1"]);

      await expect(
        iotService.getTelemetry("owner-user-1", "STORAGE_OWNER", {
          facilityId: "unowned-fac",
        }),
      ).rejects.toMatchObject({
        statusCode: 403,
        message: "You are not authorized to view telemetry for this facility",
      });
    });
  });

  describe("getLatestTelemetryGlobal", () => {
    it("delegates to getLatestTelemetry if deviceId provided", async () => {
      (iotRepository.findDeviceById as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.getLatestReading as jest.Mock).mockResolvedValue(null);
      (iotRepository.countActiveAlertsForDevice as jest.Mock).mockResolvedValue(0);

      const res = await iotService.getLatestTelemetryGlobal("admin-user-1", "ADMIN", {
        deviceId: "dev-uuid-1",
      });

      expect(res.device.id).toBe("dev-uuid-1");
    });

    it("finds latest reading by facilityId", async () => {
      (iotRepository.listFacilityIdsForOwner as jest.Mock).mockResolvedValue(["fac-1"]);
      (iotRepository.findLatestReadingGlobal as jest.Mock).mockResolvedValue({
        id: "r-1",
        deviceId: "dev-uuid-1",
        temperature: 2.5,
        humidity: 88,
        co2: null,
        oxygen: null,
        doorOpen: false,
        powerOn: true,
        recordedAt: new Date(),
        device: mockDevice,
      });
      (iotRepository.findDeviceById as jest.Mock).mockResolvedValue(mockDevice);
      (iotRepository.getLatestReading as jest.Mock).mockResolvedValue({
        id: "r-1",
        deviceId: "dev-uuid-1",
        temperature: 2.5,
        humidity: 88,
        co2: null,
        oxygen: null,
        doorOpen: false,
        powerOn: true,
        recordedAt: new Date(),
      });
      (iotRepository.countActiveAlertsForDevice as jest.Mock).mockResolvedValue(0);

      const res = await iotService.getLatestTelemetryGlobal("owner-user-1", "STORAGE_OWNER", {
        facilityId: "fac-1",
      });

      expect(res.device.id).toBe("dev-uuid-1");
      expect(res.latestReading?.temperature).toBe(2.5);
    });
  });
});
