import { Router } from "express";
import { analyticsQuerySchema } from "@scs/validation";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { adminPermissionForAdminActorMiddleware } from "../../middleware/admin-permission.middleware";
import { validateQuery } from "../../middleware/validation.middleware";
import {
  getFarmerAnalyticsController,
  getPlatformAnalyticsController,
  getStorageOwnerAnalyticsController,
} from "./analytics.controller";

export const analyticsRouter = Router();

// All analytics endpoints require authentication
analyticsRouter.use(authMiddleware);

// Farmer-specific analytics (FARMER or ADMIN)
analyticsRouter.get(
  "/farmer",
  requireRole("FARMER", "ADMIN"),
  adminPermissionForAdminActorMiddleware,
  validateQuery(analyticsQuerySchema),
  getFarmerAnalyticsController,
);

// Storage Owner-specific analytics (STORAGE_OWNER or ADMIN)
analyticsRouter.get(
  "/storage-owner",
  requireRole("STORAGE_OWNER", "ADMIN"),
  adminPermissionForAdminActorMiddleware,
  validateQuery(analyticsQuerySchema),
  getStorageOwnerAnalyticsController,
);

// Platform-level operational & business intelligence (ADMIN only)
analyticsRouter.get(
  "/platform",
  requireRole("ADMIN"),
  adminPermissionForAdminActorMiddleware,
  validateQuery(analyticsQuerySchema),
  getPlatformAnalyticsController,
);
