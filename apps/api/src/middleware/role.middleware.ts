import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "@scs/shared-types";
import { AppError } from "../common/errors";

export function requireRole(...allowedRoles: UserRole[]) {
  return (request: Request, _response: Response, next: NextFunction): void => {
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

    next();
  };
}
