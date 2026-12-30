import { AlertSeverity, AlertStatus, NotificationType } from "@prisma/client";
import type {
  AlertListResponseDto,
  AlertQueryParams,
  ClimateConditionStatus,
  DeviceListResponseDto,
  DeviceQueryParams,
  GlobalTelemetryQueryParams,
  IngestTelemetryRequest,
  LatestTelemetryDto,
  LatestTelemetryQueryParams,
  RegisterDeviceRequest,
  SensorDeviceDto,
  SensorReadingDto,
  StorageAlertDto,
  TelemetryHistoryResponseDto,
  TelemetryQueryParams,
  ThresholdBoundsDto,
  UpdateAlertStatusRequest,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { notificationService } from "../notifications/notification.service";
import { iotRepository } from "./iot.repository";
import { mergeCommodityBands, normalizeCommodityKey } from "./commodity-safe-bands";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function mapDevice(
  device: NonNullable<Awaited<ReturnType<typeof iotRepository.findDeviceById>>>,
): SensorDeviceDto {
  return {
    id: device.id,
    facilityId: device.facilityId,
    facilityName: device.facility?.name,
    chamberId: device.chamberId,
    chamberName: device.chamber?.name,
    deviceId: device.deviceId,
    name: device.name,
    deviceType: device.deviceType,
    isActive: device.isActive,
    lastSeenAt: device.lastSeenAt,
    createdAt: device.createdAt,
    updatedAt: device.updatedAt,
  };
}

function mapReading(
  reading: NonNullable<Awaited<ReturnType<typeof iotRepository.getLatestReading>>>,
): SensorReadingDto {
  return {
    id: reading.id,
    deviceId: reading.deviceId,
    temperature: reading.temperature !== null ? Number(reading.temperature) : null,
    humidity: reading.humidity !== null ? Number(reading.humidity) : null,
    co2: reading.co2 !== null ? Number(reading.co2) : null,
    oxygen: reading.oxygen !== null ? Number(reading.oxygen) : null,
    doorOpen: reading.doorOpen,
    powerOn: reading.powerOn,
    recordedAt: reading.recordedAt,
  };
}

function mapAlert(
  alert: NonNullable<Awaited<ReturnType<typeof iotRepository.findAlertById>>>,
): StorageAlertDto {
  return {
    id: alert.id,
    deviceId: alert.deviceId,
    deviceName: alert.device?.name,
    facilityId: alert.device?.facilityId,
    facilityName: alert.device?.facility?.name,
    chamberId: alert.device?.chamberId,
    chamberName: alert.device?.chamber?.name,
    severity: alert.severity as "INFO" | "WARNING" | "CRITICAL",
    status: alert.status as "OPEN" | "ACKNOWLEDGED" | "RESOLVED",
    title: alert.title,
    message: alert.message,
    triggeredValue: alert.triggeredValue !== null ? Number(alert.triggeredValue) : null,
    thresholdValue: alert.thresholdValue !== null ? Number(alert.thresholdValue) : null,
    resolvedAt: alert.resolvedAt,
    createdAt: alert.createdAt,
    updatedAt: alert.updatedAt,
  };
}

async function resolveThresholds(
  device: NonNullable<Awaited<ReturnType<typeof iotRepository.findDeviceById>>>,
): Promise<ThresholdBoundsDto> {
  const chamber = device.chamber;
  const facility = device.facility;

  const fallback: ThresholdBoundsDto = {
    temperatureMin:
      chamber?.temperatureMin !== null && chamber?.temperatureMin !== undefined
        ? Number(chamber.temperatureMin)
        : facility?.temperatureMin !== null && facility?.temperatureMin !== undefined
          ? Number(facility.temperatureMin)
          : null,
    temperatureMax:
      chamber?.temperatureMax !== null && chamber?.temperatureMax !== undefined
        ? Number(chamber.temperatureMax)
        : facility?.temperatureMax !== null && facility?.temperatureMax !== undefined
          ? Number(facility.temperatureMax)
          : null,
    humidityMin:
      chamber?.humidityMin !== null && chamber?.humidityMin !== undefined
        ? Number(chamber.humidityMin)
        : facility?.humidityMin !== null && facility?.humidityMin !== undefined
          ? Number(facility.humidityMin)
          : null,
    humidityMax:
      chamber?.humidityMax !== null && chamber?.humidityMax !== undefined
        ? Number(chamber.humidityMax)
        : facility?.humidityMax !== null && facility?.humidityMax !== undefined
          ? Number(facility.humidityMax)
          : null,
  };
  if (!facility) return fallback;
  const now = new Date();
  const bookings = await prisma.storageBooking.findMany({
    where: {
      facilityId: facility.id,
      ...(chamber?.id ? { chamberId: chamber.id } : {}),
      status: { in: ["CONFIRMED", "ACTIVE"] },
      startDate: { lte: now },
      expectedEndDate: { gte: now },
    },
    select: { crop: { select: { name: true } } },
  });
  const commodityKeys = [
    ...new Set(
      bookings
        .map((booking) => normalizeCommodityKey(booking.crop.name))
        .filter((key): key is string => key !== null),
    ),
  ];
  if (commodityKeys.length === 0) return fallback;
  const bands = await prisma.commoditySafeBand.findMany({
    where: { commodityKey: { in: commodityKeys }, isActive: true },
  });
  return mergeCommodityBands(
    fallback,
    bands.map((band) => ({
      temperatureMin: Number(band.temperatureMin),
      temperatureMax: Number(band.temperatureMax),
      humidityMin: Number(band.humidityMin),
      humidityMax: Number(band.humidityMax),
    })),
  );
}

export const iotService = {
  async registerDevice(
    userId: string,
    userRole: string,
    input: RegisterDeviceRequest,
  ): Promise<SensorDeviceDto> {
    const facility = await iotRepository.findFacility(input.facilityId);
    if (!facility) {
      throw notFound("Storage facility");
    }

    // Authorization: only the facility owner or ADMIN can register devices
    if (userRole !== "ADMIN" && userRole !== "SUPER_ADMIN" && facility.owner?.userId !== userId) {
      throw new AppError("You are not authorized to register devices for this facility", {
        code: "FORBIDDEN",
        statusCode: 403,
      });
    }

    // Chamber validation if specified
    if (input.chamberId) {
      const chamber = await iotRepository.findChamber(input.chamberId);
      if (!chamber || chamber.facilityId !== facility.id) {
        throw new AppError("Chamber does not belong to this facility", {
          code: "BAD_REQUEST",
          statusCode: 400,
        });
      }
    }

    // Unique deviceId hardware identifier
    const existing = await iotRepository.findDeviceByHardwareId(input.deviceId);
    if (existing) {
      throw new AppError("A device with this hardware ID is already registered", {
        code: "CONFLICT",
        statusCode: 409,
      });
    }

    const device = await iotRepository.createDevice({
      deviceId: input.deviceId,
      name: input.name,
      deviceType: input.deviceType,
      facility: { connect: { id: input.facilityId } },
      ...(input.chamberId ? { chamber: { connect: { id: input.chamberId } } } : {}),
    });

    return mapDevice(device);
  },

  async getDevice(userId: string, userRole: string, deviceId: string): Promise<SensorDeviceDto> {
    const device =
      (await iotRepository.findDeviceById(deviceId)) ??
      (await iotRepository.findDeviceByHardwareId(deviceId));

    if (!device) {
      throw notFound("Sensor device");
    }

    // Authorization check
    if (userRole === "ADMIN" || userRole === "SUPER_ADMIN") {
      return mapDevice(device);
    }

    if (device.facility?.owner?.userId === userId) {
      return mapDevice(device);
    }

    if (userRole === "FARMER") {
      const hasAccess = await iotRepository.hasUserBookingAccess(
        userId,
        device.facilityId,
        device.chamberId,
      );
      if (hasAccess) {
        return mapDevice(device);
      }
    }

    throw new AppError("You are not authorized to view this sensor device", {
      code: "FORBIDDEN",
      statusCode: 403,
    });
  },

  async listDevices(
    userId: string,
    userRole: string,
    query: DeviceQueryParams,
  ): Promise<DeviceListResponseDto> {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));

    let facilityIds: string[] | undefined;

    if (userRole === "ADMIN" || userRole === "SUPER_ADMIN") {
      facilityIds = undefined;
    } else if (userRole === "STORAGE_OWNER") {
      facilityIds = await iotRepository.listFacilityIdsForOwner(userId);
      if (query.facilityId && !facilityIds.includes(query.facilityId)) {
        return { items: [], total: 0, page, pageSize };
      }
    } else if (userRole === "FARMER") {
      facilityIds = await iotRepository.listFacilityIdsForFarmer(userId);
      if (query.facilityId && !facilityIds.includes(query.facilityId)) {
        return { items: [], total: 0, page, pageSize };
      }
    } else {
      return { items: [], total: 0, page, pageSize };
    }

    const [items, total] = await iotRepository.listDevices(
      {
        facilityId: query.facilityId,
        chamberId: query.chamberId,
        facilityIds,
      },
      { page, pageSize },
    );

    return {
      items: items.map(mapDevice),
      total,
      page,
      pageSize,
    };
  },

  async ingestTelemetry(
    userId: string,
    userRole: string,
    input: IngestTelemetryRequest,
  ): Promise<SensorReadingDto> {
    const device =
      (await iotRepository.findDeviceByHardwareId(input.deviceId)) ??
      (await iotRepository.findDeviceById(input.deviceId));

    if (!device) {
      throw notFound("Sensor device");
    }

    if (!device.isActive) {
      throw new AppError("Cannot ingest telemetry for inactive device", {
        code: "BAD_REQUEST",
        statusCode: 400,
      });
    }

    // Authorization check: Facility owner or ADMIN can submit telemetry
    if (
      userRole !== "ADMIN" &&
      userRole !== "SUPER_ADMIN" &&
      device.facility?.owner?.userId !== userId
    ) {
      throw new AppError("You are not authorized to submit telemetry for this device", {
        code: "FORBIDDEN",
        statusCode: 403,
      });
    }

    const recordedAt = input.recordedAt ? new Date(input.recordedAt) : new Date();
    if (isNaN(recordedAt.getTime())) {
      throw new AppError("Invalid timestamp format for recordedAt", {
        code: "BAD_REQUEST",
        statusCode: 400,
      });
    }
    if (recordedAt.getTime() > Date.now() + 5 * 60 * 1000) {
      throw new AppError("Telemetry timestamp cannot be more than five minutes in the future", {
        code: "TELEMETRY_TIMESTAMP_INVALID",
        statusCode: 422,
      });
    }

    // 1. Persist sensor reading
    const reading = await iotRepository.createReading({
      device: { connect: { id: device.id } },
      temperature: input.temperature !== undefined ? input.temperature : null,
      humidity: input.humidity !== undefined ? input.humidity : null,
      co2: input.co2 !== undefined ? input.co2 : null,
      oxygen: input.oxygen !== undefined ? input.oxygen : null,
      doorOpen: input.doorOpen !== undefined ? input.doorOpen : null,
      powerOn: input.powerOn !== undefined ? input.powerOn : null,
      recordedAt,
    });

    // 2. Evaluate thresholds
    const thresholds = await resolveThresholds(device);
    const locationName = device.chamber?.name
      ? `${device.chamber.name} (${device.facility.name})`
      : device.facility.name;
    const ownerUserId = device.facility.owner?.userId;

    if (input.doorOpen === true) {
      const doorOpenSince = device.doorOpenSince ?? new Date();
      if (!device.doorOpenSince) {
        await prisma.sensorDevice.update({
          where: { id: device.id },
          data: { doorOpenSince },
        });
      } else if (Date.now() - doorOpenSince.getTime() >= 5 * 60 * 1000) {
        const existing = await iotRepository.findOpenAlerts(device.id, "Door Open Excursion");
        if (existing.length === 0) {
          const title = "Door Open Excursion";
          const message = `Storage door remained open for at least five minutes in ${locationName}.`;
          await iotRepository.createAlert({
            device: { connect: { id: device.id } },
            severity: AlertSeverity.WARNING,
            status: AlertStatus.OPEN,
            title,
            message,
          });
          if (ownerUserId) {
            await notificationService.createNotification(
              {
                userId: ownerUserId,
                type: NotificationType.IOT,
                title: `Cold-Chain Alert: ${title}`,
                message,
                data: { deviceId: device.id, facilityId: device.facilityId, metric: "doorOpen" },
              },
              { preventDuplicates: true, referenceId: `alert:${device.id}:door_open` },
            );
          }
        }
      }
    } else if (input.doorOpen === false && device.doorOpenSince) {
      await prisma.sensorDevice.update({
        where: { id: device.id },
        data: { doorOpenSince: null },
      });
      await iotRepository.resolveAlerts(device.id, "Door Open Excursion", recordedAt);
    }

    // A. Temperature threshold evaluation
    if (input.temperature !== undefined && input.temperature !== null) {
      const temp = input.temperature;

      if (thresholds.temperatureMax !== null && temp > thresholds.temperatureMax) {
        // High temperature breach!
        const breachDiff = temp - thresholds.temperatureMax;
        const severity: AlertSeverity =
          breachDiff >= 5 ? AlertSeverity.CRITICAL : AlertSeverity.WARNING;
        const title = "High Temperature Alert";
        const message = `Temperature of ${temp}°C exceeded maximum threshold of ${thresholds.temperatureMax}°C in ${locationName}.`;

        await iotRepository.createAlert({
          device: { connect: { id: device.id } },
          severity,
          status: AlertStatus.OPEN,
          title,
          message,
          triggeredValue: temp,
          thresholdValue: thresholds.temperatureMax,
        });

        if (ownerUserId) {
          try {
            await notificationService.createNotification(
              {
                userId: ownerUserId,
                type: NotificationType.IOT,
                title: `Cold-Chain Alert: ${title}`,
                message,
                data: {
                  deviceId: device.id,
                  facilityId: device.facilityId,
                  chamberId: device.chamberId,
                  metric: "temperature",
                  value: temp,
                  threshold: thresholds.temperatureMax,
                  severity,
                },
              },
              {
                preventDuplicates: true,
                referenceId: `alert:${device.id}:temp_high`,
              },
            );
          } catch (err) {
            console.error("Failed to dispatch high temperature notification:", err);
          }
        }
      } else if (thresholds.temperatureMin !== null && temp < thresholds.temperatureMin) {
        // Low temperature breach!
        const breachDiff = thresholds.temperatureMin - temp;
        const severity: AlertSeverity =
          breachDiff >= 5 ? AlertSeverity.CRITICAL : AlertSeverity.WARNING;
        const title = "Low Temperature Alert";
        const message = `Temperature of ${temp}°C dropped below minimum threshold of ${thresholds.temperatureMin}°C in ${locationName}.`;

        await iotRepository.createAlert({
          device: { connect: { id: device.id } },
          severity,
          status: AlertStatus.OPEN,
          title,
          message,
          triggeredValue: temp,
          thresholdValue: thresholds.temperatureMin,
        });

        if (ownerUserId) {
          try {
            await notificationService.createNotification(
              {
                userId: ownerUserId,
                type: NotificationType.IOT,
                title: `Cold-Chain Alert: ${title}`,
                message,
                data: {
                  deviceId: device.id,
                  facilityId: device.facilityId,
                  chamberId: device.chamberId,
                  metric: "temperature",
                  value: temp,
                  threshold: thresholds.temperatureMin,
                  severity,
                },
              },
              {
                preventDuplicates: true,
                referenceId: `alert:${device.id}:temp_low`,
              },
            );
          } catch (err) {
            console.error("Failed to dispatch low temperature notification:", err);
          }
        }
      } else {
        // Temperature returned to normal: Failure-to-recovery!
        await iotRepository.resolveAlerts(device.id, "High Temperature Alert", new Date());
        await iotRepository.resolveAlerts(device.id, "Low Temperature Alert", new Date());
      }
    }

    // B. Humidity threshold evaluation
    if (input.humidity !== undefined && input.humidity !== null) {
      const hum = input.humidity;

      if (thresholds.humidityMax !== null && hum > thresholds.humidityMax) {
        const title = "High Humidity Alert";
        const message = `Humidity of ${hum}% exceeded maximum threshold of ${thresholds.humidityMax}% in ${locationName}.`;

        await iotRepository.createAlert({
          device: { connect: { id: device.id } },
          severity: AlertSeverity.WARNING,
          status: AlertStatus.OPEN,
          title,
          message,
          triggeredValue: hum,
          thresholdValue: thresholds.humidityMax,
        });

        if (ownerUserId) {
          try {
            await notificationService.createNotification(
              {
                userId: ownerUserId,
                type: NotificationType.IOT,
                title: `Cold-Chain Alert: ${title}`,
                message,
                data: {
                  deviceId: device.id,
                  facilityId: device.facilityId,
                  chamberId: device.chamberId,
                  metric: "humidity",
                  value: hum,
                  threshold: thresholds.humidityMax,
                  severity: AlertSeverity.WARNING,
                },
              },
              {
                preventDuplicates: true,
                referenceId: `alert:${device.id}:hum_high`,
              },
            );
          } catch (err) {
            console.error("Failed to dispatch high humidity notification:", err);
          }
        }
      } else if (thresholds.humidityMin !== null && hum < thresholds.humidityMin) {
        const title = "Low Humidity Alert";
        const message = `Humidity of ${hum}% dropped below minimum threshold of ${thresholds.humidityMin}% in ${locationName}.`;

        await iotRepository.createAlert({
          device: { connect: { id: device.id } },
          severity: AlertSeverity.WARNING,
          status: AlertStatus.OPEN,
          title,
          message,
          triggeredValue: hum,
          thresholdValue: thresholds.humidityMin,
        });

        if (ownerUserId) {
          try {
            await notificationService.createNotification(
              {
                userId: ownerUserId,
                type: NotificationType.IOT,
                title: `Cold-Chain Alert: ${title}`,
                message,
                data: {
                  deviceId: device.id,
                  facilityId: device.facilityId,
                  chamberId: device.chamberId,
                  metric: "humidity",
                  value: hum,
                  threshold: thresholds.humidityMin,
                  severity: AlertSeverity.WARNING,
                },
              },
              {
                preventDuplicates: true,
                referenceId: `alert:${device.id}:hum_low`,
              },
            );
          } catch (err) {
            console.error("Failed to dispatch low humidity notification:", err);
          }
        }
      } else {
        // Humidity returned to normal: Failure-to-recovery!
        await iotRepository.resolveAlerts(device.id, "High Humidity Alert", new Date());
        await iotRepository.resolveAlerts(device.id, "Low Humidity Alert", new Date());
      }
    }

    return mapReading(reading);
  },

  async getLatestTelemetry(
    userId: string,
    userRole: string,
    deviceId: string,
  ): Promise<LatestTelemetryDto> {
    const device =
      (await iotRepository.findDeviceById(deviceId)) ??
      (await iotRepository.findDeviceByHardwareId(deviceId));

    if (!device) {
      throw notFound("Sensor device");
    }

    // Authorization
    if (
      userRole !== "ADMIN" &&
      userRole !== "SUPER_ADMIN" &&
      device.facility?.owner?.userId !== userId
    ) {
      if (userRole === "FARMER") {
        const hasAccess = await iotRepository.hasUserBookingAccess(
          userId,
          device.facilityId,
          device.chamberId,
        );
        if (!hasAccess) {
          throw new AppError("You are not authorized to view telemetry for this device", {
            code: "FORBIDDEN",
            statusCode: 403,
          });
        }
      } else {
        throw new AppError("You are not authorized to view telemetry for this device", {
          code: "FORBIDDEN",
          statusCode: 403,
        });
      }
    }

    const latestReading = await iotRepository.getLatestReading(device.id);
    const thresholds = await resolveThresholds(device);
    const activeAlertsCount = await iotRepository.countActiveAlertsForDevice(device.id);

    let conditionStatus: ClimateConditionStatus = "OPTIMAL";
    if (!device.isActive || !device.lastSeenAt) {
      conditionStatus = "OFFLINE";
    } else if (activeAlertsCount > 0) {
      const openAlerts = await iotRepository.findOpenAlerts(device.id, "");
      const hasCritical = openAlerts.some((a) => a.severity === AlertSeverity.CRITICAL);
      conditionStatus = hasCritical ? "CRITICAL" : "WARNING";
    }

    return {
      device: mapDevice(device),
      latestReading: latestReading ? mapReading(latestReading) : null,
      thresholds,
      conditionStatus,
      activeAlertsCount,
    };
  },

  async getTelemetryHistory(
    userId: string,
    userRole: string,
    deviceId: string,
    query: TelemetryQueryParams,
  ): Promise<TelemetryHistoryResponseDto> {
    const device =
      (await iotRepository.findDeviceById(deviceId)) ??
      (await iotRepository.findDeviceByHardwareId(deviceId));

    if (!device) {
      throw notFound("Sensor device");
    }

    // Authorization
    if (
      userRole !== "ADMIN" &&
      userRole !== "SUPER_ADMIN" &&
      device.facility?.owner?.userId !== userId
    ) {
      if (userRole === "FARMER") {
        const hasAccess = await iotRepository.hasUserBookingAccess(
          userId,
          device.facilityId,
          device.chamberId,
        );
        if (!hasAccess) {
          throw new AppError("You are not authorized to view telemetry for this device", {
            code: "FORBIDDEN",
            statusCode: 403,
          });
        }
      } else {
        throw new AppError("You are not authorized to view telemetry for this device", {
          code: "FORBIDDEN",
          statusCode: 403,
        });
      }
    }

    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
    const startDate = query.startDate ? new Date(query.startDate) : undefined;
    const endDate = query.endDate ? new Date(query.endDate) : undefined;

    const [readings, total] = await iotRepository.listTelemetry(device.id, {
      page,
      pageSize,
      startDate,
      endDate,
    });

    return {
      deviceId: device.id,
      items: readings.map(mapReading),
      total,
      page,
      pageSize,
    };
  },

  async listAlerts(
    userId: string,
    userRole: string,
    query: AlertQueryParams,
  ): Promise<AlertListResponseDto> {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));

    let facilityIds: string[] | undefined;

    if (userRole === "ADMIN" || userRole === "SUPER_ADMIN") {
      facilityIds = undefined;
    } else if (userRole === "STORAGE_OWNER") {
      facilityIds = await iotRepository.listFacilityIdsForOwner(userId);
    } else if (userRole === "FARMER") {
      facilityIds = await iotRepository.listFacilityIdsForFarmer(userId);
    } else {
      return { items: [], total: 0, page, pageSize };
    }

    const [alerts, total] = await iotRepository.listAlerts(
      {
        facilityId: query.facilityId,
        facilityIds,
        deviceId: query.deviceId,
        status: query.status as AlertStatus | undefined,
        severity: query.severity as AlertSeverity | undefined,
      },
      { page, pageSize },
    );

    return {
      items: alerts.map(mapAlert),
      total,
      page,
      pageSize,
    };
  },

  async updateAlertStatus(
    userId: string,
    userRole: string,
    alertId: string,
    input: UpdateAlertStatusRequest,
  ): Promise<StorageAlertDto> {
    const alert = await iotRepository.findAlertById(alertId);
    if (!alert) {
      throw notFound("Storage alert");
    }

    // Authorization: only the facility owner or ADMIN can acknowledge or resolve alerts
    const isOwner = alert.device?.facility?.owner?.userId === userId;
    const isAdmin = userRole === "ADMIN" || userRole === "SUPER_ADMIN";

    if (!isOwner && !isAdmin) {
      throw new AppError("You are not authorized to update this alert", {
        code: "FORBIDDEN",
        statusCode: 403,
      });
    }

    const resolvedAt = input.status === "RESOLVED" ? new Date() : null;
    const updated = await iotRepository.updateAlertStatus(
      alertId,
      input.status as AlertStatus,
      resolvedAt,
    );

    return mapAlert(updated);
  },

  async getAlert(userId: string, userRole: string, alertId: string): Promise<StorageAlertDto> {
    const alert = await iotRepository.findAlertById(alertId);
    if (!alert) {
      throw notFound("Storage alert");
    }

    if (userRole === "ADMIN" || userRole === "SUPER_ADMIN") {
      return mapAlert(alert);
    }

    if (alert.device?.facility?.owner?.userId === userId) {
      return mapAlert(alert);
    }

    if (userRole === "FARMER") {
      const hasAccess = await iotRepository.hasUserBookingAccess(
        userId,
        alert.device.facilityId,
        alert.device.chamberId,
      );
      if (hasAccess) {
        return mapAlert(alert);
      }
    }

    throw new AppError("You are not authorized to view this alert", {
      code: "FORBIDDEN",
      statusCode: 403,
    });
  },

  async resolveAlert(userId: string, userRole: string, alertId: string): Promise<StorageAlertDto> {
    return this.updateAlertStatus(userId, userRole, alertId, { status: "RESOLVED" });
  },

  async getTelemetry(
    userId: string,
    userRole: string,
    query: GlobalTelemetryQueryParams,
  ): Promise<TelemetryHistoryResponseDto> {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
    const startDate = query.startDate ? new Date(query.startDate) : undefined;
    const endDate = query.endDate ? new Date(query.endDate) : undefined;

    const targetDeviceId = query.deviceId;
    let facilityIds: string[] | undefined;

    if (userRole === "ADMIN" || userRole === "SUPER_ADMIN") {
      facilityIds = query.facilityId ? [query.facilityId] : undefined;
    } else if (userRole === "STORAGE_OWNER") {
      const ownerFacilityIds = await iotRepository.listFacilityIdsForOwner(userId);
      if (query.facilityId && !ownerFacilityIds.includes(query.facilityId)) {
        throw new AppError("You are not authorized to view telemetry for this facility", {
          code: "FORBIDDEN",
          statusCode: 403,
        });
      }
      facilityIds = query.facilityId ? [query.facilityId] : ownerFacilityIds;
      if (targetDeviceId) {
        const dev = await iotRepository.findDeviceById(targetDeviceId);
        if (!dev || !ownerFacilityIds.includes(dev.facilityId)) {
          throw new AppError("You are not authorized to view telemetry for this device", {
            code: "FORBIDDEN",
            statusCode: 403,
          });
        }
      }
    } else if (userRole === "FARMER") {
      const farmerFacilityIds = await iotRepository.listFacilityIdsForFarmer(userId);
      if (query.facilityId && !farmerFacilityIds.includes(query.facilityId)) {
        throw new AppError("You are not authorized to view telemetry for this facility", {
          code: "FORBIDDEN",
          statusCode: 403,
        });
      }
      facilityIds = query.facilityId ? [query.facilityId] : farmerFacilityIds;

      if (query.chamberId) {
        const hasAccess = await iotRepository.hasUserBookingAccess(
          userId,
          query.facilityId ?? "",
          query.chamberId,
        );
        if (!hasAccess) {
          throw new AppError("You are not authorized to view telemetry for this chamber", {
            code: "FORBIDDEN",
            statusCode: 403,
          });
        }
      }

      if (targetDeviceId) {
        const dev = await iotRepository.findDeviceById(targetDeviceId);
        if (!dev) {
          throw notFound("Sensor device");
        }
        const hasAccess = await iotRepository.hasUserBookingAccess(
          userId,
          dev.facilityId,
          dev.chamberId,
        );
        if (!hasAccess) {
          throw new AppError("You are not authorized to view telemetry for this device", {
            code: "FORBIDDEN",
            statusCode: 403,
          });
        }
      }
    } else {
      throw new AppError("You are not authorized to view telemetry", {
        code: "FORBIDDEN",
        statusCode: 403,
      });
    }

    const [readings, total] = await iotRepository.listTelemetryGlobal(
      {
        deviceId: targetDeviceId,
        facilityId: query.facilityId,
        chamberId: query.chamberId,
        facilityIds,
        startDate,
        endDate,
        metric: query.metric,
      },
      { page, pageSize },
    );

    return {
      deviceId: targetDeviceId ?? "all",
      items: readings.map(mapReading),
      total,
      page,
      pageSize,
    };
  },

  async getLatestTelemetryGlobal(
    userId: string,
    userRole: string,
    query: LatestTelemetryQueryParams,
  ): Promise<LatestTelemetryDto> {
    if (query.deviceId) {
      return this.getLatestTelemetry(userId, userRole, query.deviceId);
    }

    let facilityIds: string[] | undefined;
    if (userRole === "ADMIN" || userRole === "SUPER_ADMIN") {
      facilityIds = query.facilityId ? [query.facilityId] : undefined;
    } else if (userRole === "STORAGE_OWNER") {
      const ownerFacilityIds = await iotRepository.listFacilityIdsForOwner(userId);
      if (query.facilityId && !ownerFacilityIds.includes(query.facilityId)) {
        throw new AppError("You are not authorized to view telemetry for this facility", {
          code: "FORBIDDEN",
          statusCode: 403,
        });
      }
      facilityIds = query.facilityId ? [query.facilityId] : ownerFacilityIds;
    } else if (userRole === "FARMER") {
      const farmerFacilityIds = await iotRepository.listFacilityIdsForFarmer(userId);
      if (query.facilityId && !farmerFacilityIds.includes(query.facilityId)) {
        throw new AppError("You are not authorized to view telemetry for this facility", {
          code: "FORBIDDEN",
          statusCode: 403,
        });
      }
      facilityIds = query.facilityId ? [query.facilityId] : farmerFacilityIds;
    } else {
      throw new AppError("You are not authorized to view telemetry", {
        code: "FORBIDDEN",
        statusCode: 403,
      });
    }

    const latestReading = await iotRepository.findLatestReadingGlobal({
      facilityId: query.facilityId,
      chamberId: query.chamberId,
      facilityIds,
    });

    if (!latestReading) {
      const [devices] = await iotRepository.listDevices(
        {
          facilityId: query.facilityId,
          chamberId: query.chamberId,
          facilityIds,
        },
        { page: 1, pageSize: 1 },
      );
      if (devices.length === 0) {
        throw notFound("No sensor device found for query");
      }
      return this.getLatestTelemetry(userId, userRole, devices[0]!.id);
    }

    return this.getLatestTelemetry(userId, userRole, latestReading.deviceId);
  },
};
