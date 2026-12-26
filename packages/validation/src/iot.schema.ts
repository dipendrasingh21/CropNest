import { z } from "zod";

export const registerDeviceSchema = z.object({
  facilityId: z.string().min(1, "Facility ID is required"),
  chamberId: z.string().min(1, "Chamber ID must be non-empty").optional(),
  deviceId: z.string().trim().min(2, "Device hardware ID must be at least 2 characters").max(50),
  name: z.string().trim().min(1, "Device name is required").max(100),
  deviceType: z.string().trim().min(1, "Device type is required").max(50),
});

export const updateDeviceSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
  chamberId: z.string().min(1).nullable().optional(),
});

export const ingestTelemetrySchema = z
  .object({
    deviceId: z.string().trim().min(1, "Device ID is required"),
    temperature: z
      .number()
      .min(-50, "Temperature cannot be below -50°C")
      .max(100, "Temperature cannot exceed 100°C")
      .optional(),
    humidity: z
      .number()
      .min(0, "Humidity cannot be below 0%")
      .max(100, "Humidity cannot exceed 100%")
      .optional(),
    co2: z
      .number()
      .min(0, "CO2 cannot be negative")
      .max(10000, "CO2 reading out of bounds")
      .optional(),
    oxygen: z
      .number()
      .min(0, "Oxygen cannot be below 0%")
      .max(100, "Oxygen cannot exceed 100%")
      .optional(),
    doorOpen: z.boolean().optional(),
    powerOn: z.boolean().optional(),
    recordedAt: z.string().datetime().optional(),
  })
  .refine(
    (data) =>
      data.temperature !== undefined ||
      data.humidity !== undefined ||
      data.co2 !== undefined ||
      data.oxygen !== undefined ||
      data.doorOpen !== undefined ||
      data.powerOn !== undefined,
    {
      message: "At least one telemetry measurement must be provided",
    },
  );

export const telemetryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export const alertQuerySchema = z.object({
  facilityId: z.string().min(1).optional(),
  deviceId: z.string().min(1).optional(),
  status: z.enum(["OPEN", "ACKNOWLEDGED", "RESOLVED"]).optional(),
  severity: z.enum(["INFO", "WARNING", "CRITICAL"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export const updateAlertStatusSchema = z.object({
  status: z.enum(["ACKNOWLEDGED", "RESOLVED"], {
    errorMap: () => ({ message: "Status must be ACKNOWLEDGED or RESOLVED" }),
  }),
});

export const globalTelemetryQuerySchema = z.object({
  facilityId: z.string().min(1).optional(),
  chamberId: z.string().min(1).optional(),
  deviceId: z.string().min(1).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  metric: z.enum(["temperature", "humidity", "co2", "oxygen"]).optional(),
});

export const latestTelemetryQuerySchema = z.object({
  deviceId: z.string().min(1).optional(),
  facilityId: z.string().min(1).optional(),
  chamberId: z.string().min(1).optional(),
});
