import type { NextFunction, Request, Response } from "express";
import { AppError } from "../common/errors";
import { verifyAccessToken } from "../common/utils/jwt";

export function authMiddleware(request: Request, _response: Response, next: NextFunction): void {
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

    const payload = verifyAccessToken(token);

    if (!payload.sub || payload.sub.trim().length === 0) {
      throw new AppError("Unauthorized", {
        code: "UNAUTHORIZED",
        statusCode: 401,
      });
    }

    request.user = {
      userId: payload.sub,
      role: payload.role,
    };

    next();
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
  }
}
