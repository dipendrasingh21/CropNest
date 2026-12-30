import { enforcementService } from "../src/modules/admin/enforcement.service";
import { isIdentityBlacklisted } from "../src/common/utils/blacklist";
import { prisma } from "../src/lib/prisma";
import { refreshSessionRepository } from "../src/modules/auth/refresh-session.repository";
import { notificationService } from "../src/modules/notifications/notification.service";

jest.mock("../src/config/env", () => ({
  env: { blacklistHashKey: "a".repeat(32), escrowLedgerMode: "disabled" },
}));
jest.mock("../src/lib/prisma", () => ({
  prisma: {
    user: { findUnique: jest.fn() },
    enforcementAction: { findFirst: jest.fn() },
    document: { findMany: jest.fn() },
    blacklist: { findFirst: jest.fn() },
    $transaction: jest.fn(),
  },
}));
jest.mock("../src/modules/auth/refresh-session.repository", () => ({
  refreshSessionRepository: { revokeAllUserSessions: jest.fn() },
}));
jest.mock("../src/modules/notifications/notification.service", () => ({
  notificationService: { createNotificationInTransaction: jest.fn() },
}));
jest.mock("../src/modules/audit-logs/immutable-audit-log.service", () => ({
  immutableAuditLogService: { record: jest.fn() },
}));

const tx = {
  lotListing: { findMany: jest.fn(), updateMany: jest.fn() },
  transportVehicle: { findMany: jest.fn(), updateMany: jest.fn() },
  transportBooking: { findMany: jest.fn() },
  storageBooking: { findMany: jest.fn() },
  user: { update: jest.fn(), findMany: jest.fn() },
  enforcementAction: { create: jest.fn(), update: jest.fn() },
  operationsHandoff: { create: jest.fn() },
  blacklist: { upsert: jest.fn(), updateMany: jest.fn() },
};

describe("enforcement, blacklist, and evidence reactivation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "target-1",
      phone: "+919876543210",
      status: "ACTIVE",
      role: "BUYER",
    });
    (prisma.enforcementAction.findFirst as jest.Mock).mockResolvedValue(null);
    (prisma.$transaction as jest.Mock).mockImplementation(
      (operation: (transaction: typeof tx) => unknown) => operation(tx),
    );
    tx.lotListing.findMany.mockResolvedValue([]);
    tx.transportVehicle.findMany.mockResolvedValue([]);
    tx.transportBooking.findMany.mockResolvedValue([]);
    tx.storageBooking.findMany.mockResolvedValue([]);
    tx.user.findMany.mockResolvedValue([]);
    tx.enforcementAction.create.mockResolvedValue({ id: "action-1" });
    tx.operationsHandoff.create.mockResolvedValue({ id: "handoff-1" });
  });

  it.each([
    ["SOFT_WARNING", undefined],
    ["FEATURE_RESTRICTION", "FEATURE_RESTRICTED"],
    ["TEMPORARY_SUSPENSION", "SUSPENDED"],
    ["PERMANENT_BAN", "PERMANENTLY_BANNED"],
  ] as const)(
    "applies the %s tier with the correct account state",
    async (tier, expectedStatus) => {
      await enforcementService.apply(
        { userId: "admin-1", role: "SUPER_ADMIN" },
        "target-1",
        {
          tier,
          reason: "Policy enforcement test reason",
          ...(tier === "TEMPORARY_SUSPENSION"
            ? { expiresAt: new Date(Date.now() + 86_400_000) }
            : {}),
          ...(tier === "PERMANENT_BAN"
            ? { blacklistIdentities: [{ type: "PAN" as const, value: "ABCDE1234F" }] }
            : {}),
          auditReason: "Reviewed evidence and policy",
        },
        {},
      );
      if (expectedStatus) {
        expect(tx.user.update).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({ status: expectedStatus }),
          }),
        );
      } else {
        expect(tx.user.update).not.toHaveBeenCalled();
      }
      if (tier === "PERMANENT_BAN") expect(tx.blacklist.upsert).toHaveBeenCalled();
      if (tier === "TEMPORARY_SUSPENSION" || tier === "PERMANENT_BAN") {
        expect(refreshSessionRepository.revokeAllUserSessions).toHaveBeenCalledWith("target-1");
      }
    },
  );

  it("does not allow enforcement to remove a SUPER_ADMIN account", async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "target-1",
      phone: null,
      status: "ACTIVE",
      role: "SUPER_ADMIN",
    });

    await expect(
      enforcementService.apply(
        { userId: "admin-1", role: "SUPER_ADMIN" },
        "target-1",
        {
          tier: "PERMANENT_BAN",
          reason: "Administrative policy enforcement",
          auditReason: "Reviewed administrator account",
        },
        {},
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN_TARGET", statusCode: 403 });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("creates an Operations handoff and notifications for active trips and storage bookings", async () => {
    tx.transportBooking.findMany.mockResolvedValue([{ id: "trip-1" }]);
    tx.storageBooking.findMany.mockResolvedValue([{ id: "booking-1" }]);
    tx.user.findMany.mockResolvedValue([{ id: "ops-manager-1" }]);
    await enforcementService.apply(
      { userId: "admin-1", role: "SUPER_ADMIN" },
      "target-1",
      {
        tier: "TEMPORARY_SUSPENSION",
        reason: "Operator suspension requires immediate handoff",
        expiresAt: new Date(Date.now() + 86_400_000),
        auditReason: "Verified active operator obligations",
      },
      {},
    );
    expect(tx.operationsHandoff.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          affectedUserId: "target-1",
          activeTripIds: ["trip-1"],
          activeBookingIds: ["booking-1"],
        }),
      }),
    );
    expect(notificationService.createNotificationInTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "ops-manager-1", title: "Enforcement operations handoff" }),
      tx,
    );
  });

  it("reactivates only with verified corrective evidence and enters monitored status", async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "target-1",
      status: "PERMANENTLY_BANNED",
    });
    (prisma.document.findMany as jest.Mock).mockResolvedValue([{ id: "evidence-1" }]);
    (prisma.enforcementAction.findFirst as jest.Mock).mockResolvedValue({
      id: "action-1",
      actionDetails: { blacklistedIdentityHashes: [{ type: "PAN", hash: "hash-1" }] },
    });
    await enforcementService.reactivate(
      { userId: "admin-1", role: "SUPER_ADMIN" },
      "target-1",
      { evidenceDocumentIds: ["evidence-1"], auditReason: "Corrective evidence verified" },
      {},
    );
    expect(tx.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "MONITORED" }),
      }),
    );
    expect(tx.blacklist.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ entityType: "PAN", entityValue: "hash-1" }),
        data: { isActive: false },
      }),
    );
  });

  it("exposes blacklist matching without storing raw identifiers", async () => {
    (prisma.blacklist.findFirst as jest.Mock).mockResolvedValue({ id: "blacklist-1" });
    await expect(isIdentityBlacklisted("PHONE", "+91 9876543210")).resolves.toBe(true);
    expect(prisma.blacklist.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ entityType: "PHONE", entityValue: expect.any(String) }),
      }),
    );
  });
});
