import { z } from "zod";

export const analyticsQuerySchema = z
  .object({
    startDate: z
      .string()
      .datetime({ message: "startDate must be a valid ISO 8601 string" })
      .optional(),
    endDate: z.string().datetime({ message: "endDate must be a valid ISO 8601 string" }).optional(),
    farmerId: z.string().trim().optional(),
    facilityId: z.string().trim().optional(),
  })
  .strict();
