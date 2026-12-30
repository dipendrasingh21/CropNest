import { ErrorRequestHandler, NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../common/errors";
import { sendError } from "../common/response";
import { env } from "../config/env";
import { Prisma } from "@prisma/client";

const sensitiveKeys = new Set([
  "authorization",
  "cookie",
  "password",
  "passwordconfirmation",
  "refreshtoken",
  "secret",
  "token",
]);

function sanitizeDetails(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeDetails(item));
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        sensitiveKeys.has(key.toLowerCase()) ? "[REDACTED]" : sanitizeDetails(item),
      ]),
    );
  }

  return value;
}

function isMalformedJsonError(error: unknown): error is SyntaxError & {
  status: number;
  body: unknown;
  type: string;
} {
  return (
    error instanceof SyntaxError &&
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    "type" in error &&
    error.type === "entity.parse.failed"
  );
}

export function notFoundMiddleware(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  next(
    new AppError(`Route not found: ${request.method} ${request.path}`, {
      code: "ROUTE_NOT_FOUND",
      statusCode: 404,
    }),
  );
}

export const errorMiddleware: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (isMalformedJsonError(error)) {
    sendError(
      response,
      {
        code: "INVALID_JSON",
        message: "Request body contains malformed JSON",
      },
      400,
    );
    return;
  }

  if (error instanceof ZodError) {
    sendError(
      response,
      {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: error.issues.map(({ path, message, code }) => ({ path, message, code })),
      },
      422,
    );
    return;
  }

  if (error instanceof AppError && error.isOperational) {
    sendError(
      response,
      {
        code: error.code,
        message: error.message,
        ...(error.details === undefined ? {} : { details: sanitizeDetails(error.details) }),
      },
      error.statusCode,
    );
    return;
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === "P2021" || error.code === "P2022")
  ) {
    console.error("Database schema mismatch:", error);
    sendError(
      response,
      {
        code: "DATABASE_SCHEMA_UNAVAILABLE",
        message:
          "The database is missing a required table or column. Apply pending Prisma migrations.",
      },
      503,
    );
    return;
  }

  if (env.nodeEnv !== "production") {
    console.error(error);
  } else {
    console.error("Production error:", error instanceof Error ? error.message : String(error));
  }

  sendError(
    response,
    {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred",
    },
    500,
  );
};
