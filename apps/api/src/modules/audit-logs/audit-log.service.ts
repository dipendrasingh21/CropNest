import type { AuditLogListParams } from "@scs/shared-types";
import { AppError } from "../../common/errors/app-error";
import { auditLogRepository } from "./audit-log.repository";

function ensureAdminOrThrow(actor: { userId: string; role: string }) {
  if (actor.role !== "ADMIN" && actor.role !== "SUPER_ADMIN") {
    throw new AppError("Administrator access required", {
      code: "FORBIDDEN",
      statusCode: 403,
    });
  }
}

export class AuditLogService {
  async list(
    actor: { userId: string; role: string },
    params: AuditLogListParams & { pageSize?: number } = {},
  ) {
    ensureAdminOrThrow(actor);
    return auditLogRepository.list(params);
  }
}

export const auditLogService = new AuditLogService();
