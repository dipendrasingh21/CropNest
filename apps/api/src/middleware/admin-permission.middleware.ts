import type { NextFunction, Request, Response } from "express";
import type { AdminPermission } from "@prisma/client";
import { AppError } from "../common/errors";
import { getEffectiveAdminPermissions } from "../modules/auth/permissions.service";

export function requiredAdminPermission(request: Request): AdminPermission {
  const path = `${request.baseUrl}${request.path}`
    .replace(/^\/api\/v1\/admin/i, "")
    .toLowerCase();
  if (path.startsWith("/privacy/data-requests")) return "DATA_REQUEST_MANAGEMENT";
  if (path.startsWith("/privacy")) return "FULL_CONTROL";
  if (path.startsWith("/fpo/payout")) return "PAYOUT_APPROVAL";
  if (path.startsWith("/fpo/organizations")) return "VERIFICATION_REVIEW";
  if (path.startsWith("/users/") && (path.includes("/roles") || path.endsWith("/role"))) {
    return "ROLE_ASSIGNMENT";
  }
  if (path.startsWith("/users")) return "USER_MANAGEMENT";
  if (path.startsWith("/orders/") && path.includes("/report/")) return "DISPUTE_MANAGEMENT";
  if (path.startsWith("/orders")) return "ORDER_HANDOFF";
  if (path.startsWith("/disputes")) return "DISPUTE_MANAGEMENT";
  if (path.startsWith("/payments")) return "PAYOUT_APPROVAL";
  if (path.startsWith("/transports") || path.startsWith("/transport-rates")) {
    return "TRANSPORT_MANAGEMENT";
  }
  if (path.startsWith("/facilities")) return "TRANSPORT_MANAGEMENT";
  if (path.startsWith("/market-prices")) return "MARKET_PRICE_SYNC";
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
