import { z } from "zod";

export const transportCreateSchema = z
  .object({
    orderId: z.string().trim().min(1),
    pickupAddress: z.string().trim().min(1).max(500),
    deliveryAddress: z.string().trim().min(1).max(500),
    quantityKg: z.coerce.number().finite().positive(),
    price: z.coerce.number().finite().nonnegative().optional(),
  })
  .strict();

const transportEstimationFields = {
  pickupAddress: z.string().trim().min(1).max(500),
  deliveryAddress: z.string().trim().min(1).max(500),
  quantityKg: z.coerce.number().finite().positive(),
  vehicleId: z.string().trim().min(1).optional(),
  transporterId: z.string().trim().min(1).optional(),
  vehicleType: z.string().trim().min(1).max(64).optional(),
};

export const transportEstimationSchema = z.object(transportEstimationFields).strict();
export const transportManualCostSchema = z
  .object({
    ...transportEstimationFields,
    manualPrice: z.coerce.number().finite().nonnegative(),
  })
  .strict();

export const transportAssignSchema = z
  .object({
    transporterId: z.string().trim().min(1),
    vehicleId: z.string().trim().min(1).optional(),
  })
  .strict();
export const transportStatusSchema = z
  .object({
    status: z.enum([
      "ACCEPTED",
      "PICKUP_STARTED",
      "PICKED_UP",
      "IN_TRANSIT",
      "DELIVERED",
      "CANCELLED",
    ]),
  })
  .strict();

const rateAmount = z.union([
  z
    .string()
    .trim()
    .regex(/^\d{1,8}(\.\d{1,2})?$/),
  z.number().finite().min(0).max(99999999.99),
]);
const rateCardDateRange = <T extends { effectiveFrom?: Date; effectiveUntil?: Date | null }>(
  value: T,
  context: z.RefinementCtx,
) => {
  if (value.effectiveFrom && value.effectiveUntil && value.effectiveUntil < value.effectiveFrom) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["effectiveUntil"],
      message: "effectiveUntil must be on or after effectiveFrom",
    });
  }
};

export const transportRateCardCreateSchema = z
  .object({
    transporterId: z.string().trim().min(1).max(64).nullable().optional(),
    vehicleType: z.string().trim().min(1).max(64),
    baseFare: rateAmount,
    ratePerKm: rateAmount,
    perKgRate: rateAmount,
    minCharge: rateAmount,
    refrigeratedSurcharge: rateAmount.nullable().optional(),
    isActive: z.boolean().optional(),
    effectiveFrom: z.coerce.date().optional(),
    effectiveUntil: z.coerce.date().nullable().optional(),
  })
  .strict()
  .superRefine(rateCardDateRange);

export const transportRateCardUpdateSchema = z
  .object({
    transporterId: z.string().trim().min(1).max(64).nullable().optional(),
    vehicleType: z.string().trim().min(1).max(64).optional(),
    baseFare: rateAmount.optional(),
    ratePerKm: rateAmount.optional(),
    perKgRate: rateAmount.optional(),
    minCharge: rateAmount.optional(),
    refrigeratedSurcharge: rateAmount.nullable().optional(),
    isActive: z.boolean().optional(),
    effectiveFrom: z.coerce.date().optional(),
    effectiveUntil: z.coerce.date().nullable().optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: "At least one field must be provided",
  })
  .superRefine(rateCardDateRange);

export const transportRateCardQuerySchema = z
  .object({
    vehicleType: z.string().trim().min(1).max(64).optional(),
    transporterId: z.string().trim().min(1).max(64).optional(),
    isActive: z.enum(["true", "false"]).optional(),
  })
  .strict();

export const transportRateCardParamsSchema = z
  .object({ id: z.string().trim().min(1).max(64) })
  .strict();
