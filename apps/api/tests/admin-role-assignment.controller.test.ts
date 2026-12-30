jest.mock("../src/lib/prisma", () => ({
  prisma: { $transaction: jest.fn() },
}));
jest.mock("../src/modules/audit-logs/immutable-audit-log.service", () => ({
  immutableAuditLogService: { record: jest.fn() },
}));
jest.mock("../src/modules/auth/refresh-session.repository", () => ({
  refreshSessionRepository: { revokeAllUserSessions: jest.fn() },
}));

import { prisma } from "../src/lib/prisma";
import { revokeUserRoleController } from "../src/modules/admin/role-assignment.controller";

describe("Super Admin role removal", () => {
  beforeEach(() => jest.clearAllMocks());

  it("does not allow revoking the last active SUPER_ADMIN assignment", async () => {
    const assignmentModel = {
      findUnique: jest.fn().mockResolvedValue({
        id: "last-super-assignment",
        role: "SUPER_ADMIN",
        isActive: true,
        isPrimary: false,
      }),
      findMany: jest
        .fn()
        .mockResolvedValueOnce([{ id: "remaining-admin-role", role: "ADMIN" }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ userId: "last-super" }]),
      update: jest.fn(),
    };
    const tx = {
      userRoleAssignment: assignmentModel,
      user: { update: jest.fn() },
    };
    (prisma.$transaction as jest.Mock).mockImplementation((callback) => callback(tx));
    const request = {
      params: { userId: "last-super" },
      body: { role: "SUPER_ADMIN", scopeKey: "GLOBAL", auditReason: "Remove access" },
      user: { userId: "last-super", role: "SUPER_ADMIN" },
      ip: "127.0.0.1",
      socket: {},
      get: jest.fn(),
    } as any;
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as any;
    const next = jest.fn();

    await revokeUserRoleController(request, response, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: "LAST_SUPER_ADMIN", statusCode: 409 }),
    );
    expect(assignmentModel.update).not.toHaveBeenCalled();
  });
});
