jest.mock("../src/lib/prisma", () => ({
  prisma: {
    $transaction: jest.fn(),
  },
}));
jest.mock("../src/config/env", () => ({ env: { escrowLedgerMode: "internal" } }));
jest.mock("../src/modules/audit-logs/immutable-audit-log.service", () => ({
  immutableAuditLogService: { record: jest.fn() },
}));

import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { immutableAuditLogService } from "../src/modules/audit-logs/immutable-audit-log.service";
import { custodyService } from "../src/modules/payments/custody.service";

describe("internal escrow release and refund ledger", () => {
  const tx = {
    escrowAccount: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      updateMany: jest.fn(),
      update: jest.fn(),
    },
    payoutSplit: {
      updateMany: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.$transaction as jest.Mock).mockImplementation(
      (operation: (transaction: typeof tx) => unknown) => operation(tx),
    );
  });

  it("releases only ePODs beyond the 24-hour dispute window and readies due splits", async () => {
    tx.escrowAccount.findMany.mockResolvedValue([
      { id: "escrow-1", heldAmount: new Prisma.Decimal("100.00") },
    ]);
    tx.escrowAccount.updateMany.mockResolvedValue({ count: 1 });
    tx.payoutSplit.updateMany.mockResolvedValue({ count: 2 });
    const now = new Date("2026-12-26T12:00:00.000Z");

    await expect(custodyService.markDueSplitsReadyForPsp(now)).resolves.toBe(2);

    expect(tx.escrowAccount.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          order: expect.objectContaining({
            electronicPOD: {
              is: expect.objectContaining({
                status: "CONFIRMED",
                confirmedAt: { lte: new Date("2026-12-25T12:00:00.000Z") },
              }),
            },
            disputes: { none: { status: { in: ["OPEN", "UNDER_REVIEW", "ESCALATED"] } } },
          }),
        }),
      }),
    );
    expect(tx.escrowAccount.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "escrow-1", status: "HELD" },
        data: expect.objectContaining({
          status: "RELEASED",
          releasedAmount: new Prisma.Decimal("100.00"),
          fullyReleasedAt: now,
        }),
      }),
    );
  });

  it("records provider-confirmed partial refunds and reduces unsettled recipient splits", async () => {
    tx.escrowAccount.findUnique.mockResolvedValue({
      id: "escrow-1",
      order: { buyerId: "buyer-1" },
      status: "RELEASED",
      totalAmount: new Prisma.Decimal("100.00"),
      refundedAmount: new Prisma.Decimal("0.00"),
      payoutSplits: [
        {
          id: "farmer-split",
          recipientType: "FARMER",
          amount: new Prisma.Decimal("75.00"),
          status: "READY_FOR_PSP",
        },
        {
          id: "platform-split",
          recipientType: "PLATFORM",
          amount: new Prisma.Decimal("25.00"),
          status: "PENDING",
        },
      ],
    });
    tx.payoutSplit.update.mockResolvedValue({});
    tx.escrowAccount.update.mockResolvedValue({ id: "escrow-1" });

    const result = await custodyService.recordRefund("order-1", "buyer-1", 20);

    expect(tx.payoutSplit.update).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: { id: "farmer-split" },
        data: { amount: new Prisma.Decimal(60), status: "PENDING" },
      }),
    );
    expect(tx.payoutSplit.update).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: { id: "platform-split" },
        data: { amount: new Prisma.Decimal(20), status: "PENDING" },
      }),
    );
    expect(tx.escrowAccount.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "escrow-1" },
        data: { refundedAmount: new Prisma.Decimal(20), status: "PARTIALLY_REFUNDED" },
      }),
    );
    expect(result).toEqual({
      escrow: { id: "escrow-1" },
      refundedAmount: 20,
    });
    expect(immutableAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: "buyer-1",
        action: "ESCROW_REFUND_RECORDED",
        entityId: "escrow-1",
      }),
    );
  });

  it("does not permit an internal refund while funds remain held", async () => {
    tx.escrowAccount.findUnique.mockResolvedValue({
      id: "escrow-1",
      order: { buyerId: "buyer-1" },
      status: "HELD",
      totalAmount: new Prisma.Decimal("100.00"),
      refundedAmount: new Prisma.Decimal("0.00"),
      payoutSplits: [],
    });

    await expect(custodyService.recordRefund("order-1", "buyer-1", 10)).rejects.toMatchObject({
      code: "ESCROW_HOLD_ACTIVE",
      statusCode: 409,
    });
  });
});
