import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { prisma } from "../../lib/prisma";
import { mfaService } from "../auth/mfa.service";

function actorId(request: Request): string {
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
  if (!request.user || !adminRoles.includes(request.user.role)) {
    throw new AppError("Administrator access required", { code: "FORBIDDEN", statusCode: 403 });
  }
  return request.user.userId;
}

export async function beginAdminMfaSetupController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const userId = actorId(request);
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    sendSuccess(response, await mfaService.beginSetup(userId, user?.email), "MFA setup started");
  } catch (error) {
    next(error);
  }
}

export async function confirmAdminMfaSetupController(
  request: Request<Record<string, never>, unknown, { code: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await mfaService.confirmSetup(actorId(request), request.body.code),
      "MFA enabled",
    );
  } catch (error) {
    next(error);
  }
}
