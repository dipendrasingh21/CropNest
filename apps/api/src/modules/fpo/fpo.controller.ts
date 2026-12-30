import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { fpoService } from "./fpo.service";
import type { FPOPayoutStatus } from "@prisma/client";

function userId(request: Request): string {
  if (!request.user) throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  return request.user.userId;
}

export async function listOrganizationsController(
  _request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await fpoService.listOrganizations());
  } catch (error) {
    next(error);
  }
}

export async function requestMembershipController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await fpoService.requestMembership(userId(request), request.body.fpoId),
      "Membership request submitted",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function listMembersController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await fpoService.listMembers(userId(request)));
  } catch (error) {
    next(error);
  }
}

export async function reviewMembershipController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await fpoService.reviewMembership(
        userId(request),
        request.params.membershipId!,
        request.body.status,
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function listPayoutsController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await fpoService.listPayouts(userId(request)));
  } catch (error) {
    next(error);
  }
}

export async function requestPayoutController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await fpoService.requestPayout(userId(request), request.body),
      "Payout submitted for review",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function listAdminPayoutsController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await fpoService.listAdminPayouts(request.query.status as FPOPayoutStatus | undefined),
    );
  } catch (error) {
    next(error);
  }
}

export async function listAdminOrganizationsController(
  _request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await fpoService.listAdminOrganizations());
  } catch (error) {
    next(error);
  }
}

export async function createAdminOrganizationController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await fpoService.createOrganization(userId(request), request.body),
      "FPO organization created and queued for verification",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function updateAdminOrganizationVerificationController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await fpoService.updateOrganizationVerification(
        request.params.fpoId!,
        request.body.verificationStatus,
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function reviewPayoutController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await fpoService.reviewPayout(
        userId(request),
        request.params.payoutId!,
        request.body.status,
        request.body.reviewNote,
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function recordManualPayoutController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await fpoService.recordManualPayout(
        userId(request),
        request.params.payoutId!,
        request.body.paymentReference,
      ),
    );
  } catch (error) {
    next(error);
  }
}
