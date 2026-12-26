import { z } from "zod";

export const paymentCreateSchema = z
  .object({
    orderId: z.string().trim().min(1).max(64),
    type: z
      .enum(["MARKETPLACE_ORDER", "STORAGE_BOOKING", "TRANSPORT", "REFUND", "COMMISSION"])
      .optional(),
  })
  .strict();

export const paymentStatusSchema = z
  .object({
    status: z.enum(["PROCESSING", "SUCCESS", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"]),
  })
  .strict();
