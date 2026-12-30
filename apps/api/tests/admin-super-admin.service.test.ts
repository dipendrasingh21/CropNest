jest.mock("../src/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
    refreshSession: { updateMany: jest.fn() },
  },
}));
jest.mock("../src/common/utils/password", () => ({
  hashPassword: jest.fn(),
  verifyPassword: jest.fn(),
}));
jest.mock("../src/modules/audit-logs/audit-log.repository", () => ({
  auditLogRepository: { create: jest.fn() },
}));
jest.mock("../src/modules/notifications/notification.service", () => ({
  notificationService: { createSystemNotification: jest.fn() },
}));
jest.mock("../src/modules/notifications/push-notification.service", () => ({
  sendUserPushNotification: jest.fn(),
}));

import { prisma } from "../src/lib/prisma";
import { hashPassword, verifyPassword } from "../src/common/utils/password";
import { auditLogRepository } from "../src/modules/audit-logs/audit-log.repository";
import { adminUsersService } from "../src/modules/admin/admin-users.service";

const mockedPrisma = prisma as jest.Mocked<typeof prisma>;
const mockedHashPassword = hashPassword as jest.MockedFunction<typeof hashPassword>;
const mockedVerifyPassword = verifyPassword as jest.MockedFunction<typeof verifyPassword>;
const mockedAuditLog = auditLogRepository as jest.Mocked<typeof auditLogRepository>;

describe("Super Admin admin creation", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns 403 when an ADMIN tries to block a SUPER_ADMIN", async () => {
    (mockedPrisma.user.findUnique as jest.Mock)
      .mockResolvedValueOnce({ role: "ADMIN" })
      .mockResolvedValueOnce({ id: "super-2", role: "SUPER_ADMIN", status: "ACTIVE" });

    await expect(
      adminUsersService.blockUser("super-2", "Policy violation with details", "admin-1"),
    ).rejects.toMatchObject({ code: "FORBIDDEN_TARGET", statusCode: 403 });
    expect(mockedPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("prevents any actor from blocking their own account", async () => {
    await expect(
      adminUsersService.blockUser("admin-1", "Policy violation with details", "admin-1"),
    ).rejects.toMatchObject({ code: "SELF_BLOCK_FORBIDDEN", statusCode: 403 });
    expect(mockedPrisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("lets SUPER_ADMIN block ADMIN and audits the actor and reason", async () => {
    const blockedUser = {
      id: "admin-2",
      name: "Target Admin",
      email: "target@example.com",
      phone: null,
      role: "ADMIN",
      status: "SUSPENDED",
      suspensionEndDate: new Date("2026-10-20T00:00:00.000Z"),
      suspensionReason: "Serious policy violation details",
      appealText: null,
      verificationStatus: "VERIFIED",
      avatarUrl: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null,
    };
    (mockedPrisma.user.findUnique as jest.Mock)
      .mockResolvedValueOnce({ role: "SUPER_ADMIN" })
      .mockResolvedValueOnce({ ...blockedUser, status: "ACTIVE", role: "ADMIN" });
    (mockedPrisma.$transaction as jest.Mock).mockImplementation(async (callback) =>
      callback({
        user: { update: jest.fn().mockResolvedValue(blockedUser) },
        refreshSession: { updateMany: jest.fn().mockResolvedValue({ count: 2 }) },
      }),
    );
    (mockedAuditLog.create as jest.Mock).mockResolvedValue({ id: "audit-block" });

    await adminUsersService.blockUser("admin-2", "Serious policy violation details", "super-1", {
      ip: "127.0.0.1",
    });

    expect(mockedAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "super-1",
        action: "USER_BANNED",
        entityId: "admin-2",
        reason: "Serious policy violation details",
      }),
    );
  });

  it("requires a SUPER_ADMIN and verifies their password", async () => {
    (mockedPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      role: "SUPER_ADMIN",
      passwordHash: "stored-hash",
    });
    mockedVerifyPassword.mockResolvedValue(true);

    await expect(
      adminUsersService.verifySuperAdminPassword("super-1", "correct-password"),
    ).resolves.toBeUndefined();
    expect(mockedVerifyPassword).toHaveBeenCalledWith("correct-password", "stored-hash");
  });

  it("rejects an invalid Super Admin password", async () => {
    (mockedPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      role: "SUPER_ADMIN",
      passwordHash: "stored-hash",
    });
    mockedVerifyPassword.mockResolvedValue(false);

    await expect(
      adminUsersService.verifySuperAdminPassword("super-1", "wrong-password"),
    ).rejects.toMatchObject({ code: "INVALID_CREDENTIALS", statusCode: 401 });
  });

  it("creates only an active, verified ADMIN after re-verifying the Super Admin password", async () => {
    (mockedPrisma.user.findUnique as jest.Mock)
      .mockResolvedValueOnce({ role: "SUPER_ADMIN", passwordHash: "stored-hash" })
      .mockResolvedValueOnce(null);
    mockedVerifyPassword.mockResolvedValue(true);
    mockedHashPassword.mockResolvedValue("new-password-hash");
    (mockedPrisma.user.create as jest.Mock).mockResolvedValue({
      id: "admin-new",
      name: "New Admin",
      email: "new.admin@example.com",
      role: "ADMIN",
      status: "ACTIVE",
      verificationStatus: "VERIFIED",
      phone: null,
      avatarUrl: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null,
    });
    (mockedAuditLog.create as jest.Mock).mockResolvedValue({ id: "audit-1" });

    const result = await adminUsersService.createAdmin(
      { userId: "super-1", role: "SUPER_ADMIN" },
      {
        name: " New Admin ",
        email: " NEW.ADMIN@example.com ",
        password: "new-password",
        role: "ADMIN",
        superAdminPassword: "correct-password",
      },
    );

    expect(result.role).toBe("ADMIN");
    expect(mockedPrisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: "New Admin",
          email: "new.admin@example.com",
          passwordHash: "new-password-hash",
          role: "ADMIN",
          status: "ACTIVE",
          verificationStatus: "VERIFIED",
        }),
      }),
    );
  });

  it("rejects regular admins from creating admin accounts", async () => {
    await expect(
      adminUsersService.createAdmin(
        { userId: "admin-1", role: "ADMIN" },
        {
          name: "New Admin",
          email: "new@example.com",
          password: "password123",
          role: "ADMIN",
          superAdminPassword: "password123",
        },
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN", statusCode: 403 });
    expect(mockedPrisma.user.create).not.toHaveBeenCalled();
  });

  it("rejects a regular ADMIN from blocking another ADMIN", async () => {
    (mockedPrisma.user.findUnique as jest.Mock)
      .mockResolvedValueOnce({ role: "ADMIN" })
      .mockResolvedValueOnce({ id: "admin-2", role: "ADMIN", status: "ACTIVE" });

    await expect(
      adminUsersService.blockUser("admin-2", "Policy violation with details", "admin-1"),
    ).rejects.toMatchObject({ code: "FORBIDDEN_TARGET", statusCode: 403 });
    expect(mockedPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("rejects edits to SUPER_ADMIN accounts even when requested by SUPER_ADMIN", async () => {
    (mockedPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "super-2",
      role: "SUPER_ADMIN",
      name: "Another Super Admin",
      email: "another-super@example.com",
      phone: null,
    });

    await expect(
      adminUsersService.updateManagedUser({ userId: "super-1", role: "SUPER_ADMIN" }, "super-2", {
        name: "Changed Name",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN_TARGET", statusCode: 403 });
    expect(mockedPrisma.user.update).not.toHaveBeenCalled();
  });
});
