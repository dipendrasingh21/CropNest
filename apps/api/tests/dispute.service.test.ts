jest.mock("../src/modules/disputes/dispute.repository", () => ({
  disputeRepository: {
    findOrderForDispute: jest.fn(),
    findActiveDisputeByOrderId: jest.fn(),
    createDispute: jest.fn(),
    findDisputeById: jest.fn(),
    listUserDisputes: jest.fn(),
    listAllDisputes: jest.fn(),
    updateDispute: jest.fn(),
  },
}));

jest.mock("../src/modules/notifications/notification.service", () => ({
  notificationService: {
    createNotification: jest.fn().mockResolvedValue({ id: "notif-1" }),
  },
}));
jest.mock("../src/lib/prisma", () => ({
  prisma: {
    electronicPOD: {
      findUnique: jest.fn().mockResolvedValue(null),
      update: jest.fn(),
    },
    escrowAccount: { updateMany: jest.fn() },
    $transaction: jest
      .fn()
      .mockImplementation((operation: ((tx: unknown) => unknown) | Promise<unknown>[]) =>
        typeof operation === "function"
          ? operation({
              escrowAccount: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
              electronicPOD: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
            })
          : Promise.all(operation),
      ),
  },
}));

import { DisputeStatus } from "@prisma/client";
import { disputeRepository } from "../src/modules/disputes/dispute.repository";
import { disputeService } from "../src/modules/disputes/dispute.service";
import { notificationService } from "../src/modules/notifications/notification.service";

