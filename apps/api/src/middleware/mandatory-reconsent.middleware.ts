import type { NextFunction, Request, Response } from "express";
import { AppError } from "../common/errors";
import { verifyAccessToken } from "../common/utils/jwt";
import { privacyService } from "../modules/privacy/privacy.service";

const RECONSENT_EXEMPT_PREFIXES = [
  "/api/v1/auth",
  "/api/v1/privacy",
  "/api/v1/webhooks/payments",
];

export async function mandatoryReconsentMiddleware(
  request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  if (RECONSENT_EXEMPT_PREFIXES.some((prefix) => request.path.startsWith(prefix))) {
    next();
    return;
  }

  const authorizationHeader = request.get("authorization");
  if (!authorizationHeader) {
    next();
    return;
  }

  const [scheme, token] = authorizationHeader.trim().split(/\s+/);
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
    next();
    return;
  }

  let payload: ReturnType<typeof verifyAccessToken>;
  try {
    payload = verifyAccessToken(token);
  } catch {
    next();
    return;
  }

  try {
    const requiredConsents = await privacyService.requiredConsents(payload.sub);
    if (requiredConsents.length > 0) {
      next(
        new AppError("Updated Terms and Privacy Policy acceptance is required", {
          code: "RECONSENT_REQUIRED",
          statusCode: 451,
          details: {
            requiredConsents: requiredConsents.map(({ type, version, contentUrl }) => ({
              type,
              version,
              contentUrl,
            })),
          },
        }),
      );
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}
