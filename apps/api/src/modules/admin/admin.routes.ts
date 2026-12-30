import { Router } from "express";
import { z } from "zod";
import { AdminPermission } from "@prisma/client";
import {
  adminOrderQuerySchema,
  adminOrderParamsSchema,
  adminOrderStatusSchema,
  adminPaymentQuerySchema,
  adminPaymentParamsSchema,
  adminPaymentStatusSchema,
  adminTransportQuerySchema,
  adminTransportParamsSchema,
  adminTransportStatusSchema,
  transportRateCardCreateSchema,
  transportRateCardParamsSchema,
  transportRateCardQuerySchema,
  transportRateCardUpdateSchema,
  changePasswordSchema,
  revokeSessionsSchema,
  marketPriceConfigUpdateSchema,
  storageHubConfigUpdateSchema,
  notificationPreferenceUpsertSchema,
  resetSettingsConfirmSchema,
  updateAdminProfileSchema,
  commissionUpdateSchema,
  auditLogQuerySchema,
  userBanSchema,
  userRoleChangeSchema,
  userAdminDetailParamsSchema,
} from "@scs/validation";
import { authMiddleware } from "../../middleware/auth.middleware";
import {
  ADMIN_ROUTE_ROLES,
  adminPermissionMiddleware,
  superAdminOnlyAdminRouteMiddleware,
} from "../../middleware/admin-permission.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { sensitiveAdminActionMiddleware } from "../../middleware/sensitive-admin-action.middleware";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../middleware/validation.middleware";
import {
  getAdminOrderController,
  getAdminPaymentController,
  getAdminTransportController,
  listAdminOrdersController,
  listAdminPaymentsController,
  listAdminTransportsController,
  updateAdminOrderStatusController,
  resolveAdminOrderReportController,
  updateAdminPaymentStatusController,
  updateAdminTransportStatusController,
} from "./admin.controller";
import {
  createTransportRateCardController,
  listTransportRateCardsController,
  updateTransportRateCardController,
} from "../transport/rate-card.controller";
import { grantUserRoleController, revokeUserRoleController } from "./role-assignment.controller";
import { replaceAdminPermissionsController } from "./admin-permissions.controller";
import {
  beginAdminMfaSetupController,
  confirmAdminMfaSetupController,
} from "./admin-mfa.controller";
import {
  listFeeSchedulesController,
  listFpoDiscountTiersController,
  replaceFeeSchedulesController,
  replaceFpoDiscountTiersController,
} from "./admin-platform-config.controller";
import { applyUserEnforcementController, reactivateUserController } from "./enforcement.controller";
import {
  overrideUserVerificationController,
  reviewUserVerificationController,
} from "./verification.controller";
import {
  banAdminUserController,
  blockAdminUserController,
  changeAdminUserRoleController,
  getAdminUserDetailController,
  listAdminUsersController,
  restoreAdminUserController,
  reviewUserAppealController,
  createAdminUserController,
  verifySuperAdminPasswordController,
  updateAdminManagedUserController,
} from "./admin-users-moderation.controller";
import {
  changeAdminPasswordController,
  clearCacheController,
  getAdminProfileController,
  getActiveMarketPriceSyncJobController,
  getMarketPriceSyncJobController,
  getMarketPriceConfigController,
  getMarketPriceCoverageController,
  getNotificationPreferencesController,
  getStorageHubConfigController,
  getSystemHealthController,
  listCommissionsController,
  resetSettingsConfirmController,
  resetSettingsPreviewController,
  revokeAdminSessionsController,
  cancelMarketPriceSyncJobController,
  listMarketPriceSyncJobsController,
  listMarketPriceSyncRejectedController,
  retryMarketPriceSyncJobController,
  syncMarketPricesNowController,
  updateAdminProfileController,
  updateCommissionsController,
  updateMarketPriceConfigController,
  updateSettingController,
  updateStorageHubConfigController,
  upsertNotificationPreferencesController,
} from "./admin-settings.controller";
import { listAuditLogsController } from "../audit-logs/audit-log.controller";
import {
  getAdminFacilityController,
  listAdminFacilitiesController,
  updateAdminFacilityController,
} from "./admin-facility.controller";

const adminUserQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
    role: z
      .enum(["FARMER", "BUYER", "STORAGE_OWNER", "TRANSPORTER", "FPO", "ADMIN", "SUPER_ADMIN"])
      .optional(),
    status: z.string().trim().max(32).optional(),
    verificationStatus: z.string().trim().max(32).optional(),
    search: z.string().trim().max(255).optional(),
    pendingAppeal: z.coerce.boolean().optional(),
  })
  .strict();

