import type { NextFunction, Request, Response } from "express";
import type { NotificationType } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { notificationService } from "./notification.service";

function userId(request: Request): string {
  if (!request.user) throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  return request.user.userId;
}

/**
 * List notifications for authenticated user with pagination and filters
 * GET /api/notifications
 */
export async function listNotificationsController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const page = request.query.page ? parseInt(String(request.query.page), 10) : 1;
    const limit = request.query.limit ? parseInt(String(request.query.limit), 10) : 20;
    const isRead = request.query.isRead ? String(request.query.isRead) === "true" : undefined;
    const type = request.query.type ? (String(request.query.type) as NotificationType) : undefined;

    const result = await notificationService.listNotifications(userId(request), {
      page,
      limit,
      isRead,
      type,
    });

    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

/**
 * Get a single notification by ID
 * GET /api/notifications/:notificationId
 */
export async function getNotificationController(
  request: Request<{ notificationId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const notification = await notificationService.getNotification(
      userId(request),
      request.params.notificationId,
    );
    sendSuccess(response, notification);
  } catch (error) {
    next(error);
  }
}

/**
 * Get unread notification count
 * GET /api/notifications/unread/count
 */
export async function getUnreadCountController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const result = await notificationService.getUnreadCount(userId(request));
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

/**
 * Mark a notification as read
 * PATCH /api/notifications/:notificationId/read
 */
export async function markNotificationReadController(
  request: Request<{ notificationId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const notification = await notificationService.markAsRead(
      userId(request),
      request.params.notificationId,
    );
    sendSuccess(response, notification, "Notification marked as read");
  } catch (error) {
    next(error);
  }
}

/**
 * Mark all notifications as read
 * PATCH /api/notifications/read-all
 */
export async function markAllNotificationsReadController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const result = await notificationService.markAllAsRead(userId(request));
    sendSuccess(response, result, "All notifications marked as read");
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a notification
 * DELETE /api/notifications/:notificationId
 */
export async function deleteNotificationController(
  request: Request<{ notificationId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    await notificationService.deleteNotification(userId(request), request.params.notificationId);
    sendSuccess(response, null, "Notification deleted", 204);
  } catch (error) {
    next(error);
  }
}

/**
 * Create system notification (ADMIN only)
 * POST /api/notifications/system
 */
export async function createSystemNotificationController(
  request: Request<
    Record<string, never>,
    unknown,
    { targetUserId: string; title: string; message: string; data?: Record<string, any> }
  >,
  response: Response,
  next: NextFunction,
) {
  try {
    const { targetUserId, title, message, data } = request.body;

    if (!targetUserId || !title || !message) {
      throw new AppError("Missing required fields: targetUserId, title, message", {
        code: "VALIDATION_ERROR",
        statusCode: 422,
      });
    }

    const notification = await notificationService.createSystemNotification(
      userId(request),
      targetUserId,
      title,
      message,
      data,
    );

    sendSuccess(response, notification, "System notification created", 201);
  } catch (error) {
    next(error);
  }
}
