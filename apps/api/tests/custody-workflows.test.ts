import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { custodyService, payoutSchedule } from "../src/modules/payments/custody.service";
import { prisma } from "../src/lib/prisma";

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    transportBooking: { findFirst: jest.fn() },
    dispatchPass: { findUnique: jest.fn() },
    electronicPOD: { findUnique: jest.fn() },
    platformSetting: { findUnique: jest.fn() },
    $transaction: jest.fn(),
  },
}));
jest.mock("../src/config/env", () => ({ env: { escrowLedgerMode: "disabled" } }));
jest.mock("../src/modules/audit-logs/immutable-audit-log.service", () => ({
  immutableAuditLogService: { record: jest.fn() },
}));

const transaction = {
  dispatchPass: { create: jest.fn() },
  electronicPOD: { create: jest.fn() },
  payoutMilestone: { upsert: jest.fn() },
  escrowAccount: { update: jest.fn() },
};

describe("dispatch pass, ePOD, and payout scheduling", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.$transaction as jest.Mock).mockImplementation(
      (operation: (tx: typeof transaction) => unknown) => operation(transaction),
    );
  });

  it("issues a dual-weight dispatch pass and stores only a hash of its six-digit OTP", async () => {
    (prisma.transportBooking.findFirst as jest.Mock).mockResolvedValue({
      id: "transport-1",
      orderId: "order-1",
      status: "PICKED_UP",
      order: { id: "order-1" },
    });
    (prisma.dispatchPass.findUnique as jest.Mock).mockResolvedValue(null);
    (transaction.dispatchPass.create as jest.Mock).mockImplementation(({ data }) => ({
      id: "pass-1",
      ...data,
    }));
    const result = await custodyService.issueDispatchPass("transporter-1", "transport-1", {
      grossWeightKg: 110,
      tareWeightKg: 10,
      latitude: 28.6,
      longitude: 77.2,
    });
    expect(result.netWeightKg).toBe(100);
    expect(result.otp).toMatch(/^\d{6}$/);
    expect((transaction.dispatchPass.create as jest.Mock).mock.calls[0][0].data).toEqual(
      expect.objectContaining({
        grossWeightKg: new Prisma.Decimal(110),
        tareWeightKg: new Prisma.Decimal(10),
        netWeightKg: new Prisma.Decimal(100),
        otp: createHash("sha256").update(result.otp).digest("hex"),
      }),
    );
  });

  it("freezes escrow on ePOD weight variance above 2 percent and keeps geo-tagged evidence", async () => {
    (prisma.transportBooking.findFirst as jest.Mock).mockResolvedValue({
      id: "transport-1",
      orderId: "order-1",
      order: { id: "order-1", escrowAccount: { id: "escrow-1" } },
      transporter: { userId: "transporter-1" },
    });
    (prisma.dispatchPass.findUnique as jest.Mock).mockResolvedValue({
      id: "pass-1",
      qrCode: "qr-code",
      otp: createHash("sha256").update("123456").digest("hex"),
      netWeightKg: new Prisma.Decimal(100),
      moisturePercentage: new Prisma.Decimal(10),
    });
    (prisma.electronicPOD.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.platformSetting.findUnique as jest.Mock).mockResolvedValue(null);
    (transaction.electronicPOD.create as jest.Mock).mockImplementation(({ data }) => ({
      id: "pod-1",
      ...data,
    }));
    await custodyService.confirmEPOD("buyer-1", "transport-1", {
      confirmationMethod: "OTP",
      confirmationCode: "123456",
      grossWeightKg: 107,
      tareWeightKg: 10,
      moisturePercentage: 10,
      latitude: 28.6,
      longitude: 77.2,
      weighSlipUrl: "https://example.test/slip",
    });
    expect(transaction.escrowAccount.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "FROZEN" }),
      }),
    );
    expect((transaction.electronicPOD.create as jest.Mock).mock.calls[0][0].data).toEqual(
      expect.objectContaining({
        status: "DISPUTED",
        locationLat: new Prisma.Decimal(28.6),
        weighSlipUrl: "https://example.test/slip",
      }),
    );
  });

  it("freezes ePOD on moisture variance above 3 percent", async () => {
    (prisma.transportBooking.findFirst as jest.Mock).mockResolvedValue({
      id: "transport-1",
      orderId: "order-1",
      order: { id: "order-1", escrowAccount: { id: "escrow-1" } },
      transporter: { userId: "transporter-1" },
    });
    (prisma.dispatchPass.findUnique as jest.Mock).mockResolvedValue({
      id: "pass-1",
      qrCode: "qr-code",
      otp: createHash("sha256").update("123456").digest("hex"),
      netWeightKg: new Prisma.Decimal(100),
      moisturePercentage: new Prisma.Decimal(10),
    });
    (prisma.electronicPOD.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.platformSetting.findUnique as jest.Mock).mockResolvedValue(null);
    (transaction.electronicPOD.create as jest.Mock).mockImplementation(({ data }) => ({
      id: "pod-2",
      ...data,
    }));
    await custodyService.confirmEPOD("buyer-1", "transport-1", {
      confirmationMethod: "QR",
      confirmationCode: "qr-code",
      grossWeightKg: 110,
      tareWeightKg: 10,
      moisturePercentage: 14,
      latitude: 28.6,
      longitude: 77.2,
    });
    expect(transaction.escrowAccount.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "FROZEN" }),
      }),
    );
  });

  it("schedules uncontested platform/storage shares for T+1 and seller/transport shares for T+2", () => {
    const now = new Date("2026-01-01T12:00:00.000Z");
    const schedule = payoutSchedule(now);
    expect(schedule.t1.toISOString()).toBe("2026-01-02T12:00:00.000Z");
    expect(schedule.t2.toISOString()).toBe("2026-01-03T12:00:00.000Z");
  });
});