const adminSettingUpdateSchema = z
  .object({
    key: z.enum(["platform:market-price:config", "platform:storage-hub:config"]),
    value: z.record(z.unknown()),
  })
  .strict();

const userIdParamsSchema = userAdminDetailParamsSchema;
const superAdminUserUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    email: z.string().trim().email().max(255).nullable().optional(),
    phone: z
      .string()
      .trim()
      .regex(/^\+?\d{10,15}$/)
      .nullable()
      .optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: "Provide at least one field to update",
  });
const verifySuperAdminPasswordSchema = z.object({ password: z.string().min(1).max(128) }).strict();
const createAdminUserSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    email: z.string().trim().email().max(255),
    password: z.string().min(8).max(128),
    role: z.literal("ADMIN"),
    superAdminPassword: z.string().min(1).max(128),
  })
  .strict();
const adminPermissionsUpdateSchema = z
  .object({
    permissions: z.array(z.nativeEnum(AdminPermission)).max(32),
    auditReason: z.string().trim().min(10).max(1000),
  })
  .strict()
  .superRefine((value, context) => {
    if (new Set(value.permissions).size !== value.permissions.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["permissions"],
        message: "Permissions must not contain duplicates",
      });
    }
  });
const facilityParamsSchema = z.object({ facilityId: z.string().trim().min(1).max(64) }).strict();
const facilityQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
    status: z.enum(["ACTIVE", "INACTIVE", "MAINTENANCE", "SUSPENDED"]).optional(),
    verificationStatus: z.enum(["PENDING", "VERIFIED", "REJECTED"]).optional(),
  })
  .strict();
const facilityUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    address: z.string().trim().min(1).max(500).optional(),
    village: z.string().trim().max(120).nullable().optional(),
    district: z.string().trim().max(120).nullable().optional(),
    state: z.string().trim().max(120).nullable().optional(),
    pincode: z.string().trim().max(20).nullable().optional(),
    totalCapacityKg: z.coerce.number().nonnegative().optional(),
    availableCapacityKg: z.coerce.number().nonnegative().optional(),
    temperatureMin: z.coerce.number().nullable().optional(),
    temperatureMax: z.coerce.number().nullable().optional(),
    humidityMin: z.coerce.number().nullable().optional(),
    humidityMax: z.coerce.number().nullable().optional(),
    powerBackup: z.boolean().optional(),
    loadingFacility: z.boolean().optional(),
    status: z.enum(["ACTIVE", "INACTIVE", "MAINTENANCE", "SUSPENDED"]).optional(),
    verificationStatus: z.enum(["PENDING", "VERIFIED", "REJECTED"]).optional(),
  })
  .strict();
const syncJobParamsSchema = z.object({ jobId: z.string().trim().min(1).max(64) }).strict();
const syncJobQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(200).optional(),
  })
  .strict();
const userRoleParamsSchema = z.object({ userId: z.string().trim().min(1).max(64) }).strict();
const userRoleAssignmentSchema = z
  .object({
    role: z.enum([
      "FARMER",
      "BUYER",
      "STORAGE_OWNER",
      "TRANSPORTER",
      "FPO",
      "ADMIN",
      "SUPER_ADMIN",
      "OPERATIONS_MANAGER",
      "LOGISTICS_LEAD",
      "FINANCE_ANALYST",
      "VERIFICATION_OFFICER",
      "COLD_CHAIN_MONITOR",
      "SUPPORT_ADMIN",
    ]),
    scopeKey: z.string().trim().min(1).max(128).default("GLOBAL"),
    auditReason: z.string().trim().min(10).max(1000),
  })
  .strict();
const userEnforcementSchema = z
  .object({
    tier: z.enum(["SOFT_WARNING", "FEATURE_RESTRICTION", "TEMPORARY_SUSPENSION", "PERMANENT_BAN"]),
    reason: z.string().trim().min(10).max(2000),
    expiresAt: z.coerce.date().optional(),
    blacklistIdentities: z
      .array(
        z
          .object({
            type: z.enum(["PHONE", "PAN", "GST", "VEHICLE_RC"]),
            value: z.string().trim().min(3).max(64),
          })
          .strict(),
      )
      .max(20)
      .optional(),
    auditReason: z.string().trim().min(10).max(1000),
  })
  .strict();
const userReactivationSchema = z
  .object({
    evidenceDocumentIds: z.array(z.string().trim().min(1).max(64)).min(1).max(20),
    auditReason: z.string().trim().min(10).max(1000),
  })
  .strict();
