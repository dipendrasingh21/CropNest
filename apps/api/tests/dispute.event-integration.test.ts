import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { disputeService } from "../src/modules/disputes/dispute.service";

describe("Domain Event Integration: Disputes", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const buyerId = `ev-buyer-${suffix}`;
  const farmerId = `ev-farmer-${suffix}`;
  const otherId = `ev-other-${suffix}`;
  const adminId = `ev-admin-${suffix}`;
  const cropId = `ev-crop-${suffix}`;
  const lotId = `ev-lot-${suffix}`;
  const orderId = `ev-order-${suffix}`;
  const orderId2 = `ev-order-2-${suffix}`;

  beforeAll(async () => {
    // 1. Create users
    await prisma.user.createMany({
      data: [
        { id: buyerId, name: "Event Buyer", role: "BUYER" },
        { id: farmerId, name: "Event Farmer", role: "FARMER" },
        { id: otherId, name: "Event Other", role: "BUYER" },
        { id: adminId, name: "Event Admin", role: "ADMIN" },
      ],
    });

    // 2. Create crop and lot
    await prisma.crop.create({
      data: { id: cropId, name: "Event Crop", slug: cropId },
    });

    await prisma.produceLot.create({
      data: {
        id: lotId,
        lotNumber: `LOT-EV-${suffix}`,
        farmerId,
        cropId,
        originalQuantityKg: 1000,
        currentQuantityKg: 1000,
      },
    });

    // 3. Create orders
    await prisma.order.createMany({
      data: [
        {
          id: orderId,
          orderNumber: `ORD-EV-${suffix}-1`,
          buyerId,
          farmerId,
          status: "DELIVERED",
          subtotal: 10000,
          totalAmount: 10000,
        },
        {
          id: orderId2,
          orderNumber: `ORD-EV-${suffix}-2`,
          buyerId,
          farmerId,
          status: "DELIVERED",
          subtotal: 8000,
          totalAmount: 8000,
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma.notification.deleteMany({
      where: {
        userId: { in: [buyerId, farmerId, otherId, adminId] },
      },
    });
    await prisma.dispute.deleteMany({
      where: {
        orderId: { in: [orderId, orderId2] },
      },
    });
    await prisma.order.deleteMany({
      where: {
        id: { in: [orderId, orderId2] },
      },
    });
    await prisma.produceLot.deleteMany({
      where: { id: lotId },
    });
    await prisma.crop.deleteMany({
      where: { id: cropId },
    });
    await prisma.user.deleteMany({
      where: {
        id: { in: [buyerId, farmerId, otherId, adminId] },
      },
    });
    await prisma.$disconnect();
  });

  describe("Dispute Creation Event Notifications", () => {
    it("creates DISPUTE notification for farmer when buyer raises a dispute", async () => {
      const initialCount = await prisma.notification.count({
        where: { userId: farmerId, type: "DISPUTE" },
      });

      const dispute = await disputeService.createDispute(buyerId, {
        orderId,
        reason: "Produce rot observed during unloading",
        description: "Approximately 30% of crates showed cold damage and fungal growth.",
      });

      expect(dispute.id).toBeDefined();

      const notifications = await prisma.notification.findMany({
        where: { userId: farmerId, type: "DISPUTE" },
        orderBy: { createdAt: "desc" },
      });

      expect(notifications.length).toBe(initialCount + 1);
      const latest = notifications[0]!;
      expect(latest.title).toBe("Dispute Raised on Order");
      expect(latest.message).toContain(`ORD-EV-${suffix}-1`);
      expect(latest.message).toContain("Produce rot observed");
      expect((latest.data as any).disputeId).toBe(dispute.id);
      expect((latest.data as any).openedById).toBe(buyerId);
    });

    it("creates DISPUTE notification for buyer when farmer raises a dispute", async () => {
      const initialCount = await prisma.notification.count({
        where: { userId: buyerId, type: "DISPUTE" },
      });

      const dispute = await disputeService.createDispute(farmerId, {
        orderId: orderId2,
        reason: "Payment clearance withheld beyond terms",
      });

      expect(dispute.id).toBeDefined();

      const notifications = await prisma.notification.findMany({
        where: { userId: buyerId, type: "DISPUTE" },
        orderBy: { createdAt: "desc" },
      });

      expect(notifications.length).toBe(initialCount + 1);
      const latest = notifications[0]!;
      expect(latest.title).toBe("Dispute Raised on Order");
      expect(latest.message).toContain(`ORD-EV-${suffix}-2`);
      expect((latest.data as any).disputeId).toBe(dispute.id);
      expect((latest.data as any).openedById).toBe(farmerId);
    });
  });

  describe("Dispute Resolution Event Notifications", () => {
    it("notifies both claimant and counterparty when dispute is resolved by admin", async () => {
      const disputes = await prisma.dispute.findMany({ where: { orderId } });
      const disputeId = disputes[0]!.id;

      const buyerNotifCountBefore = await prisma.notification.count({
        where: { userId: buyerId, type: "DISPUTE" },
      });
      const farmerNotifCountBefore = await prisma.notification.count({
        where: { userId: farmerId, type: "DISPUTE" },
      });

      await disputeService.updateDisputeStatus(adminId, disputeId, {
        status: "RESOLVED",
        resolution: "Farmer agreed to issue credit memo for affected produce.",
      });

      const buyerNotifCountAfter = await prisma.notification.count({
        where: { userId: buyerId, type: "DISPUTE" },
      });
      const farmerNotifCountAfter = await prisma.notification.count({
        where: { userId: farmerId, type: "DISPUTE" },
      });

      expect(buyerNotifCountAfter).toBe(buyerNotifCountBefore + 1);
      expect(farmerNotifCountAfter).toBe(farmerNotifCountBefore + 1);

      const latestBuyerNotif = await prisma.notification.findFirst({
        where: { userId: buyerId, type: "DISPUTE" },
        orderBy: { createdAt: "desc" },
      });
      expect(latestBuyerNotif?.title).toBe("Dispute RESOLVED");
      expect(latestBuyerNotif?.message).toContain("RESOLVED");
    });
  });

  describe("Failure Paths & Safety", () => {
    it("does not create false notifications when dispute creation fails authorization", async () => {
      const notifCountBefore = await prisma.notification.count({
        where: { type: "DISPUTE" },
      });

      await expect(
        disputeService.createDispute(otherId, {
          orderId,
          reason: "Unauthorized dispute",
        }),
      ).rejects.toThrow("You are not authorized to raise a dispute for this order");

      const notifCountAfter = await prisma.notification.count({
        where: { type: "DISPUTE" },
      });

      expect(notifCountAfter).toBe(notifCountBefore);
    });

    it("does not leak notifications to unrelated third parties", async () => {
      const otherNotifications = await prisma.notification.findMany({
        where: { userId: otherId },
      });

      expect(otherNotifications.length).toBe(0);
    });
  });
});
