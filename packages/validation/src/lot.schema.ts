import { z } from "zod";

const referenceId = z.string().trim().min(1).max(64);
const optionalReferenceId = referenceId.optional();
const optionalDate = z.coerce.date().optional();
const lotStatus = z.enum([
  "CREATED",
  "BOOKED",
  "DEPOSITED",
  "STORED",
  "LISTED",
  "PARTIALLY_SOLD",
  "RESERVED",
  "SOLD",
  "DISPATCHED",
  "COMPLETED",
  "EXPIRED",
  "DISPOSED",
]);

export const produceLotCreateSchema = z
  .object({
    cropId: referenceId,
    varietyId: optionalReferenceId,
    gradeId: optionalReferenceId,
    farmId: optionalReferenceId,
    originalQuantityKg: z.coerce.number().finite().positive(),
    harvestDate: optionalDate,
    estimatedValue: z.coerce.number().finite().nonnegative().optional(),
  })
  .strict();

export const produceLotUpdateSchema = produceLotCreateSchema.partial();

export const produceLotStatusSchema = z
  .object({
    status: lotStatus,
    quantityKg: z.coerce.number().finite().positive().optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .strict();

export type ProduceLotCreateSchema = z.infer<typeof produceLotCreateSchema>;
export type ProduceLotUpdateSchema = z.infer<typeof produceLotUpdateSchema>;
