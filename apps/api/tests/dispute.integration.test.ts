import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { DisputeStatus } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { disputeService } from "../src/modules/disputes/dispute.service";

describe("Disputes & Resolution Engine - PostgreSQL Integration", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const buyerId = `disp-buyer-${suffix}`;
  const farmerId = `disp-farmer-${suffix}`;
  const otherUserId = `disp-other-${suffix}`;
  const adminId = `disp-admin-${suffix}`;
  const cropId = `disp-crop-${suffix}`;
  const lotId = `disp-lot-${suffix}`;
  const orderId = `disp-order-${suffix}`;
  const secondOrderId = `disp-order-2-${suffix}`;
  const concurrentOrderId = `disp-order-conc-${suffix}`;

  beforeAll(async () => {
    // 1. Create users
    await prisma.user.createMany({
      data: [
        { id: buyerId, name: "Dispute Buyer", role: "BUYER" },
        { id: farmerId, name: "Dispute Farmer", role: "FARMER" },
        { id: otherUserId, name: "Dispute Other", role: "BUYER" },
        { id: adminId, name: "Dispute Admin", role: "ADMIN" },
      ],
    });

    // 2. Create test crop and produce lot
    await prisma.crop.create({
      data: { id: cropId, name: "Dispute Crop", slug: cropId },
    });

    await prisma.produceLot.create({
      data: {
        id: lotId,
        lotNumber: `LOT-${suffix}`,
        farmerId,
        cropId,
        originalQuantityKg: 500,
        currentQuantityKg: 500,
      },
    });

    // 3. Create test orders
    await prisma.order.createMany({
      data: [
        {
          id: orderId,
          orderNumber: `ORD-${suffix}-1`,
          buyerId,
          farmerId,
          status: "DELIVERED",
          subtotal: 5000,
          totalAmount: 5000,
        },
        {
          id: secondOrderId,
          orderNumber: `ORD-${suffix}-2`,
          buyerId,
          farmerId,
          status: "DELIVERED",
          subtotal: 3000,
          totalAmount: 3000,
        },
        {
          id: concurrentOrderId,
          orderNumber: `ORD-${suffix}-CONC`,
          buyerId,
          farmerId,
          status: "DELIVERED",
          subtotal: 4000,
          totalAmount: 4000,
        },
      ],
    });
  });

  afterAll(async () => {
    // Cleanup in reverse dependency order
    await prisma.notification.deleteMany({
      where: {
        userId: { in: [buyerId, farmerId, otherUserId, adminId] },
      },
    });
    await prisma.dispute.deleteMany({
      where: {
        orderId: { in: [orderId, secondOrderId, concurrentOrderId] },
      },
    });
    await prisma.order.deleteMany({
      where: {
        id: { in: [orderId, secondOrderId, concurrentOrderId] },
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
        id: { in: [buyerId, farmerId, otherUserId, adminId] },
      },
    });
    await prisma.$disconnect();
  });

  describe("Dispute Creation & Authorization", () => {
    it("allows buyer to create dispute and persists in PostgreSQL", async () => {
      const dispute = await disputeService.createDispute(buyerId, {
        orderId,
        reason: "Quality mismatch on arrival",
        description: "Produce arrived with severe fungal damage.",
      });

      expect(dispute.id).toBeDefined();
      expect(dispute.orderId).toBe(orderId);
      expect(dispute.openedById).toBe(buyerId);
      expect(dispute.status).toBe("OPEN");
      expect(dispute.counterpartyId).toBe(farmerId);

      // Verify direct database persistence
      const inDb = await prisma.dispute.findUnique({ where: { id: dispute.id } });
      expect(inDb).toBeDefined();
      expect(inDb?.status).toBe(DisputeStatus.OPEN);
      expect(inDb?.reason).toBe("Quality mismatch on arrival");
    });

    it("rejects dispute creation by an unrelated user (403 Forbidden)", async () => {
      await expect(
        disputeService.createDispute(otherUserId, {
          orderId,
          reason: "Trying to dispute an order I don't own",
        }),
      ).rejects.toThrow("You are not authorized to raise a dispute for this order");
    });

    it("rejects creating a second active dispute on the same order (409 Conflict)", async () => {
      await expect(
        disputeService.createDispute(farmerId, {
          orderId,
          reason: "Attempting duplicate active dispute",
        }),
      ).rejects.toThrow("An active dispute already exists for this order");
    });

    it("allows farmer to create a dispute on their second order", async () => {
      const dispute = await disputeService.createDispute(farmerId, {
        orderId: secondOrderId,
        reason: "Payment clearance withheld beyond terms",
        description: "Agreed terms were Net-7, now 21 days past due.",
      });

      expect(dispute.id).toBeDefined();
      expect(dispute.openedById).toBe(farmerId);
      expect(dispute.counterpartyId).toBe(buyerId);
      expect(dispute.status).toBe("OPEN");
    });

    it("handles concurrent dispute creation deterministically with 1 success and 1 conflict", async () => {
      const results = await Promise.allSettled([
        disputeService.createDispute(buyerId, {
          orderId: concurrentOrderId,
          reason: "Concurrent dispute attempt Alpha",
        }),
        disputeService.createDispute(buyerId, {
          orderId: concurrentOrderId,
          reason: "Concurrent dispute attempt Beta",
        }),
      ]);

      const fulfilled = results.filter((r) => r.status === "fulfilled");
      const rejected = results.filter((r) => r.status === "rejected");

      expect(fulfilled.length).toBe(1);
      expect(rejected.length).toBe(1);
      expect((rejected[0] as PromiseRejectedResult).reason.message).toContain(
        "An active dispute already exists for this order",
      );

      // Verify direct PostgreSQL persistence: exactly 1 dispute created for concurrentOrderId
      const inDb = await prisma.dispute.findMany({ where: { orderId: concurrentOrderId } });
      expect(inDb.length).toBe(1);
    });
  });

  describe("Visibility & IDOR Protection", () => {
    it("allows claimant to retrieve dispute detail", async () => {
      const disputes = await prisma.dispute.findMany({ where: { orderId } });
      const disputeId = disputes[0]!.id;

      const detail = await disputeService.getDispute(buyerId, "BUYER", disputeId);
      expect(detail.id).toBe(disputeId);
      expect(detail.order?.orderNumber).toBe(`ORD-${suffix}-1`);
    });

    it("allows counterparty to retrieve dispute detail", async () => {
      const disputes = await prisma.dispute.findMany({ where: { orderId } });
      const disputeId = disputes[0]!.id;

      const detail = await disputeService.getDispute(farmerId, "FARMER", disputeId);
      expect(detail.id).toBe(disputeId);
    });

    it("allows ADMIN to retrieve dispute detail", async () => {
      const disputes = await prisma.dispute.findMany({ where: { orderId } });
      const disputeId = disputes[0]!.id;

      const detail = await disputeService.getDispute(adminId, "ADMIN", disputeId);
      expect(detail.id).toBe(disputeId);
    });

    it("throws 404 to an unrelated user to prevent IDOR and enumeration", async () => {
      const disputes = await prisma.dispute.findMany({ where: { orderId } });
      const disputeId = disputes[0]!.id;

      await expect(disputeService.getDispute(otherUserId, "BUYER", disputeId)).rejects.toThrow(
        "Dispute not found",
      );
    });

    it("lists only relevant disputes for tenant, and all disputes for admin", async () => {
      const userList = await disputeService.listDisputes(buyerId, "BUYER", {
        page: 1,
        pageSize: 20,
      });
      expect(userList.items.length).toBeGreaterThanOrEqual(2);

      const otherList = await disputeService.listDisputes(otherUserId, "BUYER", {
        page: 1,
        pageSize: 20,
      });
      expect(otherList.items.length).toBe(0);

      const adminList = await disputeService.listDisputes(adminId, "ADMIN", {
        page: 1,
        pageSize: 20,
      });
      expect(adminList.total).toBeGreaterThanOrEqual(2);
    });
  });

  describe("Admin Resolution & State Transitions", () => {
    it("transitions dispute status from OPEN to UNDER_REVIEW", async () => {
      const disputes = await prisma.dispute.findMany({ where: { orderId } });
      const disputeId = disputes[0]!.id;

      const updated = await disputeService.updateDisputeStatus(adminId, disputeId, {
        status: "UNDER_REVIEW",
      });

      expect(updated.status).toBe("UNDER_REVIEW");

      const inDb = await prisma.dispute.findUnique({ where: { id: disputeId } });
      expect(inDb?.status).toBe(DisputeStatus.UNDER_REVIEW);
    });

    it("rejects resolving a dispute without resolution notes (400)", async () => {
      const disputes = await prisma.dispute.findMany({ where: { orderId } });
      const disputeId = disputes[0]!.id;

      await expect(
        disputeService.updateDisputeStatus(adminId, disputeId, {
          status: "RESOLVED",
        }),
      ).rejects.toThrow("Resolution notes of at least 5 characters are required");
    });

    it("transitions from UNDER_REVIEW to RESOLVED with notes and sets resolvedAt", async () => {
      const disputes = await prisma.dispute.findMany({ where: { orderId } });
      const disputeId = disputes[0]!.id;

      const updated = await disputeService.updateDisputeStatus(adminId, disputeId, {
        status: "RESOLVED",
        resolution: "Farmer agreed to issue replacement lot for damaged goods.",
      });

      expect(updated.status).toBe("RESOLVED");
      expect(updated.resolution).toBe("Farmer agreed to issue replacement lot for damaged goods.");
      expect(updated.resolvedAt).toBeDefined();

      const inDb = await prisma.dispute.findUnique({ where: { id: disputeId } });
      expect(inDb?.status).toBe(DisputeStatus.RESOLVED);
      expect(inDb?.resolvedAt).not.toBeNull();
    });

    it("rejects invalid transitions from terminal RESOLVED state (RESOLVED -> OPEN)", async () => {
      const disputes = await prisma.dispute.findMany({ where: { orderId } });
      const disputeId = disputes[0]!.id;

      await expect(
        disputeService.updateDisputeStatus(adminId, disputeId, {
          status: "OPEN" as any,
        }),
      ).rejects.toThrow("Invalid dispute status transition from RESOLVED to OPEN");
    });
  });
});
