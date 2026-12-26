import { z } from "zod";

export const updateAdminProfileSchema = z
  .object({
    name: z.string().trim().min(1, "name is required").max(255).optional(),
    email: z.string().trim().email("must be a valid email").max(255).nullable().optional(),
    phone: z
      .string()
      .trim()
      .regex(/^\+?\d{10,15}$/, "phone number must contain 10 to 15 digits")
      .nullable()
      .optional(),
  })
  .strict();

export type UpdateAdminProfileSchema = z.infer<typeof updateAdminProfileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "current password is required"),
    newPassword: z.string().min(8, "new password must be at least 8 characters").max(128),
    confirmPassword: z.string(),
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "new passwords do not match",
    path: ["confirmPassword"],
  });

export type ChangePasswordSchema = z.infer<typeof changePasswordSchema>;

export const revokeSessionsSchema = z
  .object({
    logoutCurrent: z.boolean().optional(),
    targetUserId: z.string().trim().min(1).optional(),
  })
  .strict();

export const marketPriceConfigUpdateSchema = z
  .object({
    source: z.enum(["LOCAL_DATASTORE", "AGMARKNET", "ENAM"]).optional(),
    baseUrl: z.string().trim().url().max(512).nullable().optional(),
    customProviderUrl: z
      .string()
      .trim()
      .url()
      .max(512)
      .refine((value) => value.startsWith("https://"), "must use HTTPS")
      .nullable()
      .optional(),
    enabled: z.boolean().optional(),
    refreshIntervalMin: z.coerce.number().int().min(1).max(10080).optional(),
  })
  .strict();

export const storageHubConfigUpdateSchema = z
  .object({
    defaultDiscoveryMode: z.enum(["GEO", "DISTRICT", "STATE", "MANUAL"]).optional(),
    defaultHubSelectionRule: z
      .enum(["CLOSEST", "CHEAPEST", "BEST_RATED", "HIGHEST_CAPACITY"])
      .optional(),
    requireVerifiedFacilities: z.boolean().optional(),
    defaultOperationalStatus: z.string().trim().max(64).optional(),
  })
  .strict();

export const notificationPreferenceUpsertSchema = z
  .object({
    category: z.enum([
      "NEW_ORDERS",
      "NEW_BOOKINGS",
      "PAYMENTS",
      "DISPUTES",
      "TRANSPORT",
      "IOT_ALERTS",
      "SYSTEM_ALERTS",
      "SECURITY_ALERTS",
    ]),
    channel: z.enum(["EMAIL", "SMS", "PUSH"]),
    enabled: z.boolean(),
  })
  .strict();

export const notificationPreferencesUpdateSchema = z
  .object({
    preferences: z.array(notificationPreferenceUpsertSchema).min(1).max(64),
  })
  .strict();

export const resetSettingsConfirmSchema = z
  .object({
    confirmed: z.literal(true, {
      errorMap: () => ({ message: "confirmation is required" }),
    }),
  })
  .strict();