const userVerificationReviewSchema = z
  .object({
    status: z.enum([
      "UNVERIFIED",
      "IN_REVIEW",
      "NEEDS_RESUBMISSION",
      "VERIFIED",
      "EXPIRED",
      "REJECTED",
    ]),
    documentType: z.string().trim().min(1).max(64),
    reviewNotes: z.string().trim().max(2000).optional(),
    auditReason: z.string().trim().min(10).max(1000),
  })
  .strict();
const userVerificationOverrideSchema = z
  .object({
    documentType: z.string().trim().min(1).max(64),
    overrideDays: z.number().int().min(1).max(30),
    overrideReason: z.string().trim().min(10).max(1000),
    auditReason: z.string().trim().min(10).max(1000),
  })
  .strict();
const userAppealReviewSchema = z
  .object({
    decision: z.enum(["APPROVE", "REJECT"]),
    evidenceDocumentIds: z.array(z.string().trim().min(1).max(64)).min(1).max(20).optional(),
    auditReason: z.string().trim().min(10).max(1000),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.decision === "APPROVE" && !value.evidenceDocumentIds?.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["evidenceDocumentIds"],
        message: "verified corrective evidence is required to approve an appeal",
      });
    }
  });
const feeScheduleInputSchema = z
  .object({
    feeType: z.enum(["CANCELLATION", "CONVENIENCE", "SERVICE"]),
    name: z.string().trim().min(1).max(128),
    description: z.string().trim().max(1000).optional(),
    rateType: z.enum(["PERCENTAGE", "FIXED", "TIERED"]),
    rateValue: z.number().nonnegative(),
    minAmount: z.number().nonnegative().optional(),
    maxAmount: z.number().nonnegative().optional(),
    conditions: z.record(z.unknown()).optional(),
  })
  .strict();
const feeScheduleUpdateSchema = z
  .object({
    schedules: z.array(feeScheduleInputSchema).min(1).max(100),
    auditReason: z.string().trim().min(10).max(1000),
  })
  .strict();
const fpoDiscountTierSchema = z
  .object({
    minVolumeKg: z.number().nonnegative(),
    maxVolumeKg: z.number().positive(),
    discountPercentage: z.number().min(0).max(100),
  })
  .strict();
const fpoDiscountTiersUpdateSchema = z
  .object({
    tiers: z.array(fpoDiscountTierSchema).min(1).max(100),
    auditReason: z.string().trim().min(10).max(1000),
  })
  .strict();

export const adminRouter = Router();
adminRouter.use(
  authMiddleware,
  requireRole(...ADMIN_ROUTE_ROLES),
  superAdminOnlyAdminRouteMiddleware,
  adminPermissionMiddleware,
  sensitiveAdminActionMiddleware,
);

adminRouter.post(
  "/auth/verify-password",
  requireRole("SUPER_ADMIN"),
  validateBody(verifySuperAdminPasswordSchema),
  verifySuperAdminPasswordController,
);
adminRouter.post(
  "/mfa/setup",
  requireRole(
    "SUPER_ADMIN",
    "ADMIN",
    "OPERATIONS_MANAGER",
    "LOGISTICS_LEAD",
    "FINANCE_ANALYST",
    "VERIFICATION_OFFICER",
    "COLD_CHAIN_MONITOR",
    "SUPPORT_ADMIN",
  ),
  beginAdminMfaSetupController,
);
adminRouter.post(
  "/mfa/verify",
  requireRole(
    "SUPER_ADMIN",
    "ADMIN",
    "OPERATIONS_MANAGER",
    "LOGISTICS_LEAD",
    "FINANCE_ANALYST",
    "VERIFICATION_OFFICER",
    "COLD_CHAIN_MONITOR",
    "SUPPORT_ADMIN",
  ),
  validateBody(z.object({ code: z.string().regex(/^\d{6}$/) }).strict()),
  confirmAdminMfaSetupController,
);
adminRouter.post(
  "/users/create-admin",
  requireRole("SUPER_ADMIN"),
  validateBody(createAdminUserSchema),
  createAdminUserController,
);

adminRouter.get("/facilities", validateQuery(facilityQuerySchema), listAdminFacilitiesController);
adminRouter.get(
  "/facilities/:facilityId",
  validateParams(facilityParamsSchema),
  getAdminFacilityController,
);
adminRouter.patch(
  "/facilities/:facilityId",
  validateParams(facilityParamsSchema),
  validateBody(facilityUpdateSchema),
  updateAdminFacilityController,
);

