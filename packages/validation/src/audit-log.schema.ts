import { z } from "zod";

const id = z.string().trim().min(1).max(64);
const pagination = {
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
};

export const auditLogQuerySchema = z
  .object({
    ...pagination,
    search: z.string().trim().max(255).optional(),
    action: z.string().trim().max(128).optional(),
    actorId: id.optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.from && value.to && value.from > value.to) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["to"],
        message: "to must be after from",
      });
    }
  });

export type AuditLogQuerySchema = z.infer<typeof auditLogQuerySchema>;
