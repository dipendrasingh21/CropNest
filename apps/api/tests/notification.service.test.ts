jest.mock("../src/modules/notifications/notification.repository", () => ({
  notificationRepository: {
    createNotification: jest.fn(),
    findUserNotification: jest.fn(),
    listUserNotifications: jest.fn(),
    getUnreadCount: jest.fn(),
    markAsRead: jest.fn(),
    markAllAsRead: jest.fn(),
    deleteNotification: jest.fn(),
    findExistingNotification: jest.fn(),
  },
}));

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    notification: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

import { NotificationType } from "@prisma/client";
import { notificationRepository } from "../src/modules/notifications/notification.repository";
import { notificationService } from "../src/modules/notifications/notification.service";

describe("NotificationService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createNotification", () => {
    it("should create a notification successfully", async () => {
      const mockNotification = {
        id: "notif-1",
        type: "BOOKING" as NotificationType,
        title: "Booking Created",
        message: "Your booking has been created",
        data: { bookingId: "booking-1" },
        isRead: false,
        createdAt: new Date(),
      };

      (notificationRepository.createNotification as jest.Mock).mockResolvedValue(mockNotification);

      const result = await notificationService.createNotification({
        userId: "user-1",
        type: "BOOKING",
        title: "Booking Created",
        message: "Your booking has been created",
        data: { bookingId: "booking-1" },
      });

      expect(result).toEqual(mockNotification);
      expect(notificationRepository.createNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "user-1",
          type: "BOOKING",
          title: "Booking Created",
          message: "Your booking has been created",
        }),
      );
    });

    it("should prevent duplicates when preventDuplicates is true", async () => {
      const mockNotification = {
        id: "notif-1",
        type: "BOOKING" as NotificationType,
        title: "Booking Created",
        message: "Your booking has been created",
        data: { bookingId: "booking-1", referenceId: "booking-1" },
        isRead: false,
        createdAt: new Date(),
      };

      (notificationRepository.findExistingNotification as jest.Mock).mockResolvedValue(
        mockNotification,
      );
      (notificationRepository.findUserNotification as jest.Mock).mockResolvedValue(
        mockNotification,
      );

      const result = await notificationService.createNotification(
        {
          userId: "user-1",
          type: "BOOKING",
          title: "Booking Created",
          message: "Your booking has been created",
        },
        { preventDuplicates: true, referenceId: "booking-1" },
      );

      expect(result).toEqual(mockNotification);
      expect(notificationRepository.findExistingNotification).toHaveBeenCalledWith(
        "user-1",
        "BOOKING",
        "booking-1",
        expect.any(Date),
      );
    });

    it("should create new notification if no duplicate found", async () => {
      const mockNotification = {
        id: "notif-2",
        type: "BOOKING" as NotificationType,
        title: "Booking Created",
        message: "Your booking has been created",
        data: { bookingId: "booking-2", referenceId: "booking-2" },
        isRead: false,
        createdAt: new Date(),
      };

      (notificationRepository.findExistingNotification as jest.Mock).mockResolvedValue(null);
      (notificationRepository.createNotification as jest.Mock).mockResolvedValue(mockNotification);

      const result = await notificationService.createNotification(
        {
          userId: "user-1",
          type: "BOOKING",
          title: "Booking Created",
          message: "Your booking has been created",
        },
        { preventDuplicates: true, referenceId: "booking-2" },
      );

      expect(result).toEqual(mockNotification);
      expect(notificationRepository.createNotification).toHaveBeenCalled();
    });
  });

  describe("listNotifications", () => {
    it("should list notifications with pagination", async () => {
      const mockNotifications = [
        {
          id: "notif-1",
          type: "BOOKING" as NotificationType,
          title: "Booking 1",
          message: "Message 1",
          data: null,
          isRead: false,
          createdAt: new Date("2024-01-01"),
        },
        {
          id: "notif-2",
          type: "ORDER" as NotificationType,
          title: "Order 1",
          message: "Message 2",
          data: null,
          isRead: true,
          createdAt: new Date("2024-01-02"),
        },
      ];

      (notificationRepository.listUserNotifications as jest.Mock).mockResolvedValue({
        notifications: mockNotifications,
        total: 2,
        page: 1,
        limit: 20,
      });

      const result = await notificationService.listNotifications("user-1", {
        page: 1,
        limit: 20,
      });

      expect(result.notifications).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.hasMore).toBe(false);
      expect(notificationRepository.listUserNotifications).toHaveBeenCalledWith({
        userId: "user-1",
        page: 1,
        limit: 20,
        isRead: undefined,
        type: undefined,
      });
    });

    it("should filter by isRead status", async () => {
      const mockNotifications = [
        {
          id: "notif-1",
          type: "BOOKING" as NotificationType,
          title: "Booking 1",
          message: "Message 1",
          data: null,
          isRead: false,
          createdAt: new Date(),
        },
      ];

      (notificationRepository.listUserNotifications as jest.Mock).mockResolvedValue({
        notifications: mockNotifications,
        total: 1,
        page: 1,
        limit: 20,
      });

      const result = await notificationService.listNotifications("user-1", {
        isRead: false,
      });

      expect(result.notifications).toHaveLength(1);
      expect(notificationRepository.listUserNotifications).toHaveBeenCalledWith({
        userId: "user-1",
        page: 1,
        limit: 20,
        isRead: false,
        type: undefined,
      });
    });

    it("should filter by type", async () => {
      const mockNotifications = [
        {
          id: "notif-1",
          type: "BOOKING" as NotificationType,
          title: "Booking 1",
          message: "Message 1",
          data: null,
          isRead: false,
          createdAt: new Date(),
        },
      ];

      (notificationRepository.listUserNotifications as jest.Mock).mockResolvedValue({
        notifications: mockNotifications,
        total: 1,
        page: 1,
        limit: 20,
      });

      const result = await notificationService.listNotifications("user-1", {
        type: "BOOKING",
      });

      expect(result.notifications).toHaveLength(1);
      expect(result.notifications[0]?.type).toBe("BOOKING");
    });
  });

  describe("getUnreadCount", () => {
    it("should return unread count", async () => {
      (notificationRepository.getUnreadCount as jest.Mock).mockResolvedValue(5);

      const result = await notificationService.getUnreadCount("user-1");

      expect(result.unreadCount).toBe(5);
      expect(notificationRepository.getUnreadCount).toHaveBeenCalledWith("user-1");
    });

    it("should return zero when no unread notifications", async () => {
      (notificationRepository.getUnreadCount as jest.Mock).mockResolvedValue(0);

      const result = await notificationService.getUnreadCount("user-1");

      expect(result.unreadCount).toBe(0);
    });
  });

  describe("markAsRead", () => {
    it("should mark notification as read", async () => {
      const mockNotification = {
        id: "notif-1",
        type: "BOOKING" as NotificationType,
        title: "Booking Created",
        message: "Your booking has been created",
        data: null,
        isRead: true,
        createdAt: new Date(),
      };

      (notificationRepository.markAsRead as jest.Mock).mockResolvedValue(mockNotification);

      const result = await notificationService.markAsRead("user-1", "notif-1");

      expect(result.isRead).toBe(true);
      expect(notificationRepository.markAsRead).toHaveBeenCalledWith("user-1", "notif-1");
    });

    it("should throw not found when notification does not exist", async () => {
      (notificationRepository.markAsRead as jest.Mock).mockResolvedValue(null);

      await expect(notificationService.markAsRead("user-1", "notif-999")).rejects.toThrow(
        "Notification not found",
      );
    });

    it("should enforce user ownership via IDOR protection", async () => {
      (notificationRepository.markAsRead as jest.Mock).mockResolvedValue(null);

      // Trying to mark another user's notification as read should fail
      await expect(notificationService.markAsRead("user-1", "notif-2")).rejects.toThrow(
        "Notification not found",
      );

      expect(notificationRepository.markAsRead).toHaveBeenCalledWith("user-1", "notif-2");
    });
  });

  describe("markAllAsRead", () => {
    it("should mark all notifications as read", async () => {
      (notificationRepository.markAllAsRead as jest.Mock).mockResolvedValue(5);

      const result = await notificationService.markAllAsRead("user-1");

      expect(result.markedCount).toBe(5);
      expect(notificationRepository.markAllAsRead).toHaveBeenCalledWith("user-1");
    });

    it("should return zero when no unread notifications exist", async () => {
      (notificationRepository.markAllAsRead as jest.Mock).mockResolvedValue(0);

      const result = await notificationService.markAllAsRead("user-1");

      expect(result.markedCount).toBe(0);
    });
  });

  describe("User isolation", () => {
    it("should not allow user A to access user B's notifications", async () => {
      (notificationRepository.findUserNotification as jest.Mock).mockResolvedValue(null);

      await expect(notificationService.getNotification("user-1", "user-2-notif")).rejects.toThrow(
        "Notification not found",
      );

      expect(notificationRepository.findUserNotification).toHaveBeenCalledWith(
        "user-1",
        "user-2-notif",
      );
    });

    it("should only list user's own notifications", async () => {
      const userANotifications = [
        {
          id: "notif-a1",
          type: "BOOKING" as NotificationType,
          title: "User A Booking",
          message: "Message",
          data: null,
          isRead: false,
          createdAt: new Date(),
        },
      ];

      (notificationRepository.listUserNotifications as jest.Mock).mockResolvedValue({
        notifications: userANotifications,
        total: 1,
        page: 1,
        limit: 20,
      });

      const result = await notificationService.listNotifications("user-a", {});

      expect(result.notifications).toHaveLength(1);
      expect(result.notifications[0]?.id).toBe("notif-a1");
      expect(notificationRepository.listUserNotifications).toHaveBeenCalledWith(
        expect.objectContaining({ userId: "user-a" }),
      );
    });
  });

  describe("getNotification", () => {
    it("should get a notification by ID", async () => {
      const mockNotification = {
        id: "notif-1",
        type: "BOOKING" as NotificationType,
        title: "Booking Created",
        message: "Your booking has been created",
        data: { bookingId: "booking-1" },
        isRead: false,
        createdAt: new Date(),
      };

      (notificationRepository.findUserNotification as jest.Mock).mockResolvedValue(
        mockNotification,
      );

      const result = await notificationService.getNotification("user-1", "notif-1");

      expect(result.id).toBe("notif-1");
      expect(result.type).toBe("BOOKING");
      expect(notificationRepository.findUserNotification).toHaveBeenCalledWith("user-1", "notif-1");
    });
  });

  describe("Notification type validation", () => {
    it("should accept valid notification types", async () => {
      const validTypes: NotificationType[] = [
        "BOOKING",
        "STORAGE",
        "LOT",
        "MARKETPLACE",
        "ORDER",
        "PAYMENT",
        "TRANSPORT",
        "IOT",
        "DISPUTE",
        "SYSTEM",
      ];

      for (const type of validTypes) {
        (notificationRepository.createNotification as jest.Mock).mockResolvedValue({
          id: "notif-1",
          type,
          title: "Test",
          message: "Test message",
          data: null,
          isRead: false,
          createdAt: new Date(),
        });

        const result = await notificationService.createNotification({
          userId: "user-1",
          type,
          title: "Test",
          message: "Test message",
        });

        expect(result.type).toBe(type);
      }
    });
  });
});
