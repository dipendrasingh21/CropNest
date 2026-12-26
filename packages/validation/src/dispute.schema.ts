import { z } from "zod";

export const createDisputeSchema = z
  .object({
    orderId: z.string().trim().min(1, "Order ID is required").max(64),
    reason: z.string().trim().min(3, "Reason must be at least 3 characters").max(200),
    description: z.string().trim().max(2000).optional(),
  })
  .strict();

export const updateDisputeStatusSchema = z
  .object({
    status: z.enum(["UNDER_REVIEW", "ESCALATED", "RESOLVED", "REJECTED"]),
    resolution: z.string().trim().max(2000).optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.status === "RESOLVED" || data.status === "REJECTED") {
        return !!data.resolution && data.resolution.length >= 5;
      }
      return true;
    },
    {
      message:
        "Resolution notes of at least 5 characters are required when resolving or rejecting a dispute",
      path: ["resolution"],
    },
  );

export const disputeQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
    status: z.enum(["OPEN", "UNDER_REVIEW", "ESCALATED", "RESOLVED", "REJECTED"]).optional(),
    orderId: z.string().trim().optional(),
  })
  .strict();
