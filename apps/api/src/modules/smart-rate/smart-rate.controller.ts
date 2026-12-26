import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import type { SmartRateAnalyzeRequest, SmartRateRequest } from "@scs/validation";
import { smartRateService } from "./smart-rate.service";

export async function getSmartRateController(
  request: Request<Record<string, never>, unknown, SmartRateRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!request.user) {
      throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
    }
    sendSuccess(response, await smartRateService.decide(request.user.userId, request.body));
  } catch (error) {
    next(error);
  }
}

export async function analyzeSmartRateController(
  request: Request<Record<string, never>, unknown, SmartRateAnalyzeRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!request.user) {
      throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
    }
    sendSuccess(
      response,
      await smartRateService.analyze(request.user.userId, request.body),
      "Smart sell-or-store analysis generated",
    );
  } catch (error) {
    next(error);
  }
}