adminRouter.get("/orders", validateQuery(adminOrderQuerySchema), listAdminOrdersController);
adminRouter.get(
  "/orders/:orderId",
  validateParams(adminOrderParamsSchema),
  getAdminOrderController,
);
adminRouter.patch(
  "/orders/:orderId/status",
  validateParams(adminOrderParamsSchema),
  validateBody(adminOrderStatusSchema),
  updateAdminOrderStatusController,
);
adminRouter.post(
  "/orders/:orderId/report/resolve",
  validateParams(adminOrderParamsSchema),
  validateBody(
    z
      .object({
        decision: z.enum(["ACCEPT", "REJECT"]),
        notes: z.string().trim().min(5).max(2000),
      })
      .strict(),
  ),
  resolveAdminOrderReportController,
);

adminRouter.get("/payments", validateQuery(adminPaymentQuerySchema), listAdminPaymentsController);
adminRouter.get(
  "/payments/:paymentId",
  validateParams(adminPaymentParamsSchema),
  getAdminPaymentController,
);
adminRouter.patch(
  "/payments/:paymentId/status",
  validateParams(adminPaymentParamsSchema),
  validateBody(adminPaymentStatusSchema),
  updateAdminPaymentStatusController,
);

adminRouter.get(
  "/transports",
  validateQuery(adminTransportQuerySchema),
  listAdminTransportsController,
);
adminRouter.get(
  "/transports/:transportId",
  validateParams(adminTransportParamsSchema),
  getAdminTransportController,
);
adminRouter.patch(
  "/transports/:transportId/status",
  validateParams(adminTransportParamsSchema),
  validateBody(adminTransportStatusSchema),
  updateAdminTransportStatusController,
);

adminRouter.post(
  "/transport-rates",
  validateBody(transportRateCardCreateSchema),
  createTransportRateCardController,
);
adminRouter.get(
  "/transport-rates",
  validateQuery(transportRateCardQuerySchema),
  listTransportRateCardsController,
);
adminRouter.patch(
  "/transport-rates/:id",
  validateParams(transportRateCardParamsSchema),
  validateBody(transportRateCardUpdateSchema),
  updateTransportRateCardController,
);

// Admin profile / account
adminRouter.get("/settings/profile", getAdminProfileController);
adminRouter.patch(
  "/settings/profile",
  validateBody(updateAdminProfileSchema),
  updateAdminProfileController,
);
adminRouter.post(
  "/settings/change-password",
  validateBody(changePasswordSchema),
  changeAdminPasswordController,
);
adminRouter.post(
  "/settings/revoke-sessions",
  validateBody(revokeSessionsSchema),
  revokeAdminSessionsController,
);

// Market price config
adminRouter.get("/settings/market-price", getMarketPriceConfigController);
adminRouter.get("/settings/market-price/coverage", getMarketPriceCoverageController);
adminRouter.put(
  "/settings/market-price",
  validateBody(marketPriceConfigUpdateSchema),
  updateMarketPriceConfigController,
);
adminRouter.post("/settings/market-price/sync", syncMarketPricesNowController);
adminRouter.get("/settings/market-price/sync/active", getActiveMarketPriceSyncJobController);
adminRouter.get(
  "/settings/market-price/sync/jobs",
  validateQuery(syncJobQuerySchema),
  listMarketPriceSyncJobsController,
);
adminRouter.get(
  "/settings/market-price/sync/jobs/:jobId",
  validateParams(syncJobParamsSchema),
  getMarketPriceSyncJobController,
);
adminRouter.get(
  "/settings/market-price/sync/jobs/:jobId/rejected",
  validateParams(syncJobParamsSchema),
  validateQuery(syncJobQuerySchema),
  listMarketPriceSyncRejectedController,
);
adminRouter.post(
  "/settings/market-price/sync/jobs/:jobId/retry",
  validateParams(syncJobParamsSchema),
  retryMarketPriceSyncJobController,
);
adminRouter.post(
  "/settings/market-price/sync/jobs/:jobId/cancel",
  validateParams(syncJobParamsSchema),
  cancelMarketPriceSyncJobController,
);

// Storage / hub config
adminRouter.get("/settings/storage-hub", getStorageHubConfigController);
adminRouter.put(
  "/settings/storage-hub",
  validateBody(storageHubConfigUpdateSchema),
  updateStorageHubConfigController,
);
adminRouter.post(
  "/settings/update",
  validateBody(adminSettingUpdateSchema),
  updateSettingController,
);

