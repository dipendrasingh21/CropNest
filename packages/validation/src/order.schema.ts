import { z } from "zod";

export const orderCreateFromOfferSchema = z
  .object({ offerId: z.string().trim().min(1).max(64) })
  .strict();
export const orderStatusSchema = z
  .object({
    status: z.enum(["CONFIRMED", "PROCESSING", "COMPLETED", "CANCELLED"]),
  })
  .strict();
export const orderListFilterSchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();
