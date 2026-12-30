import type { NextFunction, Request, Response } from "express";
import { AppError } from "../common/errors";
import { verifyAccessToken } from "../common/utils/jwt";
import { prisma } from "../lib/prisma";

export async function authMiddleware(
  request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  let payload: ReturnType<typeof verifyAccessToken>;
  try {
    const authorizationHeader = request.get("authorization");

    if (typeof authorizationHeader !== "string" || authorizationHeader.trim().length === 0) {
      throw new AppError("Unauthorized", {
        code: "UNAUTHORIZED",
        statusCode: 401,
      });
    }

    const [scheme, token] = authorizationHeader.trim().split(/\s+/);

    if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
      throw new AppError("Unauthorized", {
        code: "UNAUTHORIZED",
        statusCode: 401,
      });
    }

    payload = verifyAccessToken(token);

    if (!payload.sub || payload.sub.trim().length === 0) {
      throw new AppError("Unauthorized", {
        code: "UNAUTHORIZED",
        statusCode: 401,
      });
    }

  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }

    next(
      new AppError("Unauthorized", {
        code: "UNAUTHORIZED",
        statusCode: 401,
      }),
    );
    return;
  }

  try {
    const scopeKey = payload.scopeKey ?? "GLOBAL";
    const assignment = await prisma.userRoleAssignment.findFirst({
      where: {
        userId: payload.sub,
        role: payload.role,
        scopeKey,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        user: { status: { in: ["ACTIVE", "MONITORED", "FEATURE_RESTRICTED"] } },
      },
      select: { id: true, role: true },
    });
    if (!assignment) {
      next(
        new AppError("Account or active role assignment is unavailable", {
          code: "ROLE_ASSIGNMENT_INACTIVE",
          statusCode: 403,
        }),
      );
      return;
    }

    request.user = {
      userId: payload.sub,
      role: assignment.role,
      ...(payload.scopeKey ? { scopeKey: payload.scopeKey } : {}),
      assignmentValidated: true,
    };
    next();
  } catch (error) {
    next(error);
  }
}
