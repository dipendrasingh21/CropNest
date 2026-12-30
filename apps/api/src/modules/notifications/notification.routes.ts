import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { adminPermissionForAdminActorMiddleware } from "../../middleware/admin-permission.middleware";
import {
  createSystemNotificationController,
  deleteNotificationController,
  getNotificationController,
  getUnreadCountController,
  listNotificationsController,
  markAllNotificationsReadController,
  markNotificationReadController,
} from "./notification.controller";

export const notificationRouter = Router();

// All notification routes require authentication
notificationRouter.use(authMiddleware);

/**
 * User notification routes (accessible by all authenticated users)
 */

// List notifications with pagination and filters
notificationRouter.get("/", listNotificationsController);

// Get unread count - must come before /:notificationId to avoid route conflict
notificationRouter.get("/unread/count", getUnreadCountController);

// Mark all notifications as read
notificationRouter.patch("/read-all", markAllNotificationsReadController);

// Get single notification
notificationRouter.get("/:notificationId", getNotificationController);

// Mark single notification as read
notificationRouter.patch("/:notificationId/read", markNotificationReadController);

// Delete notification
notificationRouter.delete("/:notificationId", deleteNotificationController);

/**
 * Admin-only routes
 */

// Create system notification (ADMIN only)
notificationRouter.post(
  "/system",
  requireRole("ADMIN"),
  adminPermissionForAdminActorMiddleware,
  createSystemNotificationController,
);
