import { z } from "zod";

export const smartRateSchema = z
  .object({
    produceLotId: z.string().cuid().optional(),
    cropId: z.string().cuid().optional(),
    varietyId: z.string().cuid().optional(),
    quantityKg: z.coerce.number().finite().positive().max(1_000_000).optional(),
    storageFacilityId: z.string().cuid().optional(),
    durationDays: z.coerce.number().int().positive().max(3650).optional(),
    marketName: z.string().trim().min(1).max(120).optional(),
    state: z.string().trim().min(1).max(120).optional(),
  })
  .strict()
  .superRefine((input, context) => {
    if (input.produceLotId) {
      if (input.cropId || input.varietyId || input.quantityKg !== undefined) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Use either produceLotId or crop/variety/quantity inputs",
        });
      }
    } else if (!input.cropId || input.quantityKg === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "cropId and quantityKg are required when produceLotId is not provided",
      });
    } else if (!input.marketName && !input.state) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["state"],
        message: "marketName or state is required for location-specific market pricing",
      });
    }

    if (input.storageFacilityId && input.durationDays === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["durationDays"],
        message: "durationDays is required when storageFacilityId is provided",
      });
    }
  });

export type SmartRateRequest = z.infer<typeof smartRateSchema>;

export const smartRateAnalyzeSchema = z
  .object({
    lotId: z.string().cuid(),
    durationDays: z.coerce.number().int().positive().max(3650),
    storageFacilityId: z.string().cuid().nullable().optional(),
    manualTransportCost: z.coerce.number().finite().min(0).max(10_000_000).optional(),
  })
  .strict();

export type SmartRateAnalyzeRequest = z.infer<typeof smartRateAnalyzeSchema>;
