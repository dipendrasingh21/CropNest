import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "@scs/shared-types";
import { AppError } from "../common/errors";
import { prisma } from "../lib/prisma";

export function requireRole(...allowedRoles: UserRole[]) {
  return async (request: Request, _response: Response, next: NextFunction): Promise<void> => {
    const authenticatedUser = request.user;

    if (!authenticatedUser) {
      next(
        new AppError("Unauthorized", {
          code: "UNAUTHORIZED",
          statusCode: 401,
        }),
      );
      return;
    }

    const isSuperAdminForAdminRoute =
      authenticatedUser.role === "SUPER_ADMIN" && allowedRoles.includes("ADMIN");
    if (!allowedRoles.includes(authenticatedUser.role as UserRole) && !isSuperAdminForAdminRoute) {
      next(
        new AppError("Forbidden", {
          code: "FORBIDDEN",
          statusCode: 403,
        }),
      );
      return;
    }

    if (authenticatedUser.assignmentValidated) {
      next();
      return;
    }

    try {
      const assignment = await prisma.userRoleAssignment.findFirst({
        where: {
          userId: authenticatedUser.userId,
          role: authenticatedUser.role,
          scopeKey: authenticatedUser.scopeKey ?? "GLOBAL",
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        select: { id: true },
      });
      if (!assignment) {
        next(
          new AppError("Active role assignment required", {
            code: "ROLE_ASSIGNMENT_INACTIVE",
            statusCode: 403,
          }),
        );
        return;
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
