import type { AdminPermission } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { adminPermissionsService } from "./admin-permissions.service";

type PermissionRequest = Request<
  { userId: string },
  unknown,
  { permissions: AdminPermission[]; auditReason: string }
> & {
  user?: { userId: string; role: UserRole };
};

export async function replaceAdminPermissionsController(
  request: PermissionRequest,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!request.user) {
      throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
    }
    const result = await adminPermissionsService.replacePermissions(
      request.user,
      request.params.userId,
      request.body.permissions,
      request.body.auditReason,
      {
        ipAddress: request.ip ?? request.socket.remoteAddress ?? "",
        userAgent: request.get("user-agent") ?? undefined,
      },
    );
    sendSuccess(response, result, "Admin permissions updated");
  } catch (error) {
    next(error);
  }
}
