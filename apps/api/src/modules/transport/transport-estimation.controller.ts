import type { NextFunction, Request, Response } from "express";
import type { TransportCostValidationRequest, TransportEstimationRequest } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { transportEstimationService } from "./transport-estimation.service";

function authenticatedUser(request: Request) {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user;
}

export async function estimateTransportCostController(
  request: Request<Record<string, never>, unknown, TransportEstimationRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    authenticatedUser(request);
    const result = await transportEstimationService.estimateCost(request.body);
    sendSuccess(response, result, "Transport cost estimation information retrieved");
  } catch (error) {
    next(error);
  }
}

export async function validateManualTransportCostController(
  request: Request<Record<string, never>, unknown, TransportCostValidationRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    authenticatedUser(request);
    const result = await transportEstimationService.validateManualCost(request.body);
    sendSuccess(response, result, "Manual transport cost validation completed");
  } catch (error) {
    next(error);
  }
}
