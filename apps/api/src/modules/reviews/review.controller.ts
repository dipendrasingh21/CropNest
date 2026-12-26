import type { NextFunction, Request, Response } from "express";
import type { ReviewQueryParams } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { reviewService } from "./review.service";

function userId(request: Request): string {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user.userId;
}

export async function createReviewController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await reviewService.createReview(userId(request), request.body);
    sendSuccess(response, result, "Review submitted successfully", 201);
  } catch (error) {
    next(error);
  }
}

export async function getReviewController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const reviewId = request.params.id as string;
    const result = await reviewService.getReview(reviewId);
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function listFacilityReviewsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const facilityId = (request.params.facilityId || request.query.facilityId) as string;
    if (!facilityId) {
      throw new AppError("Facility ID is required", { code: "BAD_REQUEST", statusCode: 400 });
    }
    const result = await reviewService.listFacilityReviews(
      facilityId,
      request.query as unknown as ReviewQueryParams,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function listMyReviewsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await reviewService.listMyReviews(
      userId(request),
      request.query as unknown as ReviewQueryParams,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function updateReviewController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUserId = userId(request);
    const reviewId = request.params.id as string;
    const result = await reviewService.updateReview(currentUserId, reviewId, request.body);
    sendSuccess(response, result, "Review updated successfully");
  } catch (error) {
    next(error);
  }
}

export async function deleteReviewController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUserId = userId(request);
    const userRole = request.user!.role;
    const reviewId = request.params.id as string;

    const result = await reviewService.deleteReview(currentUserId, userRole, reviewId);
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}
