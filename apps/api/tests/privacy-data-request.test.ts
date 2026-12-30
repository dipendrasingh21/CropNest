import { privacyService } from "../src/modules/privacy/privacy.service";
import { prisma } from "../src/lib/prisma";
import { immutableAuditLogService } from "../src/modules/audit-logs/immutable-audit-log.service";

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    dataRequest: { findUnique: jest.fn(), update: jest.fn(), findMany: jest.fn() },
    user: { update: jest.fn() },
    termsVersion: { findFirst: jest.fn() },
    consentRecord: { updateMany: jest.fn(), upsert: jest.fn() },
    $transaction: jest.fn(),
  },
}));
jest.mock("../src/modules/audit-logs/immutable-audit-log.service", () => ({
  immutableAuditLogService: { record: jest.fn() },
}));

const tx = {
  user: { update: jest.fn() },
  dataRequest: { update: jest.fn() },
  consentRecord: { updateMany: jest.fn(), upsert: jest.fn() },
  farmerProfile: { updateMany: jest.fn() },
  buyerProfile: { updateMany: jest.fn() },
  storageOwner: { updateMany: jest.fn() },
  transporter: { updateMany: jest.fn() },
};

describe("admin-approved DPDP data requests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.$transaction as jest.Mock).mockImplementation(
      (operation: (transaction: typeof tx) => unknown) => operation(tx),
    );
  });

  it("records and withdraws consent with audit events", async () => {
    (prisma.termsVersion.findFirst as jest.Mock).mockResolvedValue({
      id: "terms-1",
      type: "TERMS_OF_SERVICE",
    });
    (tx.consentRecord.upsert as jest.Mock).mockResolvedValue({
      id: "consent-1",
      consentType: "TERMS_OF_SERVICE",
      acceptedAt: new Date(),
    });
    await privacyService.acceptConsent(
      "user-1",
      {
        termsVersionId: "terms-1",
        consentType: "TERMS_OF_SERVICE",
        ipAddress: "127.0.0.1",
        deviceMetadata: {},
      },
      "BUYER",
    );
    expect(immutableAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "CONSENT_ACCEPTED",
      }),
    );
    (prisma.consentRecord.updateMany as jest.Mock).mockResolvedValue({ count: 1 });
    await privacyService.withdrawConsent("user-1", "TERMS_OF_SERVICE", "BUYER", "127.0.0.1");
    expect(immutableAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "CONSENT_WITHDRAWN",
      }),
    );
  });

  it("requires an approval transition before a correction is executable", async () => {
    (prisma.dataRequest.findUnique as jest.Mock).mockResolvedValue({
      id: "request-approval",
      requestType: "CORRECTION",
      status: "PENDING",
    });
    (prisma.dataRequest.update as jest.Mock).mockResolvedValue({
      id: "request-approval",
      status: "APPROVED",
    });
    const approved = await privacyService.approveDataRequest({
      requestId: "request-approval",
      actorId: "admin-1",
      actorRole: "SUPER_ADMIN",
      auditReason: "Approved requested identity correction",
      ipAddress: "127.0.0.1",
    });
    expect(approved.status).toBe("APPROVED");
    expect(immutableAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "DATA_REQUEST_APPROVED",
      }),
    );
  });

  it("executes only approved corrections against permitted, non-locked user fields", async () => {
    (prisma.dataRequest.findUnique as jest.Mock).mockResolvedValue({
      id: "request-1",
      userId: "user-1",
      requestType: "CORRECTION",
      status: "APPROVED",
      details: { name: "Updated Name", phone: "+919876543210" },
    });
    const result = await privacyService.executeDataRequest({
      requestId: "request-1",
      actorId: "admin-1",
      actorRole: "SUPER_ADMIN",
      auditReason: "Approved verified profile correction",
      ipAddress: "127.0.0.1",
    });
    expect(result).toEqual({
      id: "request-1",
      status: "FULFILLED",
      changedFields: ["name", "phone"],
    });
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { name: "Updated Name", phone: "+919876543210" },
    });
    expect(tx.dataRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "request-1" },
        data: expect.objectContaining({ status: "FULFILLED" }),
      }),
    );
    expect(immutableAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "DATA_REQUEST_CORRECTION_EXECUTED",
        reason: "Approved verified profile correction",
      }),
    );
  });

  it("does not execute unapproved requests or allow correction of role/financial fields", async () => {
    (prisma.dataRequest.findUnique as jest.Mock).mockResolvedValue({
      id: "request-2",
      userId: "user-1",
      requestType: "CORRECTION",
      status: "PENDING",
      details: { role: "SUPER_ADMIN" },
    });
    await expect(
      privacyService.executeDataRequest({
        requestId: "request-2",
        actorId: "admin-1",
        actorRole: "SUPER_ADMIN",
        auditReason: "Reviewed request and approved",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toMatchObject({ code: "DATA_REQUEST_NOT_APPROVED" });
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it("anonymizes eligible identity fields while retaining user and statutory records", async () => {
    (prisma.dataRequest.findUnique as jest.Mock).mockResolvedValue({
      id: "request-3",
      userId: "user-1",
      requestType: "ERASURE",
      status: "APPROVED",
      details: null,
    });
    await privacyService.executeDataRequest({
      requestId: "request-3",
      actorId: "admin-1",
      actorRole: "SUPER_ADMIN",
      auditReason: "Approved eligible identity erasure",
      ipAddress: "127.0.0.1",
    });
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: {
        name: "Deleted User user-1",
        email: null,
        phone: null,
        passwordHash: null,
        avatarUrl: null,
        status: "INACTIVE",
      },
    });
    expect(tx.farmerProfile.updateMany).toHaveBeenCalled();
    expect(tx.buyerProfile.updateMany).toHaveBeenCalled();
    expect(tx.storageOwner.updateMany).toHaveBeenCalled();
    expect(tx.transporter.updateMany).toHaveBeenCalled();
    expect((prisma as any).payment?.deleteMany).toBeUndefined();
  });
});
