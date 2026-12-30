import { verificationService } from "../src/modules/admin/verification.service";
import { prisma } from "../src/lib/prisma";
import { immutableAuditLogService } from "../src/modules/audit-logs/immutable-audit-log.service";

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    user: { findUnique: jest.fn(), update: jest.fn() },
    document: { findFirst: jest.fn() },
    verificationRequest: { create: jest.fn() },
    $transaction: jest.fn(),
  },
}));
jest.mock("../src/modules/audit-logs/immutable-audit-log.service", () => ({
  immutableAuditLogService: { record: jest.fn() },
}));

describe("verification lifecycle and manual override", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.$transaction as jest.Mock).mockImplementation(async (operation: (tx: any) => unknown) =>
      operation({
        verificationRequest: { create: jest.fn().mockResolvedValue({ id: "verification-1" }) },
        user: { update: jest.fn() },
      }),
    );
  });

  it("requires IN_REVIEW before verification approval", async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "user-1",
      verificationStatus: "UNVERIFIED",
    });
    await expect(
      verificationService.review(
        { userId: "officer-1", role: "VERIFICATION_OFFICER" },
        "user-1",
        { status: "VERIFIED", documentType: "IDENTITY", auditReason: "Evidence review complete" },
        { ipAddress: "127.0.0.1" },
      ),
    ).rejects.toMatchObject({ code: "INVALID_VERIFICATION_TRANSITION" });
  });

  it("supports the UNVERIFIED to IN_REVIEW to VERIFIED lifecycle with evidence", async () => {
    (prisma.user.findUnique as jest.Mock)
      .mockResolvedValueOnce({ id: "user-1", verificationStatus: "UNVERIFIED" })
      .mockResolvedValueOnce({ id: "user-1", verificationStatus: "IN_REVIEW" });
    (prisma.document.findFirst as jest.Mock).mockResolvedValue({ id: "document-1" });
    const actor = { userId: "officer-1", role: "VERIFICATION_OFFICER" as const };
    await verificationService.review(
      actor,
      "user-1",
      {
        status: "IN_REVIEW",
        documentType: "IDENTITY",
        auditReason: "Review started after submission",
      },
      {},
    );
    await verificationService.review(
      actor,
      "user-1",
      {
        status: "VERIFIED",
        documentType: "IDENTITY",
        auditReason: "Identity evidence verified",
      },
      {},
    );
    expect(prisma.document.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", verificationStatus: "VERIFIED" },
      }),
    );
  });

  it("allows a verified credential to expire", async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "user-1",
      verificationStatus: "VERIFIED",
    });
    await verificationService.review(
      { userId: "officer-1", role: "VERIFICATION_OFFICER" },
      "user-1",
      {
        status: "EXPIRED",
        documentType: "IDENTITY",
        auditReason: "Verification validity period ended",
      },
      {},
    );
    expect(immutableAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "USER_VERIFICATION_REVIEWED",
        newValues: expect.objectContaining({ status: "EXPIRED" }),
      }),
    );
  });

  it("accepts a 30-day override and rejects an override longer than 30 days", async () => {
    await expect(
      verificationService.manualOverride(
        { userId: "admin-1", role: "SUPER_ADMIN" },
        "user-1",
        {
          documentType: "IDENTITY",
          overrideDays: 31,
          overrideReason: "Temporary exception",
          auditReason: "Approved exception",
        },
        {},
      ),
    ).rejects.toMatchObject({ code: "INVALID_OVERRIDE_DURATION" });
    expect(prisma.user.findUnique).not.toHaveBeenCalled();

    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "user-1",
      verificationStatus: "IN_REVIEW",
    });
    await verificationService.manualOverride(
      { userId: "admin-1", role: "SUPER_ADMIN" },
      "user-1",
      {
        documentType: "IDENTITY",
        overrideDays: 30,
        overrideReason: "Time-limited exception",
        auditReason: "Approved time-limited exception",
      },
      {},
    );
    expect(immutableAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "USER_VERIFICATION_MANUAL_OVERRIDE",
      }),
    );
  });
});
