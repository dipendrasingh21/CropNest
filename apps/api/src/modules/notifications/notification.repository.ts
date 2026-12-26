import { NotificationType, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

const notificationSelect = {
  id: true,
  type: true,
  title: true,
  message: true,
  data: true,
  isRead: true,
  createdAt: true,
} satisfies Prisma.NotificationSelect;

type Db = typeof prisma | Prisma.TransactionClient;

export interface CreateNotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
}

export interface ListNotificationsOptions {
  userId: string;
  page?: number;
  limit?: number;
  isRead?: boolean;
  type?: NotificationType;
}

export const notificationRepository = {
  /**
   * Create a new notification for a specific user
   */
  createNotification(data: CreateNotificationData, db: Db = prisma) {
    return db.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        data: data.data ? data.data : undefined,
        isRead: false,
      },
      select: notificationSelect,
    });
  },

  /**
   * Find a notification by ID, scoped to a specific user (IDOR protection)
   */
  findUserNotification(userId: string, notificationId: string) {
    return prisma.notification.findFirst({
      where: { id: notificationId, userId },
      select: notificationSelect,
    });
  },

  /**
   * List notifications for a user with pagination and filters
   */
  async listUserNotifications(options: ListNotificationsOptions) {
    const { userId, page = 1, limit = 20, isRead, type } = options;
    const skip = (page - 1) * limit;

    const where: Prisma.NotificationWhereInput = { userId };
    if (isRead !== undefined) where.isRead = isRead;
    if (type) where.type = type;

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        select: notificationSelect,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.notification.count({ where }),
    ]);

    return { notifications, total, page, limit };
  },

  /**
   * Get unread notification count for a user
   */
  getUnreadCount(userId: string) {
    return prisma.notification.count({
      where: { userId, isRead: false },
    });
  },

  /**
   * Mark a single notification as read (user-scoped)
   */
  async markAsRead(userId: string, notificationId: string) {
    // First verify ownership
    const notification = await prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!notification) return null;

    return prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
      select: notificationSelect,
    });
  },

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string) {
    const result = await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    return result.count;
  },

  /**
   * Delete a notification (user-scoped)
   */
  async deleteNotification(userId: string, notificationId: string) {
    // First verify ownership
    const notification = await prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!notification) return null;

    return prisma.notification.delete({
      where: { id: notificationId },
    });
  },

  /**
   * Check if a notification with specific criteria exists to prevent duplicates
   */
  findExistingNotification(
    userId: string,
    type: NotificationType,
    referenceId?: string,
    createdAfter?: Date,
  ) {
    const where: Prisma.NotificationWhereInput = {
      userId,
      type,
      createdAt: createdAfter ? { gte: createdAfter } : undefined,
    };

    // If referenceId is provided, check in data field
    if (referenceId) {
      where.data = {
        path: ["referenceId"],
        equals: referenceId,
      };
    }

    return prisma.notification.findFirst({
      where,
      select: { id: true },
    });
  },
};
