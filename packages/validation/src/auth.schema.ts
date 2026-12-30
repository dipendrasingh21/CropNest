import { z } from "zod";

const emailSchema = z.string().trim().email().max(255);
export function normalizePhoneNumber(value: string): string {
  return value.trim().replace(/[\s()-]/g, "");
}

const phoneSchema = z
  .string()
  .trim()
  .transform(normalizePhoneNumber)
  .refine((value) => /^\+?\d{10,15}$/.test(value), {
    message: "phone number must contain 10 to 15 digits",
  });
const usernameSchema = z
  .string()
  .trim()
  .min(3)
  .max(32)
  .regex(/^[A-Za-z0-9._-]+$/)
  .refine((value) => !/^CN-\d+$/i.test(value) && !/^\+?\d{10,15}$/.test(value), {
    message: "username cannot match a phone number or login ID",
  })
  .transform((value) => value.toLowerCase());

export const registerSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    username: usernameSchema.optional(),
    password: z.string().min(8).max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: "either email or phone is required",
    path: ["email"],
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterSchema = z.infer<typeof registerSchema>;

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(1).max(255).optional(),
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    password: z.string().min(1, "password is required"),
    captchaToken: z.string().trim().min(1).max(2048).optional(),
  })
  .superRefine((data, context) => {
    const hasIdentifier = data.identifier !== undefined;
    const legacyIdentifierCount = Number(Boolean(data.email)) + Number(Boolean(data.phone));
    if (
      (hasIdentifier && legacyIdentifierCount > 0) ||
      (!hasIdentifier && legacyIdentifierCount !== 1)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "provide either identifier or exactly one of email or phone",
        path: ["identifier"],
      });
    }
  });

export type LoginSchema = z.infer<typeof loginSchema>;

export const refreshTokenSchema = z
  .object({
    refreshToken: z.string().min(1, "refresh token is required"),
  })
  .strict();

export type RefreshTokenSchema = z.infer<typeof refreshTokenSchema>;
