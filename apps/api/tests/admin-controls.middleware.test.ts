import { adminPermissionMiddleware, requiredAdminPermission } from "../src/middleware/admin-permission.middleware";
import { sensitiveAdminActionMiddleware } from "../src/middleware/sensitive-admin-action.middleware";
import { prisma } from "../src/lib/prisma";
import { mfaService } from "../src/modules/auth/mfa.service";
import { immutableAuditLogService } from "../src/modules/audit-logs/immutable-audit-log.service";

jest.mock("../src/lib/prisma", () => ({
  prisma: { adminPermissionAssignment: { findFirst: jest.fn() } },
}));
jest.mock("../src/modules/auth/mfa.service", () => ({ mfaService: { verifyAction: jest.fn() } }));
jest.mock("../src/modules/audit-logs/immutable-audit-log.service", () => ({
  immutableAuditLogService: { record: jest.fn() },
}));

function makeRequest(
  role: string,
  path: string,
  method = "PATCH",
  headers: Record<string, string> = {},
): any {
  return {
    baseUrl: "/api/v1/admin",
    path,
    method,
    params: { userId: "target-1" },
    user: { userId: "actor-1", role },
    body: {},
    ip: "127.0.0.1",
    socket: {},
    get: (name: string) => headers[name.toLowerCase()],
  };
}

describe("admin permission and sensitive-action middleware", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.adminPermissionAssignment.findFirst as jest.Mock).mockResolvedValue(null);
    (mfaService.verifyAction as jest.Mock).mockResolvedValue(undefined);
  });

  it("maps admin endpoints to granular permissions and denies generic ADMIN bypass", async () => {
    const request = makeRequest("ADMIN", "/payments/payment-1/status");
    expect(requiredAdminPermission(request)).toBe("PAYOUT_APPROVAL");
    const next = jest.fn();
    await adminPermissionMiddleware(request, {} as any, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      code: "ADMIN_PERMISSION_REQUIRED",
      details: { permission: "PAYOUT_APPROVAL" },
    }));
  });

  it("allows Super Admin and role-specific permissions", async () => {
    const superNext = jest.fn();
    await adminPermissionMiddleware(
      makeRequest("SUPER_ADMIN", "/settings/fees"),
      {} as any,
      superNext,
    );
    expect(superNext).toHaveBeenCalledWith();
    (prisma.adminPermissionAssignment.findFirst as jest.Mock).mockResolvedValue({ id: "grant-1" });
    const financeNext = jest.fn();
    await adminPermissionMiddleware(
      makeRequest("FINANCE_ANALYST", "/settings/fees"),
      {} as any,
      financeNext,
    );
    expect(financeNext).toHaveBeenCalledWith();
  });

  it("requires MFA and a meaningful reason and writes the reason into the immutable audit log", async () => {
    const missing = makeRequest("FINANCE_ANALYST", "/settings/fees", "PUT");
    const denied = jest.fn();
    await sensitiveAdminActionMiddleware(missing, {} as any, denied);
    expect(denied).toHaveBeenCalledWith(expect.objectContaining({ code: "AUDIT_REASON_REQUIRED" }));

    const request = makeRequest("FINANCE_ANALYST", "/settings/fees", "PUT", {
      "x-audit-reason": "Approved annual fee schedule update",
      "x-mfa-code": "123456",
    });
    request.body = { commissionRate: 0.04, email: "private@example.test", auditReason: "do not duplicate" };
    const next = jest.fn();
    await sensitiveAdminActionMiddleware(request, {} as any, next);
    expect(mfaService.verifyAction).toHaveBeenCalledWith("actor-1", "123456");
    expect(immutableAuditLogService.record).toHaveBeenCalledWith(expect.objectContaining({
      reason: "Approved annual fee schedule update",
      action: "SENSITIVE_ADMIN_ACTION_REQUESTED",
      oldValues: null,
      newValues: {
        method: "PUT",
        path: "/settings/fees",
        requestedValues: {
          commissionRate: 0.04,
          email: "[REDACTED]",
        },
      },
    }));
    expect(next).toHaveBeenCalledWith();
  });
});
