import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "@scs/shared-types";
import { AppError } from "../../common/errors/app-error";
import { sendSuccess } from "../../common/response";
import { verificationService } from "./verification.service";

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

export async function reviewUserVerificationController(
  request: AdminRequest,
  response: Response,
  next: NextFunction,
) {
  try {
    const result = await verificationService.review(
      actor(request),
      request.params.userId,
      request.body,
      metadata(request),
    );
    sendSuccess(response, result, "Verification status updated", 201);
  } catch (error) {
    next(error);
  }
}

export async function overrideUserVerificationController(
  request: AdminRequest,
  response: Response,
  next: NextFunction,
) {
  try {
    const result = await verificationService.manualOverride(
      actor(request),
      request.params.userId,
      request.body,
      metadata(request),
    );
    sendSuccess(response, result, "Manual verification override applied", 201);
  } catch (error) {
    next(error);
  }
}
