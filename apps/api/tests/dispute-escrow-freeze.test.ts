import { Prisma } from "@prisma/client";
import { disputeService } from "../src/modules/disputes/dispute.service";
import { disputeRepository } from "../src/modules/disputes/dispute.repository";
import { prisma } from "../src/lib/prisma";

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    electronicPOD: { findUnique: jest.fn(), update: jest.fn() },
    escrowAccount: { updateMany: jest.fn() },
    $transaction: jest.fn(),
  },
}));
jest.mock("../src/modules/disputes/dispute.repository", () => ({
  disputeRepository: {
    findOrderForDispute: jest.fn(),
    findActiveDisputeByOrderId: jest.fn(),
    createDispute: jest.fn(),
  },
}));
jest.mock("../src/modules/notifications/notification.service", () => ({
  notificationService: { createNotification: jest.fn() },
}));

describe("buyer dispute escrow freeze window", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (disputeRepository.findOrderForDispute as jest.Mock).mockResolvedValue({
      id: "order-1",
      orderNumber: "ORD-1",
      buyerId: "buyer-1",
      farmerId: "farmer-1",
      status: "COMPLETED",
      subtotal: new Prisma.Decimal(1000),
      totalAmount: new Prisma.Decimal(1000),
    });
    (disputeRepository.findActiveDisputeByOrderId as jest.Mock).mockResolvedValue(null);
    (disputeRepository.createDispute as jest.Mock).mockImplementation(({ openedBy, ...input }) => ({
      id: "dispute-1",
      orderId: "order-1",
      openedById: openedBy.connect.id,
      openedBy: { name: "Buyer" },
      order: {
        id: "order-1",
        orderNumber: "ORD-1",
        buyerId: "buyer-1",
        farmerId: "farmer-1",
        status: "COMPLETED",
        subtotal: new Prisma.Decimal(1000),
        totalAmount: new Prisma.Decimal(1000),
      },
      status: "OPEN",
      reason: input.reason,
      description: input.description,
      resolution: null,
      resolvedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    (prisma.electronicPOD.findUnique as jest.Mock).mockResolvedValue({
      id: "pod-1",
      confirmedAt: new Date(),
      status: "CONFIRMED",
    });
    (prisma.escrowAccount.updateMany as jest.Mock).mockResolvedValue({ count: 1 });
    (prisma.$transaction as jest.Mock).mockResolvedValue([]);
  });

  it("freezes held escrow and marks ePOD disputed for disputes inside 24 hours", async () => {
    await disputeService.createDispute("buyer-1", {
      orderId: "order-1",
      reason: "QUALITY_ISSUE",
      description: "Produce quality differs from the approved grade",
    } as any);
    expect(prisma.escrowAccount.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { orderId: "order-1", status: { notIn: ["RELEASED", "FROZEN"] } },
        data: expect.objectContaining({ status: "DISPUTED" }),
      }),
    );
    expect(prisma.electronicPOD.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "pod-1" },
        data: expect.objectContaining({ disputeRaised: true, status: "DISPUTED" }),
      }),
    );
  });

  it("does not freeze escrow after the 24-hour buyer dispute window", async () => {
    (prisma.electronicPOD.findUnique as jest.Mock).mockResolvedValue({
      id: "pod-1",
      confirmedAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
      status: "CONFIRMED",
    });
    await disputeService.createDispute("buyer-1", {
      orderId: "order-1",
      reason: "QUALITY_ISSUE",
      description: "Late dispute",
    } as any);
    expect(prisma.escrowAccount.updateMany).not.toHaveBeenCalled();
    expect(prisma.electronicPOD.update).not.toHaveBeenCalled();
  });
});