describe("DisputeService (Unit)", () => {
  const mockOrder = {
    id: "order-123",
    orderNumber: "ORD-12345",
    buyerId: "buyer-user-1",
    farmerId: "farmer-user-1",
    status: "DELIVERED",
    totalAmount: { toString: () => "5000.00" },
    subtotal: { toString: () => "4800.00" },
    buyer: { id: "buyer-user-1", name: "Buyer Bob" },
    farmer: { id: "farmer-user-1", name: "Farmer Frank" },
  };

  const mockDispute = {
    id: "disp-1",
    orderId: "order-123",
    openedById: "buyer-user-1",
    status: DisputeStatus.OPEN,
    reason: "Damaged produce upon delivery",
    description: "Apples arrived bruised and decayed.",
    resolution: null,
    resolvedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    openedBy: { id: "buyer-user-1", name: "Buyer Bob", role: "BUYER" },
    order: {
      id: "order-123",
      orderNumber: "ORD-12345",
      buyerId: "buyer-user-1",
      farmerId: "farmer-user-1",
      status: "DELIVERED",
      totalAmount: { toString: () => "5000.00" },
      subtotal: { toString: () => "4800.00" },
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createDispute", () => {
    it("should allow a buyer to open a dispute and notify the farmer", async () => {
      (disputeRepository.findOrderForDispute as jest.Mock).mockResolvedValue(mockOrder);
      (disputeRepository.findActiveDisputeByOrderId as jest.Mock).mockResolvedValue(null);
      (disputeRepository.createDispute as jest.Mock).mockResolvedValue(mockDispute);

      const result = await disputeService.createDispute("buyer-user-1", {
        orderId: "order-123",
        reason: "Damaged produce upon delivery",
        description: "Apples arrived bruised and decayed.",
      });

      expect(result.id).toBe("disp-1");
      expect(result.status).toBe("OPEN");
      expect(result.counterpartyId).toBe("farmer-user-1");

      expect(notificationService.createNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "farmer-user-1",
          type: "DISPUTE",
          title: "Dispute Raised on Order",
        }),
      );
    });

    it("should allow a farmer to open a dispute and notify the buyer", async () => {
      (disputeRepository.findOrderForDispute as jest.Mock).mockResolvedValue(mockOrder);
      (disputeRepository.findActiveDisputeByOrderId as jest.Mock).mockResolvedValue(null);
      (disputeRepository.createDispute as jest.Mock).mockResolvedValue({
        ...mockDispute,
        openedById: "farmer-user-1",
        reason: "Payment issue",
      });

      const result = await disputeService.createDispute("farmer-user-1", {
        orderId: "order-123",
        reason: "Payment issue",
      });

      expect(result.id).toBe("disp-1");
      expect(result.counterpartyId).toBe("buyer-user-1");

      expect(notificationService.createNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "buyer-user-1",
          type: "DISPUTE",
          title: "Dispute Raised on Order",
        }),
      );
    });

    it("should reject dispute creation if target order is not found", async () => {
      (disputeRepository.findOrderForDispute as jest.Mock).mockResolvedValue(null);

      await expect(
        disputeService.createDispute("buyer-user-1", {
          orderId: "order-unknown",
          reason: "Damaged goods",
        }),
      ).rejects.toThrow("Order not found");
    });

    it("should reject dispute creation by an unrelated user (403 Forbidden)", async () => {
      (disputeRepository.findOrderForDispute as jest.Mock).mockResolvedValue(mockOrder);

      await expect(
        disputeService.createDispute("unrelated-user-999", {
          orderId: "order-123",
          reason: "Trying to dispute someone else's order",
        }),
      ).rejects.toThrow("You are not authorized to raise a dispute for this order");
    });

    it("should reject dispute creation if an active dispute already exists on the order (409 Conflict)", async () => {
      (disputeRepository.findOrderForDispute as jest.Mock).mockResolvedValue(mockOrder);
      (disputeRepository.findActiveDisputeByOrderId as jest.Mock).mockResolvedValue(mockDispute);

      await expect(
        disputeService.createDispute("buyer-user-1", {
          orderId: "order-123",
          reason: "Another dispute attempt",
        }),
      ).rejects.toThrow("An active dispute already exists for this order");
    });
  });

  describe("getDispute (IDOR Protection)", () => {
    it("should allow the claimant to view dispute details", async () => {
      (disputeRepository.findDisputeById as jest.Mock).mockResolvedValue(mockDispute);

      const result = await disputeService.getDispute("buyer-user-1", "BUYER", "disp-1");
      expect(result.id).toBe("disp-1");
      expect(result.orderId).toBe("order-123");
    });

    it("should allow the counterparty to view dispute details", async () => {
      (disputeRepository.findDisputeById as jest.Mock).mockResolvedValue(mockDispute);

      const result = await disputeService.getDispute("farmer-user-1", "FARMER", "disp-1");
      expect(result.id).toBe("disp-1");
    });

    it("should allow an ADMIN to view dispute details", async () => {
      (disputeRepository.findDisputeById as jest.Mock).mockResolvedValue(mockDispute);

      const result = await disputeService.getDispute("admin-1", "ADMIN", "disp-1");
      expect(result.id).toBe("disp-1");
    });

    it("should return 404 to an unrelated user to prevent IDOR and enumeration", async () => {
      (disputeRepository.findDisputeById as jest.Mock).mockResolvedValue(mockDispute);

      await expect(
        disputeService.getDispute("intruder-user-888", "BUYER", "disp-1"),
      ).rejects.toThrow("Dispute not found");
    });
  });

  describe("listDisputes", () => {
    it("should list user disputes for regular tenants", async () => {
      (disputeRepository.listUserDisputes as jest.Mock).mockResolvedValue([[mockDispute], 1]);

      const result = await disputeService.listDisputes("buyer-user-1", "BUYER", {
        page: 1,
        pageSize: 10,
      });

      expect(result.items.length).toBe(1);
      expect(result.total).toBe(1);
      expect(disputeRepository.listUserDisputes).toHaveBeenCalledWith(
        "buyer-user-1",
        expect.objectContaining({ page: 1, pageSize: 10 }),
      );
    });

    it("should list all disputes across the platform for ADMIN", async () => {
      (disputeRepository.listAllDisputes as jest.Mock).mockResolvedValue([[mockDispute], 1]);

      const result = await disputeService.listDisputes("admin-user-1", "ADMIN", {
        page: 1,
        pageSize: 20,
      });

      expect(result.items.length).toBe(1);
      expect(disputeRepository.listAllDisputes).toHaveBeenCalled();
    });
  });

  describe("updateDisputeStatus (Lifecycle & State Machine)", () => {
    it("should transition from OPEN to UNDER_REVIEW", async () => {
      (disputeRepository.findDisputeById as jest.Mock).mockResolvedValue(mockDispute);
      (disputeRepository.updateDispute as jest.Mock).mockResolvedValue({
        ...mockDispute,
        status: DisputeStatus.UNDER_REVIEW,
      });

      const result = await disputeService.updateDisputeStatus("admin-1", "disp-1", {
        status: DisputeStatus.UNDER_REVIEW,
      });

      expect(result.status).toBe("UNDER_REVIEW");
      expect(notificationService.createNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "DISPUTE",
          title: "Dispute UNDER REVIEW",
        }),
      );
    });

    it("should transition from UNDER_REVIEW to RESOLVED with resolution notes", async () => {
      (disputeRepository.findDisputeById as jest.Mock).mockResolvedValue({
        ...mockDispute,
        status: DisputeStatus.UNDER_REVIEW,
      });
      (disputeRepository.updateDispute as jest.Mock).mockResolvedValue({
        ...mockDispute,
        status: DisputeStatus.RESOLVED,
        resolution: "Both parties agreed to replacement crate.",
        resolvedAt: new Date(),
      });

      const result = await disputeService.updateDisputeStatus("admin-1", "disp-1", {
        status: DisputeStatus.RESOLVED,
        resolution: "Both parties agreed to replacement crate.",
      });

      expect(result.status).toBe("RESOLVED");
      expect(result.resolution).toBe("Both parties agreed to replacement crate.");
    });

    it("restores disputed escrow when the buyer's dispute is rejected", async () => {
      (disputeRepository.findDisputeById as jest.Mock).mockResolvedValue({
        ...mockDispute,
        status: DisputeStatus.UNDER_REVIEW,
      });
      (disputeRepository.updateDispute as jest.Mock).mockResolvedValue({
        ...mockDispute,
        status: DisputeStatus.REJECTED,
        resolution: "The evidence does not support the claim.",
        resolvedAt: new Date(),
      });

      await disputeService.updateDisputeStatus("admin-1", "disp-1", {
        status: DisputeStatus.REJECTED,
        resolution: "The evidence does not support the claim.",
      });

      const { prisma } = jest.requireMock("../src/lib/prisma");
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it("should reject transition to RESOLVED without resolution notes", async () => {
      (disputeRepository.findDisputeById as jest.Mock).mockResolvedValue({
        ...mockDispute,
        status: DisputeStatus.UNDER_REVIEW,
      });

      await expect(
        disputeService.updateDisputeStatus("admin-1", "disp-1", {
          status: DisputeStatus.RESOLVED,
          resolution: "",
        }),
      ).rejects.toThrow("Resolution notes of at least 5 characters are required");
    });

    it("should reject invalid status transition (RESOLVED -> OPEN)", async () => {
      (disputeRepository.findDisputeById as jest.Mock).mockResolvedValue({
        ...mockDispute,
        status: DisputeStatus.RESOLVED,
      });

      await expect(
        disputeService.updateDisputeStatus("admin-1", "disp-1", {
          status: DisputeStatus.OPEN,
        }),
      ).rejects.toThrow("Invalid dispute status transition from RESOLVED to OPEN");
    });

    it("should reject invalid status transition (REJECTED -> UNDER_REVIEW)", async () => {
      (disputeRepository.findDisputeById as jest.Mock).mockResolvedValue({
        ...mockDispute,
        status: DisputeStatus.REJECTED,
      });

      await expect(
        disputeService.updateDisputeStatus("admin-1", "disp-1", {
          status: DisputeStatus.UNDER_REVIEW,
        }),
      ).rejects.toThrow("Invalid dispute status transition from REJECTED to UNDER_REVIEW");
    });
  });
});
