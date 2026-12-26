import { AlertSeverity, AlertStatus, BookingStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

export const deviceInclude = {
  facility: {
    select: {
      id: true,
      name: true,
      ownerId: true,
      temperatureMin: true,
      temperatureMax: true,
      humidityMin: true,
      humidityMax: true,
      owner: {
        select: {
          id: true,
          userId: true,
        },
      },
    },
  },
  chamber: {
    select: {
      id: true,
      name: true,
      temperatureMin: true,
      temperatureMax: true,
      humidityMin: true,
      humidityMax: true,
    },
  },
} as const;

export const alertInclude = {
  device: {
    select: {
      id: true,
      deviceId: true,
      name: true,
      facilityId: true,
      chamberId: true,
      facility: {
        select: {
          id: true,
          name: true,
          owner: {
            select: {
              id: true,
              userId: true,
            },
          },
        },
      },
      chamber: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
} as const;

export const iotRepository = {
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

  async findChamber(chamberId: string, tx: Prisma.TransactionClient | typeof prisma = prisma) {
    return tx.storageChamber.findUnique({
      where: { id: chamberId },
    });
  },

  async findDeviceById(id: string, tx: Prisma.TransactionClient | typeof prisma = prisma) {
    return tx.sensorDevice.findUnique({
      where: { id },
      include: deviceInclude,
    });
  },

  async findDeviceByHardwareId(
    deviceId: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.sensorDevice.findUnique({
      where: { deviceId },
      include: deviceInclude,
    });
  },

  async createDevice(
    data: Prisma.SensorDeviceCreateInput,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.sensorDevice.create({
      data,
      include: deviceInclude,
    });
  },

  async updateDevice(
    id: string,
    data: Prisma.SensorDeviceUpdateInput,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.sensorDevice.update({
      where: { id },
      data,
      include: deviceInclude,
    });
  },

  async listDevices(
    filter: {
      facilityId?: string;
      chamberId?: string;
      facilityIds?: string[];
      isActive?: boolean;
    },
    options: { page: number; pageSize: number },
  ) {
    const skip = (options.page - 1) * options.pageSize;
    const take = options.pageSize;

    const where: Prisma.SensorDeviceWhereInput = {
      ...(filter.facilityId ? { facilityId: filter.facilityId } : {}),
      ...(filter.chamberId ? { chamberId: filter.chamberId } : {}),
      ...(filter.facilityIds ? { facilityId: { in: filter.facilityIds } } : {}),
      ...(filter.isActive !== undefined ? { isActive: filter.isActive } : {}),
    };

    return prisma.$transaction([
      prisma.sensorDevice.findMany({
        where,
        include: deviceInclude,
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.sensorDevice.count({ where }),
    ]);
  },

  async createReading(
    data: Prisma.SensorReadingCreateInput,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    const reading = await tx.sensorReading.create({
      data,
    });

    if (data.recordedAt) {
      await tx.sensorDevice.update({
        where: { id: (data.device as { connect: { id: string } }).connect.id },
        data: { lastSeenAt: data.recordedAt },
      });
    }

    return reading;
  },

  async getLatestReading(deviceId: string, tx: Prisma.TransactionClient | typeof prisma = prisma) {
    return tx.sensorReading.findFirst({
      where: { deviceId },
      orderBy: { recordedAt: "desc" },
    });
  },

  async listTelemetry(
    deviceId: string,
    options: { page: number; pageSize: number; startDate?: Date; endDate?: Date },
  ) {
    const skip = (options.page - 1) * options.pageSize;
    const take = options.pageSize;

    const where: Prisma.SensorReadingWhereInput = {
      deviceId,
      ...(options.startDate || options.endDate
        ? {
            recordedAt: {
              ...(options.startDate ? { gte: options.startDate } : {}),
              ...(options.endDate ? { lte: options.endDate } : {}),
            },
          }
        : {}),
    };

    return prisma.$transaction([
      prisma.sensorReading.findMany({
        where,
        orderBy: { recordedAt: "desc" },
        skip,
        take,
      }),
      prisma.sensorReading.count({ where }),
    ]);
  },

  async listTelemetryGlobal(
    filter: {
      deviceId?: string;
      chamberId?: string;
      facilityId?: string;
      facilityIds?: string[];
      metric?: "temperature" | "humidity" | "co2" | "oxygen";
      startDate?: Date;
      endDate?: Date;
    },
    options: { page: number; pageSize: number },
  ) {
    const skip = (options.page - 1) * options.pageSize;
    const take = options.pageSize;

    const deviceWhere: Prisma.SensorDeviceWhereInput = {
      ...(filter.deviceId ? { id: filter.deviceId } : {}),
      ...(filter.chamberId ? { chamberId: filter.chamberId } : {}),
      ...(filter.facilityId ? { facilityId: filter.facilityId } : {}),
      ...(filter.facilityIds ? { facilityId: { in: filter.facilityIds } } : {}),
    };

    const metricWhere: Prisma.SensorReadingWhereInput = {};
    if (filter.metric === "temperature") {
      metricWhere.temperature = { not: null };
    } else if (filter.metric === "humidity") {
      metricWhere.humidity = { not: null };
    } else if (filter.metric === "co2") {
      metricWhere.co2 = { not: null };
    } else if (filter.metric === "oxygen") {
      metricWhere.oxygen = { not: null };
    }

    const where: Prisma.SensorReadingWhereInput = {
      ...(Object.keys(deviceWhere).length > 0 ? { device: deviceWhere } : {}),
      ...metricWhere,
      ...(filter.startDate || filter.endDate
        ? {
            recordedAt: {
              ...(filter.startDate ? { gte: filter.startDate } : {}),
              ...(filter.endDate ? { lte: filter.endDate } : {}),
            },
          }
        : {}),
    };

    return prisma.$transaction([
      prisma.sensorReading.findMany({
        where,
        orderBy: { recordedAt: "desc" },
        skip,
        take,
      }),
      prisma.sensorReading.count({ where }),
    ]);
  },

  async findLatestReadingGlobal(
    filter: {
      deviceId?: string;
      chamberId?: string;
      facilityId?: string;
      facilityIds?: string[];
    },
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    const deviceWhere: Prisma.SensorDeviceWhereInput = {
      ...(filter.deviceId ? { id: filter.deviceId } : {}),
      ...(filter.chamberId ? { chamberId: filter.chamberId } : {}),
      ...(filter.facilityId ? { facilityId: filter.facilityId } : {}),
      ...(filter.facilityIds ? { facilityId: { in: filter.facilityIds } } : {}),
    };

    return tx.sensorReading.findFirst({
      where: Object.keys(deviceWhere).length > 0 ? { device: deviceWhere } : {},
      include: {
        device: {
          include: deviceInclude,
        },
      },
      orderBy: { recordedAt: "desc" },
    });
  },

  async createAlert(
    data: Prisma.StorageAlertCreateInput,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.storageAlert.create({
      data,
      include: alertInclude,
    });
  },

  async findOpenAlerts(
    deviceId: string,
    titlePrefix: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.storageAlert.findMany({
      where: {
        deviceId,
        status: AlertStatus.OPEN,
        title: { startsWith: titlePrefix },
      },
    });
  },

  async resolveAlerts(
    deviceId: string,
    titlePrefix: string,
    resolvedAt: Date,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.storageAlert.updateMany({
      where: {
        deviceId,
        status: AlertStatus.OPEN,
        title: { startsWith: titlePrefix },
      },
      data: {
        status: AlertStatus.RESOLVED,
        resolvedAt,
      },
    });
  },

  async listAlerts(
    filter: {
      facilityId?: string;
      facilityIds?: string[];
      deviceId?: string;
      status?: AlertStatus;
      severity?: AlertSeverity;
    },
    options: { page: number; pageSize: number },
  ) {
    const skip = (options.page - 1) * options.pageSize;
    const take = options.pageSize;

    const where: Prisma.StorageAlertWhereInput = {
      ...(filter.deviceId ? { deviceId: filter.deviceId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.severity ? { severity: filter.severity } : {}),
      ...(filter.facilityId
        ? { device: { facilityId: filter.facilityId } }
        : filter.facilityIds
          ? { device: { facilityId: { in: filter.facilityIds } } }
          : {}),
    };

    return prisma.$transaction([
      prisma.storageAlert.findMany({
        where,
        include: alertInclude,
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.storageAlert.count({ where }),
    ]);
  },

  async findAlertById(id: string, tx: Prisma.TransactionClient | typeof prisma = prisma) {
    return tx.storageAlert.findUnique({
      where: { id },
      include: alertInclude,
    });
  },

  async updateAlertStatus(
    id: string,
    status: AlertStatus,
    resolvedAt: Date | null,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.storageAlert.update({
      where: { id },
      data: {
        status,
        ...(resolvedAt !== undefined ? { resolvedAt } : {}),
      },
      include: alertInclude,
    });
  },

  async countActiveAlertsForDevice(
    deviceId: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.storageAlert.count({
      where: {
        deviceId,
        status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] },
      },
    });
  },

  async hasUserBookingAccess(
    userId: string,
    facilityId: string,
    chamberId?: string | null,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    const booking = await tx.storageBooking.findFirst({
      where: {
        farmerId: userId,
        facilityId,
        ...(chamberId ? { chamberId } : {}),
        status: {
          in: [BookingStatus.CONFIRMED, BookingStatus.ACTIVE, BookingStatus.COMPLETED],
        },
      },
    });

    return Boolean(booking);
  },

  async listFacilityIdsForOwner(
    userId: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    const facilities = await tx.storageFacility.findMany({
      where: {
        owner: { userId },
      },
      select: { id: true },
    });

    return facilities.map((f) => f.id);
  },

  async listFacilityIdsForFarmer(
    userId: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    const bookings = await tx.storageBooking.findMany({
      where: {
        farmerId: userId,
        status: {
          in: [BookingStatus.CONFIRMED, BookingStatus.ACTIVE, BookingStatus.COMPLETED],
        },
      },
      select: { facilityId: true },
      distinct: ["facilityId"],
    });

    return bookings.map((b) => b.facilityId);
  },
};
