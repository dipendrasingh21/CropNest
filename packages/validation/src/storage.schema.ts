import { z } from "zod";

const optionalText = z.string().trim().min(1).max(255).optional();
const optionalNumber = z.coerce.number().finite();

export const storageTypeSchema = z.object({
  id: z.string().cuid(),
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).nullable().optional(),
  isActive: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const facilityCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    description: z.string().trim().max(2000).optional(),
    address: z.string().trim().min(1).max(500),
    village: optionalText,
    district: z.string().trim().min(1).max(120),
    state: z.string().trim().min(1).max(120),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{4,10}$/)
      .optional(),
    latitude: optionalNumber.min(-90).max(90),
    longitude: optionalNumber.min(-180).max(180),
    phone: z.string().trim().max(30).optional(),
    verificationStatus: z.enum(["PENDING", "VERIFIED", "REJECTED"]).optional(),
    status: z.enum(["ACTIVE", "INACTIVE", "MAINTENANCE", "SUSPENDED"]).optional(),
    totalCapacityKg: optionalNumber.min(0),
    availableCapacityKg: optionalNumber.min(0).optional(),
    minimumBookingKg: optionalNumber.min(0).optional(),
    maximumBookingKg: optionalNumber.min(0).optional(),
    temperatureMin: optionalNumber.optional(),
    temperatureMax: optionalNumber.optional(),
    humidityMin: optionalNumber.min(0).max(100).optional(),
    humidityMax: optionalNumber.min(0).max(100).optional(),
    powerBackup: z.boolean().optional(),
    solarPower: z.boolean().optional(),
    insurance: z.boolean().optional(),
    loadingFacility: z.boolean().optional(),
    unloadingFacility: z.boolean().optional(),
    preCooling: z.boolean().optional(),
    grading: z.boolean().optional(),
    packing: z.boolean().optional(),
    storageTypeId: z.string().trim().min(1),
  })
  .strict();

export const facilityUpdateSchema = facilityCreateSchema.partial();

export const chamberCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    capacityKg: optionalNumber.min(0.01),
    occupiedKg: optionalNumber.min(0).optional(),
    temperatureMin: optionalNumber.optional(),
    temperatureMax: optionalNumber.optional(),
    humidityMin: optionalNumber.min(0).max(100).optional(),
    humidityMax: optionalNumber.min(0).max(100).optional(),
    status: z
      .enum(["AVAILABLE", "PARTIALLY_OCCUPIED", "FULL", "MAINTENANCE", "INACTIVE"])
      .optional(),
  })
  .strict();

export const chamberUpdateSchema = chamberCreateSchema.partial();

export const featureAssignmentSchema = z
  .object({
    featureIds: z.array(z.string().trim().min(1)).min(1).max(100),
  })
  .strict();

export const cropCompatibilitySchema = z
  .object({
    cropIds: z.array(z.string().trim().min(1)).min(1).max(100),
  })
  .strict();

export const pricingCreateSchema = z
  .object({
    name: z.string().trim().max(120).optional(),
    unit: z.enum([
      "PER_KG_PER_DAY",
      "PER_KG_PER_MONTH",
      "PER_TON_PER_DAY",
      "PER_TON_PER_MONTH",
      "FIXED",
      "CUSTOM",
    ]),
    price: optionalNumber.min(0),
    minimumQuantityKg: optionalNumber.min(0).optional(),
    effectiveFrom: z.coerce.date().optional(),
    effectiveTo: z.coerce.date().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const pricingUpdateSchema = pricingCreateSchema.partial();

export const facilityFilterSchema = z
  .object({
    state: z.string().trim().max(120).optional(),
    district: z.string().trim().max(120).optional(),
    city: z.string().trim().max(120).optional(),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{4,10}$/)
      .optional(),
    storageType: z.string().trim().max(120).optional(),
    status: z.enum(["ACTIVE", "INACTIVE", "MAINTENANCE", "SUSPENDED"]).optional(),
    cropId: z.string().trim().min(1).optional(),
    minimumCapacity: z.coerce.number().finite().min(0).optional(),
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const storageSchemaBase = z.object({});
export type StorageSchemaBase = z.infer<typeof storageSchemaBase>;
