import type { NextFunction, Request, Response } from "express";
import type { AnalyticsQueryParams } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { analyticsService } from "./analytics.service";

function getUserContext(request: Request): { userId: string; role: string } {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return { userId: request.user.userId, role: request.user.role };
}

export async function getFarmerAnalyticsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { userId, role } = getUserContext(request);
    const query = request.query as unknown as AnalyticsQueryParams;

    const result = await analyticsService.getFarmerAnalytics(userId, role, query);
    sendSuccess(response, result, "Farmer analytics retrieved successfully");
  } catch (error) {
    next(error);
  }
}

export async function getStorageOwnerAnalyticsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { userId, role } = getUserContext(request);
    const query = request.query as unknown as AnalyticsQueryParams;

    const result = await analyticsService.getStorageOwnerAnalytics(userId, role, query);
    sendSuccess(response, result, "Storage owner analytics retrieved successfully");
  } catch (error) {
    next(error);
  }
}

export async function getPlatformAnalyticsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { role } = getUserContext(request);
    const query = request.query as unknown as AnalyticsQueryParams;

    const result = await analyticsService.getPlatformAnalytics(role, query);
    sendSuccess(response, result, "Platform analytics retrieved successfully");
  } catch (error) {
    next(error);
  }
}
