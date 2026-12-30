jest.mock("../src/lib/prisma", () => ({
  prisma: { $transaction: jest.fn() },
}));
jest.mock("../src/modules/audit-logs/immutable-audit-log.service", () => ({
  immutableAuditLogService: { record: jest.fn() },
}));

import { prisma } from "../src/lib/prisma";
import { immutableAuditLogService } from "../src/modules/audit-logs/immutable-audit-log.service";
import { adminPermissionsService } from "../src/modules/admin/admin-permissions.service";

const mockedPrisma = prisma as jest.Mocked<typeof prisma>;

describe("admin permission assignment management", () => {
  beforeEach(() => jest.clearAllMocks());

  it("restricts permission changes to SUPER_ADMIN", async () => {
    await expect(
      adminPermissionsService.replacePermissions(
        { userId: "admin-1", role: "ADMIN" },
        "admin-2",
        ["USER_MANAGEMENT"],
        "Grant user administration",
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN", statusCode: 403 });
    expect(mockedPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("prevents self-permission changes", async () => {
    await expect(
      adminPermissionsService.replacePermissions(
        { userId: "super-1", role: "SUPER_ADMIN" },
        "super-1",
        ["FULL_CONTROL"],
        "Update my own access",
      ),
    ).rejects.toMatchObject({ code: "SELF_PERMISSION_CHANGE_FORBIDDEN", statusCode: 403 });
    expect(mockedPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("replaces an ADMIN's permissions and records the change", async () => {
    const assignments = {
      user: { findUnique: jest.fn().mockResolvedValue({ id: "admin-2", role: "ADMIN" }) },
      adminPermissionAssignment: {
        findMany: jest.fn().mockResolvedValue([{ permission: "USER_MANAGEMENT" }]),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
    };
    (mockedPrisma.$transaction as jest.Mock).mockImplementation((callback) =>
      callback(assignments),
    );

    await expect(
      adminPermissionsService.replacePermissions(
        { userId: "super-1", role: "SUPER_ADMIN" },
        "admin-2",
        ["PAYOUT_APPROVAL", "USER_MANAGEMENT"],
        "Assign the payment and user permissions",
      ),
    ).resolves.toEqual({
      userId: "admin-2",
      permissions: ["PAYOUT_APPROVAL", "USER_MANAGEMENT"],
    });

    expect(assignments.adminPermissionAssignment.deleteMany).toHaveBeenCalledWith({
      where: { userId: "admin-2" },
    });
    expect(assignments.adminPermissionAssignment.createMany).toHaveBeenCalledWith({
      data: [
        { userId: "admin-2", permission: "PAYOUT_APPROVAL", grantedBy: "super-1" },
        { userId: "admin-2", permission: "USER_MANAGEMENT", grantedBy: "super-1" },
      ],
    });
    expect(immutableAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "ADMIN_PERMISSIONS_REPLACED",
        actorId: "super-1",
        entityId: "admin-2",
        reason: "Assign the payment and user permissions",
      }),
    );
  });
});
