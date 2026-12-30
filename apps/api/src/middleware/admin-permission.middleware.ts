import type { NextFunction, Request, Response } from "express";
import type { AdminPermission } from "@prisma/client";
import type { UserRole } from "@scs/shared-types";
import { AppError } from "../common/errors";
import { getEffectiveAdminPermissions } from "../modules/auth/permissions.service";

export const ADMIN_ROUTE_ROLES: UserRole[] = [
  "ADMIN",
  "OPERATIONS_MANAGER",
  "LOGISTICS_LEAD",
  "FINANCE_ANALYST",
  "VERIFICATION_OFFICER",
  "COLD_CHAIN_MONITOR",
  "SUPPORT_ADMIN",
];

function isAdminRole(role: UserRole): boolean {
  return role === "SUPER_ADMIN" || ADMIN_ROUTE_ROLES.includes(role);
}

function routePath(request: Request): string {
  return `${request.baseUrl}${request.path}`
    .replace(/^\/api\/v1\/admin(?=\/|$)/i, "")
    .replace(/^\/api\/admin(?=\/|$)/i, "")
    .replace(/^\/api\/v1(?=\/|$)/i, "")
    .toLowerCase();
}

export function requiredAdminPermission(request: Request): AdminPermission {
  const path = routePath(request);
  if (path.startsWith("/privacy/data-requests")) return "DATA_REQUEST_MANAGEMENT";
  if (path.startsWith("/privacy")) return "FULL_CONTROL";
  if (path.startsWith("/fpo/payout")) return "PAYOUT_APPROVAL";
  if (path.startsWith("/fpo/organizations")) return "VERIFICATION_REVIEW";
  if (
    path.startsWith("/users/") &&
    (path.includes("/roles") || path.endsWith("/role") || path.endsWith("/permissions"))
  ) {
    return "ROLE_ASSIGNMENT";
  }
  if (path.startsWith("/users")) return "USER_MANAGEMENT";
  if (path.startsWith("/analytics")) return "FULL_CONTROL";
  if (path.startsWith("/reviews")) return "FULL_CONTROL";
  if (path.startsWith("/orders/") && path.includes("/report/")) return "DISPUTE_MANAGEMENT";
  if (path.startsWith("/orders")) return "ORDER_HANDOFF";
  if (path.startsWith("/disputes")) return "DISPUTE_MANAGEMENT";
  if (path.startsWith("/payments")) return "PAYOUT_APPROVAL";
  if (path.startsWith("/transports") || path.startsWith("/transport-rates")) {
    return "TRANSPORT_MANAGEMENT";
  }
  if (path.startsWith("/facilities")) return "TRANSPORT_MANAGEMENT";
  if (path.startsWith("/market-prices")) return "MARKET_PRICE_SYNC";
  if (path.startsWith("/notifications/system")) return "CONFIGURATION";
  if (path.startsWith("/iot/mqtt")) return "IOT_MONITORING";
  if (
    path.startsWith("/settings/commissions") ||
    path.startsWith("/settings/fees") ||
    path.startsWith("/settings/fpo-discount-tiers")
  ) {
    return "COMMISSION_CONFIG";
  }
  if (path.startsWith("/settings/market-price")) return "MARKET_PRICE_SYNC";
  if (path.startsWith("/audit-logs")) return "AUDIT_LOG_VIEW";
  if (path.startsWith("/iot")) return "IOT_MONITORING";
  if (
    path.startsWith("/auth") ||
    path.startsWith("/mfa") ||
    path.startsWith("/system") ||
    path.startsWith("/settings/profile") ||
    path.startsWith("/settings/change-password") ||
    path.startsWith("/settings/revoke-sessions")
  ) {
    return "FULL_CONTROL";
  }
  if (path.startsWith("/settings")) return "CONFIGURATION";
  return "FULL_CONTROL";
}

function isSuperAdminOnlyRoute(request: Request): boolean {
  const method = request.method.toUpperCase();
  const path = routePath(request);

  if (
    (method === "POST" && ["/auth/verify-password", "/users/create-admin"].includes(path)) ||
    (method === "PUT" &&
      [
        "/settings/commissions",
        "/settings/fees",
        "/settings/fpo-discount-tiers",
      ].includes(path))
  ) {
    return true;
  }

  if (method === "PUT" && /^\/users\/[^/]+\/permissions$/.test(path)) return true;

  if (method === "PATCH" && /^\/users\/[^/]+$/.test(path)) return true;
  if ((method === "POST" || method === "DELETE") && /^\/users\/[^/]+\/roles$/.test(path)) {
    return true;
  }
  if (
    (method === "POST" &&
      /^\/users\/[^/]+\/(?:ban|enforcement|reactivate|verification\/override|block|restore|appeal\/review)$/.test(
        path,
      )) ||
    (method === "PATCH" && /^\/users\/[^/]+\/appeal$/.test(path))
  ) {
    return true;
  }

  return false;
}

export function superAdminOnlyAdminRouteMiddleware(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  if (!isSuperAdminOnlyRoute(request) || request.user?.role === "SUPER_ADMIN") {
    next();
    return;
  }
  next(new AppError("Super Admin access required", { code: "FORBIDDEN", statusCode: 403 }));
}

export async function adminPermissionMiddleware(
  request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  const actor = request.user;
  if (!actor) {
    next(new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 }));
    return;
  }
  if (actor.role === "SUPER_ADMIN") {
    next();
    return;
  }
  if (!isAdminRole(actor.role)) {
    next(new AppError("Administrator access required", { code: "FORBIDDEN", statusCode: 403 }));
    return;
  }

  const permission = requiredAdminPermission(request);
  try {
    const permissions = await getEffectiveAdminPermissions(actor.userId, actor.role);
    if (!permissions.includes(permission)) {
      next(
        new AppError("Admin permission is required for this operation", {
          code: "ADMIN_PERMISSION_REQUIRED",
          statusCode: 403,
          details: { permission },
        }),
      );
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}

export function adminPermissionForAdminActorMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const actor = request.user;
  if (!actor || isAdminRole(actor.role)) {
    void adminPermissionMiddleware(request, response, next);
    return;
  }
  next();
}