// Commissions / fees
adminRouter.get("/settings/commissions", listCommissionsController);
adminRouter.put(
  "/settings/commissions",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateBody(commissionUpdateSchema),
  updateCommissionsController,
);
adminRouter.get("/settings/fees", listFeeSchedulesController);
adminRouter.put(
  "/settings/fees",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateBody(feeScheduleUpdateSchema),
  replaceFeeSchedulesController,
);
adminRouter.get("/settings/fpo-discount-tiers", listFpoDiscountTiersController);
adminRouter.put(
  "/settings/fpo-discount-tiers",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateBody(fpoDiscountTiersUpdateSchema),
  replaceFpoDiscountTiersController,
);

// Notification preferences
adminRouter.get("/settings/notification-preferences", getNotificationPreferencesController);
adminRouter.put(
  "/settings/notification-preferences",
  validateBody(z.array(notificationPreferenceUpsertSchema).min(0).max(200)),
  upsertNotificationPreferencesController,
);

// System health
adminRouter.get("/system/health", getSystemHealthController);

// Cache + data sync
adminRouter.post("/system/cache/clear", clearCacheController);

// Reset to defaults
adminRouter.get("/settings/reset/preview", resetSettingsPreviewController);
adminRouter.post(
  "/settings/reset/confirm",
  validateBody(resetSettingsConfirmSchema),
  resetSettingsConfirmController,
);

// Users management (moderation)
adminRouter.get("/users", validateQuery(adminUserQuerySchema), listAdminUsersController);
adminRouter.post(
  "/users/:userId/roles",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateParams(userRoleParamsSchema),
  validateBody(userRoleAssignmentSchema),
  grantUserRoleController,
);
adminRouter.delete(
  "/users/:userId/roles",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateParams(userRoleParamsSchema),
  validateBody(userRoleAssignmentSchema),
  revokeUserRoleController,
);
adminRouter.put(
  "/users/:userId/permissions",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateParams(userRoleParamsSchema),
  validateBody(adminPermissionsUpdateSchema),
  replaceAdminPermissionsController,
);
adminRouter.patch(
  "/users/:userId",
  requireRole("SUPER_ADMIN"),
  validateParams(userIdParamsSchema),
  validateBody(superAdminUserUpdateSchema),
  updateAdminManagedUserController,
);
adminRouter.get("/users/:userId", validateParams(userIdParamsSchema), getAdminUserDetailController);
adminRouter.post(
  "/users/:userId/ban",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateParams(userIdParamsSchema),
  validateBody(userBanSchema),
  banAdminUserController,
);
adminRouter.post(
  "/users/:userId/enforcement",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateParams(userIdParamsSchema),
  validateBody(userEnforcementSchema),
  applyUserEnforcementController,
);
adminRouter.post(
  "/users/:userId/reactivate",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateParams(userIdParamsSchema),
  validateBody(userReactivationSchema),
  reactivateUserController,
);
adminRouter.post(
  "/users/:userId/verification",
  requireRole("SUPER_ADMIN", "VERIFICATION_OFFICER"),
  validateParams(userIdParamsSchema),
  validateBody(userVerificationReviewSchema),
  reviewUserVerificationController,
);
adminRouter.post(
  "/users/:userId/verification/override",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateParams(userIdParamsSchema),
  validateBody(userVerificationOverrideSchema),
  overrideUserVerificationController,
);
adminRouter.post(
  "/users/:userId/block",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateParams(userIdParamsSchema),
  validateBody(z.object({ reason: z.string().trim().min(10).max(2000) }).strict()),
  blockAdminUserController,
);
adminRouter.post(
  "/users/:userId/restore",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateParams(userIdParamsSchema),
  validateBody(userReactivationSchema),
  restoreAdminUserController,
);
adminRouter.post(
  "/users/:userId/appeal/review",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateParams(userIdParamsSchema),
  validateBody(userAppealReviewSchema),
  reviewUserAppealController,
);
adminRouter.patch(
  "/users/:userId/appeal",
  requireRole("SUPER_ADMIN"),
  sensitiveAdminActionMiddleware,
  validateParams(userIdParamsSchema),
  validateBody(userAppealReviewSchema),
  reviewUserAppealController,
);
adminRouter.patch(
  "/users/:userId/role",
  validateParams(userIdParamsSchema),
  validateBody(userRoleChangeSchema),
  changeAdminUserRoleController,
);

// Audit logs
adminRouter.get("/audit-logs", validateQuery(auditLogQuerySchema), listAuditLogsController);
