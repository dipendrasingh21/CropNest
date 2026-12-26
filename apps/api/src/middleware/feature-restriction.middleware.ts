import type { NextFunction, Request, Response } from "express";
import { AppError } from "../common/errors/app-error";
import { prisma } from "../lib/prisma";

type AuthenticatedRequest = Request & { user?: { userId: string } };

export async function featureRestrictionMiddleware(
  request: AuthenticatedRequest,
  _response: Response,
  next: NextFunction,
) {
  try {
    if (!request.user) {
      throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
    }
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { status: true },
    });
    if (!user) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    if (user.status === "FEATURE_RESTRICTED") {
      throw new AppError("This action is unavailable while feature restrictions are active", {
        code: "FEATURE_RESTRICTED",
        statusCode: 403,
      });
    }
    next();
  } catch (error) {
    next(error);
  }
}
