import { z } from "zod";

const BAN_REASON_CODES = [
  "POLICY_VIOLATION",
  "FRAUD_SUSPICIOUS",
  "REPEATED_DISPUTES",
  "PLATFORM_MISUSE",
  "SECURITY_CONCERN",
  "OTHER",
] as const;

export const userBanSchema = z
  .object({
    reasonCode: z.enum(BAN_REASON_CODES, {
      errorMap: () => ({ message: "a reason is required" }),
    }),
    customReason: z.string().trim().max(1024).optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.reasonCode === "OTHER") {
      if (!value.customReason || value.customReason.trim().length === 0) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["customReason"],
          message: "custom reason is required when reason is Other",
        });
      }
    }
  });

export type UserBanSchema = z.infer<typeof userBanSchema>;

export const userRestoreSchema = z
  .object({
    reason: z.string().trim().max(1024).optional(),
  })
  .strict();

export type UserRestoreSchema = z.infer<typeof userRestoreSchema>;

export const userRoleChangeSchema = z
  .object({
    newRole: z.enum(["FARMER", "BUYER", "STORAGE_OWNER", "TRANSPORTER", "FPO", "ADMIN"]),
    reason: z.string().trim().max(1024).optional(),
  })
  .strict();

export type UserRoleChangeSchema = z.infer<typeof userRoleChangeSchema>;

export const userAdminDetailParamsSchema = z
  .object({
    userId: z.string().trim().min(1).max(64),
  })
  .strict();
