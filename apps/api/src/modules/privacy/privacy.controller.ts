import type { NextFunction, Request, Response } from "express";
import type { AuthenticatedUser } from "../../types/express";
import type { Prisma } from "@prisma/client";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { privacyService } from "./privacy.service";

function actor(request: { user?: AuthenticatedUser }) {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user;
}

function metadata(request: {
  ip?: string;
  socket?: { remoteAddress?: string };
  get(name: string): string | undefined;
}) {
  return {
    ipAddress: request.ip ?? request.socket?.remoteAddress ?? "",
    userAgent: request.get("user-agent") ?? undefined,
  };
}

function toJson(value: Record<string, unknown> | undefined): Prisma.InputJsonValue | undefined {
  if (!value) {
    return undefined;
  }
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

export async function listCurrentTermsController(
  _request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await privacyService.listCurrentTerms());
  } catch (error) {
    next(error);
  }
}

export async function acceptConsentController(
  request: Request<
    Record<string, never>,
    unknown,
    {
      termsVersionId: string;
      consentType:
        "TERMS_OF_SERVICE" | "PRIVACY_POLICY" | "MARKETING_COMMUNICATIONS" | "DATA_PROCESSING";
      deviceMetadata: Record<string, unknown>;
    }
  >,
  response: Response,
  next: NextFunction,
) {
  try {
    const user = actor(request);
    const meta = metadata(request);
    sendSuccess(
      response,
      await privacyService.acceptConsent(
        user.userId,
        {
          ...request.body,
          ipAddress: meta.ipAddress,
          deviceMetadata: toJson(request.body.deviceMetadata) ?? {},
        },
        user.role,
        meta.userAgent,
      ),
      "Consent recorded",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function withdrawConsentController(
  request: Request<
    Record<string, never>,
    unknown,
    {
      consentType:
        "TERMS_OF_SERVICE" | "PRIVACY_POLICY" | "MARKETING_COMMUNICATIONS" | "DATA_PROCESSING";
    }
  >,
  response: Response,
  next: NextFunction,
) {
  try {
    const user = actor(request);
    const meta = metadata(request);
    sendSuccess(
      response,
      await privacyService.withdrawConsent(
        user.userId,
        request.body.consentType,
        user.role,
        meta.ipAddress,
        meta.userAgent,
      ),
      "Consent withdrawn",
    );
  } catch (error) {
    next(error);
  }
}

export async function getPersonalDataSummaryController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await privacyService.getPersonalDataSummary(actor(request).userId));
  } catch (error) {
    next(error);
  }
}

export async function submitDataRequestController(
  request: Request<
    Record<string, never>,
    unknown,
    {
      requestType: "ACCESS" | "CORRECTION" | "ERASURE";
      details?: Record<string, unknown>;
    }
  >,
  response: Response,
  next: NextFunction,
) {
  try {
    const user = actor(request);
    const meta = metadata(request);
    if (request.body.requestType === "ACCESS") {
      const personalData = await privacyService.getPersonalDataSummary(user.userId);
      sendSuccess(response, { personalData }, "Personal data access request fulfilled");
      return;
    }
    sendSuccess(
      response,
      await privacyService.submitDataRequest(
        user.userId,
        request.body.requestType,
        toJson(request.body.details),
        user.role,
        meta.ipAddress,
        meta.userAgent,
      ),
      "Data Principal request submitted for review",
      202,
    );
  } catch (error) {
    next(error);
  }
}

export async function listDataRequestsController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await privacyService.listDataRequests(actor(request).userId));
  } catch (error) {
    next(error);
  }
}

export async function listAdminDataRequestsController(
  _request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await privacyService.listAdminDataRequests());
  } catch (error) {
    next(error);
  }
}

export async function approveDataRequestController(
  request: Request<{ requestId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const user = actor(request);
    const meta = metadata(request);
    sendSuccess(
      response,
      await privacyService.approveDataRequest({
        requestId: request.params.requestId,
        actorId: user.userId,
        actorRole: user.role,
        auditReason: request.get("x-audit-reason") ?? "",
        ...meta,
      }),
      "Data request approved",
    );
  } catch (error) {
    next(error);
  }
}

export async function executeDataRequestController(
  request: Request<{ requestId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const user = actor(request);
    const meta = metadata(request);
    sendSuccess(
      response,
      await privacyService.executeDataRequest({
        requestId: request.params.requestId,
        actorId: user.userId,
        actorRole: user.role,
        auditReason: request.get("x-audit-reason") ?? "",
        ...meta,
      }),
      "Data request executed",
    );
  } catch (error) {
    next(error);
  }
}

export async function createTermsVersionController(
  request: Request<
    Record<string, never>,
    unknown,
    {
      version: string;
      type: "TERMS_OF_SERVICE" | "PRIVACY_POLICY" | "MARKETING_COMMUNICATIONS" | "DATA_PROCESSING";
      contentUrl: string;
      auditReason: string;
    }
  >,
  response: Response,
  next: NextFunction,
) {
  try {
    const user = actor(request);
    const meta = metadata(request);
    sendSuccess(
      response,
      await privacyService.createTermsVersion({
        ...request.body,
        actorId: user.userId,
        actorRole: user.role,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      }),
      "Policy version activated",
      201,
    );
  } catch (error) {
    next(error);
  }
}
