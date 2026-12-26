import { NotificationType, UserRole } from "@prisma/client";
import type {
  NotificationDetailDto,
  NotificationListResponse,
  NotificationQueryParams,
  NotificationSummaryDto,
  UnreadCountResponse,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { CreateNotificationData, notificationRepository } from "./notification.repository";

function notFound(): AppError {
  return new AppError("Notification not found", { code: "NOT_FOUND", statusCode: 404 });
}

function mapNotification(
  notification: Awaited<ReturnType<typeof notificationRepository.findUserNotification>>,
): NotificationSummaryDto | null {
  if (!notification) return null;
  return {
    id: notification.id,
    type: notification.type as NotificationType,
    title: notification.title,
    message: notification.message,
    data: notification.data as Record<string, any> | null,
    isRead: notification.isRead,
    createdAt: notification.createdAt,
  };
}

const inFlightDeduplications = new Map<string, Promise<NotificationSummaryDto>>();

export const notificationService = {
  /**
   * Create a notification for a user
   * Internal use only - not exposed to client API for normal users
   */
  async createNotification(
    data: CreateNotificationData,
    options?: { preventDuplicates?: boolean; referenceId?: string },
  ): Promise<NotificationSummaryDto> {
    // Prevent duplicates if requested
    if (options?.preventDuplicates && options?.referenceId) {
      const lockKey = `${data.userId}:${data.type}:${options.referenceId}`;
      const existingInFlight = inFlightDeduplications.get(lockKey);
      if (existingInFlight) {
        return await existingInFlight;
      }

      const promise = (async () => {
        try {
          const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
          const existing = await notificationRepository.findExistingNotification(
            data.userId,
            data.type,
            options.referenceId!,
            fiveMinutesAgo,
          );

          if (existing) {
            // Return existing notification instead of creating duplicate
            const notification = await notificationRepository.findUserNotification(
              data.userId,
              existing.id,
            );
            return mapNotification(notification)!;
          }

          const notificationData: CreateNotificationData = {
            ...data,
            data: { ...data.data, referenceId: options.referenceId },
          };

          const notification = await notificationRepository.createNotification(notificationData);
          return mapNotification(notification)!;
        } finally {
          inFlightDeduplications.delete(lockKey);
        }
      })();

      inFlightDeduplications.set(lockKey, promise);
      return await promise;
    }

    // Non-deduplicated notification creation
    const notificationData: CreateNotificationData = {
      ...data,
      data: options?.referenceId ? { ...data.data, referenceId: options.referenceId } : data.data,
    };

    const notification = await notificationRepository.createNotification(notificationData);
    return mapNotification(notification)!;
  },

  /**
   * Create a notification within a transaction
   */
  async createNotificationInTransaction(
    data: CreateNotificationData,
    tx: any,
  ): Promise<NotificationSummaryDto> {
    const notification = await notificationRepository.createNotification(data, tx);
    return mapNotification(notification)!;
  },

  /**
   * List notifications for the authenticated user
   */
  async listNotifications(
    userId: string,
    params: NotificationQueryParams = {},
  ): Promise<NotificationListResponse> {
    const { page = 1, limit = 20, isRead, type } = params;

    const result = await notificationRepository.listUserNotifications({
      userId,
      page,
      limit: Math.min(limit, 100), // Cap at 100
      isRead,
      type: type as NotificationType | undefined,
    });

    const notifications = result.notifications.map((n) => mapNotification(n)!);
    const hasMore = result.page * result.limit < result.total;

    return {
      notifications,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore,
    };
  },

  /**
   * Get a single notification (user must own it)
   */
  async getNotification(userId: string, notificationId: string): Promise<NotificationDetailDto> {
    const notification = await notificationRepository.findUserNotification(userId, notificationId);
    if (!notification) throw notFound();

    return {
      id: notification.id,
      type: notification.type as NotificationType,
      title: notification.title,
      message: notification.message,
      data: notification.data as Record<string, any> | null,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    };
  },

  /**
   * Get unread count for a user
   */
  async getUnreadCount(userId: string): Promise<UnreadCountResponse> {
    const unreadCount = await notificationRepository.getUnreadCount(userId);
    return { unreadCount };
  },

  /**
   * Mark a notification as read (user must own it)
   */
  async markAsRead(userId: string, notificationId: string): Promise<NotificationDetailDto> {
    const notification = await notificationRepository.markAsRead(userId, notificationId);
    if (!notification) throw notFound();

    return {
      id: notification.id,
      type: notification.type as NotificationType,
      title: notification.title,
      message: notification.message,
      data: notification.data as Record<string, any> | null,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    };
  },

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<{ markedCount: number }> {
    const count = await notificationRepository.markAllAsRead(userId);
    return { markedCount: count };
  },

  /**
   * Delete a notification (user must own it)
   */
  async deleteNotification(userId: string, notificationId: string): Promise<void> {
    const result = await notificationRepository.deleteNotification(userId, notificationId);
    if (!result) throw notFound();
  },

  /**
   * Admin-only: Create system notification
   */
  async createSystemNotification(
    adminUserId: string,
    targetUserId: string,
    title: string,
    message: string,
    data?: Record<string, any>,
  ): Promise<NotificationSummaryDto> {
    // Verify admin has ADMIN role
    const admin = await prisma.user.findUnique({
      where: { id: adminUserId },
      select: { role: true },
    });

    if (!admin || admin.role !== UserRole.ADMIN) {
      throw new AppError("Unauthorized: Admin role required", {
        code: "FORBIDDEN",
        statusCode: 403,
      });
    }

    // Verify target user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });

    if (!targetUser) {
      throw new AppError("Target user not found", { code: "NOT_FOUND", statusCode: 404 });
    }

    return this.createNotification({
      userId: targetUserId,
      type: NotificationType.SYSTEM,
      title,
      message,
      data,
    });
  },
};
