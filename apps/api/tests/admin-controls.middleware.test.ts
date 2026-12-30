import {
  ADMIN_ROUTE_ROLES,
  adminPermissionMiddleware,
  requiredAdminPermission,
  superAdminOnlyAdminRouteMiddleware,
} from "../src/middleware/admin-permission.middleware";
import { requireRole } from "../src/middleware/role.middleware";
import { sensitiveAdminActionMiddleware } from "../src/middleware/sensitive-admin-action.middleware";
import { prisma } from "../src/lib/prisma";
import { mfaService } from "../src/modules/auth/mfa.service";
import { immutableAuditLogService } from "../src/modules/audit-logs/immutable-audit-log.service";

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    adminPermissionAssignment: { findMany: jest.fn() },
    userRoleAssignment: { findFirst: jest.fn() },
  },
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
    (prisma.adminPermissionAssignment.findMany as jest.Mock).mockResolvedValue([]);
    (mfaService.verifyAction as jest.Mock).mockResolvedValue(undefined);
  });

  it("maps admin endpoints to granular permissions and denies generic ADMIN bypass", async () => {
    const request = makeRequest("ADMIN", "/payments/payment-1/status");
    expect(requiredAdminPermission(request)).toBe("PAYOUT_APPROVAL");
    const next = jest.fn();
    await adminPermissionMiddleware(request, {} as any, next);
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "ADMIN_PERMISSION_REQUIRED",
        details: { permission: "PAYOUT_APPROVAL" },
      }),
    );
  });

  it("allows Super Admin and role-specific permissions", async () => {
    const superNext = jest.fn();
    await adminPermissionMiddleware(
      makeRequest("SUPER_ADMIN", "/settings/fees"),
      {} as any,
      superNext,
    );
    expect(superNext).toHaveBeenCalledWith();
    const financeNext = jest.fn();
    await adminPermissionMiddleware(
      makeRequest("FINANCE_ANALYST", "/settings/fees"),
      {} as any,
      financeNext,
    );
    expect(financeNext).toHaveBeenCalledWith();
  });

  it("denies non-admin roles on admin endpoints", async () => {
    const request = makeRequest("FARMER", "/orders");
    const next = jest.fn();

    await requireRole(...ADMIN_ROUTE_ROLES)(request, {} as any, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: "FORBIDDEN", statusCode: 403 }),
    );
  });

  it("denies ADMIN on routes reserved for SUPER_ADMIN before sensitive-action checks", () => {
    const next = jest.fn();

    superAdminOnlyAdminRouteMiddleware(
      makeRequest("ADMIN", "/users/user-2/roles", "DELETE"),
      {} as any,
      next,
    );

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: "FORBIDDEN", statusCode: 403 }),
    );
  });

  it("maps admin-side endpoints outside /admin to permissions", () => {
    expect(
      requiredAdminPermission({
        baseUrl: "/api/v1/users",
        path: "/user-2",
      } as any),
    ).toBe("USER_MANAGEMENT");
    expect(
      requiredAdminPermission({
        baseUrl: "/api/admin/transport-rates",
        path: "/",
      } as any),
    ).toBe("TRANSPORT_MANAGEMENT");
    expect(
      requiredAdminPermission({
        baseUrl: "/api/v1/disputes",
        path: "/case-1/status",
      } as any),
    ).toBe("DISPUTE_MANAGEMENT");
    expect(
      requiredAdminPermission({
        baseUrl: "/api/v1/iot",
        path: "/alerts",
      } as any),
    ).toBe("IOT_MONITORING");
    expect(
      requiredAdminPermission({
        baseUrl: "/api/v1/market-prices",
        path: "/latest",
      } as any),
    ).toBe("MARKET_PRICE_SYNC");
    expect(
      requiredAdminPermission({
        baseUrl: "/api/v1/notifications",
        path: "/system",
      } as any),
    ).toBe("CONFIGURATION");
    expect(
      requiredAdminPermission({
        baseUrl: "/api/v1/admin",
        path: "/users/user-2/permissions",
      } as any),
    ).toBe("ROLE_ASSIGNMENT");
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
    request.body = {
      commissionRate: 0.04,
      email: "private@example.test",
      auditReason: "do not duplicate",
    };
    const next = jest.fn();
    await sensitiveAdminActionMiddleware(request, {} as any, next);
    expect(mfaService.verifyAction).toHaveBeenCalledWith("actor-1", "123456");
    expect(immutableAuditLogService.record).toHaveBeenCalledWith(
      expect.objectContaining({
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
      }),
    );
    expect(next).toHaveBeenCalledWith();
  });
});
