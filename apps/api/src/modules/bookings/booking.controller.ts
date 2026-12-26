import type { NextFunction, Request, Response } from "express";
import type { CreateStorageBookingRequest, UpdateBookingStatusRequest } from "@scs/shared-types";
import { availabilityQuerySchema, bookingFilterSchema } from "@scs/validation";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { bookingService } from "./booking.service";

function userId(request: Request): string {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user.userId;
}

export async function checkAvailabilityController(
  request: Request<{ facilityId: string }, unknown, unknown>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { facilityId } = request.params;
    const parsed = availabilityQuerySchema.parse(request.query);
    sendSuccess(
      response,
      await bookingService.getAvailability({
        facilityId,
        chamberId: parsed.chamberId,
        startAt: parsed.startAt,
        endAt: parsed.endAt,
        quantityKg: parsed.quantity,
      }),
    );
  } catch (error) {
    next(error);
  }
}

export async function createBookingController(
  request: Request<Record<string, never>, unknown, CreateStorageBookingRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await bookingService.createBooking(userId(request), request.body),
      "Storage booking created",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function listBookingsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const filters = bookingFilterSchema.parse(request.query);
    sendSuccess(response, await bookingService.listFarmerBookings(userId(request), filters));
  } catch (error) {
    next(error);
  }
}

export async function getBookingController(
  request: Request<{ bookingId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await bookingService.getBookingForFarmer(userId(request), request.params.bookingId),
    );
  } catch (error) {
    next(error);
  }
}

export async function cancelBookingController(
  request: Request<{ bookingId: string }, unknown, { reason?: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await bookingService.cancelBookingForFarmer(userId(request), request.params.bookingId),
      "Storage booking cancelled",
    );
  } catch (error) {
    next(error);
  }
}

export async function listOwnerBookingsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const filters = bookingFilterSchema.parse(request.query);
    sendSuccess(response, await bookingService.listOwnerBookings(userId(request), filters));
  } catch (error) {
    next(error);
  }
}

export async function getOwnerBookingController(
  request: Request<{ bookingId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await bookingService.getOwnerBooking(userId(request), request.params.bookingId),
    );
  } catch (error) {
    next(error);
  }
}

export async function getPricingEstimateController(
  request: Request<{ facilityId: string }, unknown, unknown>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { facilityId } = request.params;
    const parsed = availabilityQuerySchema.parse(request.query);
    sendSuccess(
      response,
      await bookingService.calculateEstimatedPrice({
        facilityId,
        chamberId: parsed.chamberId,
        quantityKg: parsed.quantity,
        startDate: parsed.startAt,
        endDate: parsed.endAt,
      }),
    );
  } catch (error) {
    next(error);
  }
}

export async function updateOwnerBookingStatusController(
  request: Request<{ bookingId: string }, unknown, UpdateBookingStatusRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await bookingService.updateOwnerBookingStatus(
        userId(request),
        request.params.bookingId,
        request.body.status,
      ),
    );
  } catch (error) {
    next(error);
  }
}
