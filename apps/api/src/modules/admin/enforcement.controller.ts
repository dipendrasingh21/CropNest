import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "@scs/shared-types";
import { AppError } from "../../common/errors/app-error";
import { sendSuccess } from "../../common/response";
import { enforcementService } from "./enforcement.service";

type AdminRequest = Request<{ userId: string }> & {
  user?: { userId: string; role: UserRole };
};

function actor(request: AdminRequest) {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user;
}

function metadata(request: Request) {
  return {
    ipAddress: request.ip ?? request.socket.remoteAddress ?? "",
    userAgent: request.get("user-agent") ?? undefined,
  };
}

export async function applyUserEnforcementController(
  request: AdminRequest,
  response: Response,
  next: NextFunction,
) {
  try {
    const result = await enforcementService.apply(
      actor(request),
      request.params.userId,
      request.body,
      metadata(request),
    );
    sendSuccess(response, result, "Enforcement applied", 201);
  } catch (error) {
    next(error);
  }
}

export async function reactivateUserController(
  request: AdminRequest,
  response: Response,
  next: NextFunction,
) {
  try {
    const result = await enforcementService.reactivate(
      actor(request),
      request.params.userId,
      request.body,
      metadata(request),
    );
    sendSuccess(response, result, "User reactivated in monitored status");
  } catch (error) {
    next(error);
  }
}
