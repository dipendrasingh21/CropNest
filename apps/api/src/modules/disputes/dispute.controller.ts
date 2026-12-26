import type { NextFunction, Request, Response } from "express";
import type { DisputeQueryParams } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { disputeService } from "./dispute.service";

function userId(request: Request): string {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user.userId;
}

export async function createDisputeController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await disputeService.createDispute(userId(request), request.body);
    sendSuccess(response, result, "Dispute created successfully", 201);
  } catch (error) {
    next(error);
  }
}

export async function getDisputeController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUserId = userId(request);
    const userRole = request.user!.role;
    const disputeId = request.params.id as string;

    const result = await disputeService.getDispute(currentUserId, userRole, disputeId);
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function listDisputesController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUserId = userId(request);
    const userRole = request.user!.role;

    const result = await disputeService.listDisputes(
      currentUserId,
      userRole,
      request.query as unknown as DisputeQueryParams,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function updateDisputeStatusController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const adminUserId = userId(request);
    const disputeId = request.params.id as string;

    const result = await disputeService.updateDisputeStatus(adminUserId, disputeId, request.body);
    sendSuccess(response, result, "Dispute status updated successfully");
  } catch (error) {
    next(error);
  }
}
