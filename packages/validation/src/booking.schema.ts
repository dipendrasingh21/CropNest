import { z } from "zod";

const bookingQuantitySchema = z.coerce.number().finite().min(0.01);
const bookingDateSchema = z.coerce.date();

export const availabilityQuerySchema = z
  .object({
    chamberId: z.string().trim().min(1).optional(),
    startAt: z.union([z.string().trim().min(1), z.coerce.date()]),
    endAt: z.union([z.string().trim().min(1), z.coerce.date()]),
    quantity: z.coerce.number().finite().gt(0),
  })
  .strict();

export const bookingCreateSchema = z
  .object({
    facilityId: z.string().trim().min(1),
    chamberId: z.string().trim().min(1).optional(),
    produceLotId: z.string().trim().min(1),
    cropId: z.string().trim().min(1).optional(),
    varietyId: z.string().trim().min(1).optional(),
    quantityKg: bookingQuantitySchema,
    startDate: bookingDateSchema,
    endDate: bookingDateSchema,
    notes: z.string().trim().max(2000).optional(),
  })
  .strict()
  .refine((data) => data.startDate < data.endDate, {
    message: "startDate must be before endDate",
    path: ["endDate"],
  });

export const bookingFilterSchema = z
  .object({
    status: z
      .enum(["PENDING", "CONFIRMED", "REJECTED", "CANCELLED", "ACTIVE", "COMPLETED", "EXPIRED"])
      .optional(),
    facilityId: z.string().trim().min(1).optional(),
    produceLotId: z.string().trim().min(1).optional(),
    startDate: z.string().trim().min(1).optional(),
    endDate: z.string().trim().min(1).optional(),
    page: z.coerce.number().int().positive().optional(),
    pageSize: z.coerce.number().int().positive().max(100).optional(),
  })
  .strict();

export const bookingStatusUpdateSchema = z
  .object({
    status: z.enum([
      "PENDING",
      "CONFIRMED",
      "REJECTED",
      "CANCELLED",
      "ACTIVE",
      "COMPLETED",
      "EXPIRED",
    ]),
  })
  .strict();

export const bookingCancellationSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

export const bookingSchemaBase = z.object({});
export type BookingSchemaBase = z.infer<typeof bookingSchemaBase>;
