import type { NextFunction, Request, Response } from "express";
import type { AuditLogListParams } from "@scs/shared-types";
import { sendSuccess } from "../../common/response";
import { auditLogService } from "./audit-log.service";

type ActorReq = Request & { user?: { userId: string; role: string } };

export async function listAuditLogsController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    const actor = { userId: req.user!.userId, role: req.user!.role };
    sendSuccess(
      res,
      await auditLogService.list(actor, req.query as unknown as AuditLogListParams),
    );
  } catch (error) {
    next(error);
  }
}
