import type { NextFunction, Request, Response } from "express";
import { AppError } from "../common/errors";
import { immutableAuditLogService } from "../modules/audit-logs/immutable-audit-log.service";
import { mfaService } from "../modules/auth/mfa.service";

const auditedRequests = new WeakSet<Request>();

function auditSafeValue(value: unknown, key?: string): unknown {
  if (
    key &&
    /(password|secret|token|otp|mfa|credential|bank|pan|gst|phone|email|address|document|identity)/i.test(
      key,
    )
  ) {
    return "[REDACTED]";
  }
  if (Array.isArray(value)) return value.map((item) => auditSafeValue(item));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([childKey]) => childKey.toLowerCase() !== "auditreason")
        .map(([childKey, childValue]) => [childKey, auditSafeValue(childValue, childKey)]),
    );
  }
  if (typeof value === "string" && value.length > 2048)
    return `${value.slice(0, 2048)}...[truncated]`;
  return value;
}

function isSensitiveAdminMutation(request: Request): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase())) return false;
  const path = `${request.baseUrl}${request.path}`.replace(/^\/api\/v1\/admin/i, "").toLowerCase();
  return [
    /^\/facilities(?:\/|$)/,
    /^\/orders\/.+\/(?:status|report\/resolve)$/,
    /^\/payments\/.+\/status$/,
    /^\/transports\/.+\/status$/,
    /^\/transport-rates(?:\/|$)/,
    /^\/settings\/(?:market-price|storage-hub|update|commissions|fees|fpo-discount-tiers|reset\/confirm)/,
    /^\/settings\/(?:revoke-sessions|change-password)$/,
    /^\/system\/(?:cache\/clear)/,
    /^\/users\/[^/]+$/,
    /^\/users\/(?:create-admin|.+\/(?:roles?|permissions|ban|block|restore|enforcement|reactivate|verification|appeal))/,
    /^\/privacy\/(?:terms-versions|data-requests)/,
    /^\/fpo\/(?:organizations|payouts)/,
  ].some((pattern) => pattern.test(path));
}

export async function sensitiveAdminActionMiddleware(
  request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  if (!isSensitiveAdminMutation(request) || auditedRequests.has(request)) {
    next();
    return;
  }
  const actor = request.user;
  const adminRoles = [
    "ADMIN",
    "SUPER_ADMIN",
    "OPERATIONS_MANAGER",
    "LOGISTICS_LEAD",
    "FINANCE_ANALYST",
    "VERIFICATION_OFFICER",
    "COLD_CHAIN_MONITOR",
    "SUPPORT_ADMIN",
  ];
  if (!actor || !adminRoles.includes(actor.role)) {
    next(new AppError("Administrator access required", { code: "FORBIDDEN", statusCode: 403 }));
    return;
  }

  const bodyAuditReason =
    request.body &&
    typeof request.body === "object" &&
    "auditReason" in request.body &&
    typeof request.body.auditReason === "string"
      ? request.body.auditReason
      : undefined;
  const auditReason = (request.get("x-audit-reason") ?? bodyAuditReason)?.trim();
  const mfaCode = request.get("x-mfa-code")?.trim();
  if (!auditReason || auditReason.length < 10 || auditReason.length > 1000) {
    next(
      new AppError("A meaningful x-audit-reason header is required", {
        code: "AUDIT_REASON_REQUIRED",
        statusCode: 422,
      }),
    );
    return;
  }
  if (!mfaCode) {
    next(
      new AppError("An x-mfa-code header is required", { code: "MFA_REQUIRED", statusCode: 403 }),
    );
    return;
  }

  try {
    await mfaService.verifyAction(actor.userId, mfaCode);
    await immutableAuditLogService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: "SENSITIVE_ADMIN_ACTION_REQUESTED",
      entity: "AdminAction",
      entityId: request.params.userId,
      oldValues: null,
      newValues: {
        method: request.method,
        path: request.path,
        requestedValues: auditSafeValue(request.body),
      },
      reason: auditReason,
      ipAddress: request.ip ?? request.socket.remoteAddress ?? "",
      userAgent: request.get("user-agent") ?? undefined,
    });
    auditedRequests.add(request);
    next();
  } catch (error) {
    next(error);
  }
}
