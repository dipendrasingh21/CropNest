import { z } from "zod";

const COMMISSION_KEYS = [
  "BUYER_PLATFORM_FEE",
  "FARMER_COMMISSION",
  "MARKETPLACE_COMMISSION",
  "TRANSPORT_PLATFORM_FEE",
  "STORAGE_SERVICE_FEE",
  "DEFAULT_TRANSACTION_FEE",
] as const;

export const commissionUpdateItemSchema = z
  .object({
    name: z.enum(COMMISSION_KEYS),
    type: z.enum(["PERCENTAGE", "FIXED", "HYBRID"]),
    percentage: z.coerce
      .number()
      .min(0, "percentage cannot be negative")
      .max(100, "percentage maximum is 100")
      .nullable()
      .optional(),
    fixedAmount: z.coerce.number().min(0, "fixed amount cannot be negative").nullable().optional(),
    isActive: z.boolean(),
  })
  .strict()
  .superRefine((value, context) => {
    if (
      (value.type === "PERCENTAGE" || value.type === "HYBRID") &&
      value.percentage === null &&
      value.percentage === undefined
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["percentage"],
        message: "percentage is required when type is PERCENTAGE or HYBRID",
      });
    }
    if (
      (value.type === "FIXED" || value.type === "HYBRID") &&
      value.fixedAmount === null &&
      value.fixedAmount === undefined
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fixedAmount"],
        message: "fixedAmount is required when type is FIXED or HYBRID",
      });
    }
  });

export const commissionUpdateSchema = z
  .object({
    updates: z.array(commissionUpdateItemSchema).min(1).max(32),
  })
  .strict();

export type CommissionUpdateSchema = z.infer<typeof commissionUpdateSchema>;
