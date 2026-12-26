import { z } from "zod";

export const userListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
    role: z.enum(["FARMER", "BUYER", "STORAGE_OWNER", "TRANSPORTER", "FPO", "ADMIN"]).optional(),
    status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "PENDING"]).optional(),
    verificationStatus: z.enum(["PENDING", "VERIFIED", "REJECTED"]).optional(),
    search: z.string().trim().optional(),
  })
  .strict();
