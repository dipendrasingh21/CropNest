import { UserRole } from "@prisma/client";
import { ensureAdminRoleAssignment } from "../prisma/admin-role-assignment";

describe("admin setup role assignments", () => {
  it("upserts an active primary global admin role", async () => {
    const tx = {
      userRoleAssignment: {
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        upsert: jest.fn().mockResolvedValue({}),
      },
    };

    await ensureAdminRoleAssignment(
      tx as unknown as Parameters<typeof ensureAdminRoleAssignment>[0],
      "admin-user",
      UserRole.SUPER_ADMIN,
    );

    expect(tx.userRoleAssignment.updateMany).toHaveBeenCalledWith({
      where: { userId: "admin-user", isPrimary: true },
      data: { isPrimary: false },
    });
    expect(tx.userRoleAssignment.upsert).toHaveBeenCalledWith({
      where: {
        userId_role_scopeKey: {
          userId: "admin-user",
          role: UserRole.SUPER_ADMIN,
          scopeKey: "GLOBAL",
        },
      },
      create: {
        userId: "admin-user",
        role: UserRole.SUPER_ADMIN,
        scopeKey: "GLOBAL",
        isActive: true,
        isPrimary: true,
      },
      update: { isActive: true, isPrimary: true, expiresAt: null },
    });
  });
});
