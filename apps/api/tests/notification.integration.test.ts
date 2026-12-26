import path from "node:path";

import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { notificationService } from "../src/modules/notifications/notification.service";
import { notificationRepository } from "../src/modules/notifications/notification.repository";

describe("REAL DATABASE - Notification Service Integration", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const userId = `notif-user-${suffix}`;
  const userId2 = `notif-user-2-${suffix}`;

  beforeAll(async () => {
    // Create test users
    await prisma.user.createMany({
      data: [
        { id: userId, name: "Notification Test User 1", role: "FARMER" },
        { id: userId2, name: "Notification Test User 2", role: "BUYER" },
      ],
    });
  });

  afterAll(async () => {
    // Cleanup test data
    await prisma.notification.deleteMany({
      where: { userId: { in: [userId, userId2] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [userId, userId2] } },
    });
    await prisma.$disconnect();
  });

  describe("Notification Creation", () => {
    it("should create a notification persisted to database", async () => {
      const result = await notificationService.createNotification({
        userId,
        type: "BOOKING",
        title: "Storage Booking Created",
        message: "Your storage booking has been successfully created.",
        data: { bookingId: "booking-123", facilityName: "Test Facility" },
      });

      expect(result.id).toBeDefined();
      expect(result.type).toBe("BOOKING");
      expect(result.title).toBe("Storage Booking Created");
      expect(result.isRead).toBe(false);

      // Verify persistence
      const persisted = await prisma.notification.findUnique({ where: { id: result.id } });
      expect(persisted).toBeDefined();
      expect(persisted?.userId).toBe(userId);
      expect(persisted?.isRead).toBe(false);
    });

    it("should create notifications for multiple users independently", async () => {
      const notif1 = await notificationService.createNotification({
        userId,
        type: "ORDER",
        title: "Order Created",
        message: "Your order has been created.",
      });

      const notif2 = await notificationService.createNotification({
        userId: userId2,
        type: "ORDER",
        title: "Order from buyer",
        message: "You have a new order.",
      });

      expect(notif1.id).not.toBe(notif2.id);

      // Verify both are in database with correct userId
      const user1Notif = await prisma.notification.findUnique({ where: { id: notif1.id } });
      const user2Notif = await prisma.notification.findUnique({ where: { id: notif2.id } });

      expect(user1Notif?.userId).toBe(userId);
      expect(user2Notif?.userId).toBe(userId2);
    });

    it("should store JSON data correctly", async () => {
      const complexData = {
        bookingId: "booking-456",
        facilityName: "Premium Storage",
        quantity: 500,
        unitPrice: 25.5,
        nested: { level2: { level3: "deep" } },
      };

      const result = await notificationService.createNotification({
        userId,
        type: "PAYMENT",
        title: "Payment Received",
        message: "Payment has been received.",
        data: complexData,
      });

      const persisted = await prisma.notification.findUnique({ where: { id: result.id } });
      expect(persisted?.data).toEqual(complexData);
    });
  });

  describe("Notification Retrieval", () => {
    let notif1Id: string;

    beforeAll(async () => {
      const notif1 = await notificationService.createNotification({
        userId,
        type: "BOOKING",
        title: "Booking 1",
        message: "Message 1",
      });
      await notificationService.createNotification({
        userId,
        type: "ORDER",
        title: "Order 1",
        message: "Message 2",
      });
      notif1Id = notif1.id;
    });

    it("should retrieve notification by ID", async () => {
      const result = await notificationService.getNotification(userId, notif1Id);

      expect(result.id).toBe(notif1Id);
      expect(result.type).toBe("BOOKING");
      expect(result.title).toBe("Booking 1");
    });

    it("should list all notifications with pagination", async () => {
      const result = await notificationService.listNotifications(userId, {
        page: 1,
        limit: 50,
      });

      expect(result.notifications.length).toBeGreaterThanOrEqual(2);
      expect(result.total).toBeGreaterThanOrEqual(2);
      expect(result.hasMore).toBeDefined();
    });

    it("should list only this user's notifications", async () => {
      const result = await notificationService.listNotifications(userId, {
        page: 1,
        limit: 50,
      });

      // All notifications should belong to this user
      for (const notif of result.notifications) {
        const persisted = await prisma.notification.findUnique({
          where: { id: notif.id },
        });
        expect(persisted?.userId).toBe(userId);
      }
    });

    it("should filter by type", async () => {
      const result = await notificationService.listNotifications(userId, {
        type: "BOOKING",
        limit: 50,
      });

      for (const notif of result.notifications) {
        expect(notif.type).toBe("BOOKING");
      }
    });

    it("should filter by isRead status", async () => {
      // Create unread notification
      const unreadNotif = await notificationService.createNotification({
        userId,
        type: "TRANSPORT",
        title: "Unread Transport",
        message: "Unread message",
      });

      const result = await notificationService.listNotifications(userId, {
        isRead: false,
        limit: 50,
      });

      const foundUnread = result.notifications.some((n) => n.id === unreadNotif.id);
      expect(foundUnread).toBe(true);

      for (const notif of result.notifications) {
        expect(notif.isRead).toBe(false);
      }
    });
  });

  describe("Read/Unread State", () => {
    let notifId: string;

    beforeAll(async () => {
      const notif = await notificationService.createNotification({
        userId,
        type: "MARKETPLACE",
        title: "New Offer",
        message: "You have a new offer",
      });
      notifId = notif.id;
    });

    it("should mark notification as read", async () => {
      const result = await notificationService.markAsRead(userId, notifId);

      expect(result.isRead).toBe(true);

      // Verify persistence
      const persisted = await prisma.notification.findUnique({ where: { id: notifId } });
      expect(persisted?.isRead).toBe(true);
    });

    it("should return correct unread count", async () => {
      // Create 3 unread notifications
      await notificationService.createNotification({
        userId,
        type: "LOT",
        title: "Unread 1",
        message: "Msg",
      });
      await notificationService.createNotification({
        userId,
        type: "LOT",
        title: "Unread 2",
        message: "Msg",
      });
      await notificationService.createNotification({
        userId,
        type: "LOT",
        title: "Unread 3",
        message: "Msg",
      });

      const count = await notificationService.getUnreadCount(userId);

      expect(count.unreadCount).toBeGreaterThanOrEqual(3);
    });

    it("should mark all notifications as read", async () => {
      const result = await notificationService.markAllAsRead(userId);

      expect(result.markedCount).toBeGreaterThanOrEqual(0);

      const countAfter = await notificationService.getUnreadCount(userId);
      expect(countAfter.unreadCount).toBe(0);
    });
  });

  describe("User Isolation (IDOR Protection)", () => {
    let user1NotifId: string;

    beforeAll(async () => {
      const notif = await notificationService.createNotification({
        userId,
        type: "BOOKING",
        title: "Private Notification",
        message: "Only for user 1",
      });
      user1NotifId = notif.id;
    });

    it("user A cannot access user B's notification", async () => {
      expect(notificationService.getNotification(userId2, user1NotifId)).rejects.toThrow(
        "Notification not found",
      );
    });

    it("user A cannot mark user B's notification as read", async () => {
      expect(notificationService.markAsRead(userId2, user1NotifId)).rejects.toThrow(
        "Notification not found",
      );
    });

    it("user A cannot see user B's notifications in list", async () => {
      const user1List = await notificationService.listNotifications(userId, { limit: 50 });
      const user2List = await notificationService.listNotifications(userId2, { limit: 50 });

      const userIdsInUser1List = new Set(user1List.notifications.map((n) => n.id));
      const userIdsInUser2List = new Set(user2List.notifications.map((n) => n.id));

      // No overlap
      for (const id of userIdsInUser2List) {
        expect(userIdsInUser1List.has(id)).toBe(false);
      }
    });
  });

  describe("Pagination", () => {
    beforeAll(async () => {
      // Create 25 notifications for pagination testing
      for (let i = 0; i < 25; i++) {
        await notificationService.createNotification({
          userId,
          type: "SYSTEM",
          title: `Pagination Test ${i}`,
          message: `Message ${i}`,
        });
      }
    });

    it("should paginate results correctly", async () => {
      const page1 = await notificationService.listNotifications(userId, {
        page: 1,
        limit: 10,
      });

      const page2 = await notificationService.listNotifications(userId, {
        page: 2,
        limit: 10,
      });

      expect(page1.notifications.length).toBeLessThanOrEqual(10);
      expect(page2.notifications.length).toBeLessThanOrEqual(10);

      // Ensure no overlap
      const page1Ids = new Set(page1.notifications.map((n) => n.id));
      for (const notif of page2.notifications) {
        expect(page1Ids.has(notif.id)).toBe(false);
      }
    });

    it("should indicate hasMore correctly", async () => {
      const totalCount = await prisma.notification.count({ where: { userId } });

      const page1 = await notificationService.listNotifications(userId, {
        page: 1,
        limit: 10,
      });

      if (totalCount > 10) {
        expect(page1.hasMore).toBe(true);
      }
    });

    it("should cap limit at 100", async () => {
      const result = await notificationService.listNotifications(userId, {
        limit: 200, // Request more than cap
      });

      expect(result.limit).toBeLessThanOrEqual(100);
    });
  });

  describe("Duplicate Prevention", () => {
    it("should prevent duplicate notifications within 5-minute window", async () => {
      const referenceId = `dup-test-${Date.now()}`;

      const notif1 = await notificationService.createNotification(
        {
          userId,
          type: "BOOKING",
          title: "Duplicate Prevention Test",
          message: "First attempt",
        },
        { preventDuplicates: true, referenceId },
      );

      const notif2 = await notificationService.createNotification(
        {
          userId,
          type: "BOOKING",
          title: "Duplicate Prevention Test",
          message: "Second attempt",
        },
        { preventDuplicates: true, referenceId },
      );

      // Should return the same notification ID
      expect(notif2.id).toBe(notif1.id);

      // Should only exist once in database
      const count = await prisma.notification.count({
        where: {
          userId,
          type: "BOOKING",
          data: { path: ["referenceId"], equals: referenceId },
        },
      });

      expect(count).toBe(1);
    });
  });

  describe("Notification Types", () => {
    it("should support all notification types from enum", async () => {
      const types = [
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
      ] as const;

      for (const type of types) {
        const notif = await notificationService.createNotification({
          userId,
          type,
          title: `Test ${type}`,
          message: `Message for ${type}`,
        });

        expect(notif.type).toBe(type);

        const persisted = await prisma.notification.findUnique({
          where: { id: notif.id },
        });
        expect(persisted?.type).toBe(type);
      }
    });
  });

  describe("Deletion", () => {
    let notifId: string;

    beforeAll(async () => {
      const notif = await notificationService.createNotification({
        userId,
        type: "SYSTEM",
        title: "To Delete",
        message: "This will be deleted",
      });
      notifId = notif.id;
    });

    it("should delete a notification by ID", async () => {
      const result = await notificationRepository.deleteNotification(userId, notifId);

      expect(result).toBeDefined();

      // Verify it's gone
      const persisted = await prisma.notification.findUnique({
        where: { id: notifId },
      });
      expect(persisted).toBeNull();
    });

    it("should not allow user to delete another user's notification", async () => {
      const user1Notif = await notificationService.createNotification({
        userId,
        type: "SYSTEM",
        title: "User 1 Notification",
        message: "Should not be deletable by user 2",
      });

      const result = await notificationRepository.deleteNotification(userId2, user1Notif.id);

      // Should return null (not found for this user)
      expect(result).toBeNull();

      // Verify it still exists for user 1
      const persisted = await prisma.notification.findUnique({
        where: { id: user1Notif.id },
      });
      expect(persisted).toBeDefined();
      expect(persisted?.userId).toBe(userId);
    });
  });
});
