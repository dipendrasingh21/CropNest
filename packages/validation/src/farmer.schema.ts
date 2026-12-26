import { z } from "zod";

const optionalText = z.string().trim().min(1).max(255).optional();
const optionalNonNegativeNumber = z.coerce.number().finite().nonnegative().optional();
const optionalPositiveNumber = z.coerce.number().finite().positive().optional();

export const farmerProfileUpdateSchema = z
  .object({
    village: optionalText,
    district: optionalText,
    state: optionalText,
    pincode: z
      .string()
      .trim()
      .regex(/^\d{4,10}$/)
      .optional(),
    totalLandArea: optionalNonNegativeNumber,
    landUnit: z.string().trim().min(1).max(32).optional(),
    preferredLanguage: z.string().trim().min(2).max(16).optional(),
  })
  .strict();

export const farmCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    village: optionalText,
    district: optionalText,
    state: optionalText,
    pincode: z
      .string()
      .trim()
      .regex(/^\d{4,10}$/)
      .optional(),
    latitude: z.coerce.number().finite().min(-90).max(90).optional(),
    longitude: z.coerce.number().finite().min(-180).max(180).optional(),
    totalArea: optionalPositiveNumber,
    areaUnit: z.string().trim().min(1).max(32).optional(),
  })
  .strict();

export const farmUpdateSchema = farmCreateSchema.partial();

export const farmPlotCreateSchema = z
  .object({
    name: optionalText,
    area: optionalPositiveNumber,
    areaUnit: z.string().trim().min(1).max(32).optional(),
    soilType: optionalText,
  })
  .strict();

export const farmPlotUpdateSchema = farmPlotCreateSchema.partial();

export type FarmerProfileUpdateSchema = z.infer<typeof farmerProfileUpdateSchema>;
export type FarmCreateSchema = z.infer<typeof farmCreateSchema>;
export type FarmUpdateSchema = z.infer<typeof farmUpdateSchema>;
export type FarmPlotCreateSchema = z.infer<typeof farmPlotCreateSchema>;
export type FarmPlotUpdateSchema = z.infer<typeof farmPlotUpdateSchema>;
