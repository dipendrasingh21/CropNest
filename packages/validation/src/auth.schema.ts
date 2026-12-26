import { z } from "zod";

const emailSchema = z.string().trim().email().max(255);
const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?\d{10,15}$/, "phone number must contain 10 to 15 digits");

export const registerSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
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
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    password: z.string().min(1, "password is required"),
  })
  .refine((data) => Boolean(data.email) !== Boolean(data.phone), {
    message: "exactly one of email or phone is required",
    path: ["email"],
  });

export type LoginSchema = z.infer<typeof loginSchema>;

export const refreshTokenSchema = z
  .object({
    refreshToken: z.string().min(1, "refresh token is required"),
  })
  .strict();

export type RefreshTokenSchema = z.infer<typeof refreshTokenSchema>;
