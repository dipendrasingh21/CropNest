import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { gpsTrackingService } from "./gps-tracking.service";

function userId(request: Request): string {
  if (!request.user) throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  return request.user.userId;
}

/**
 * Update transport location (Transporter)
 */
export async function updateLocationController(
  request: Request<{ transportId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const location = {
      latitude: request.body.latitude,
      longitude: request.body.longitude,
      accuracy: request.body.accuracy,
      altitude: request.body.altitude,
      speed: request.body.speed,
      heading: request.body.heading,
      timestamp: new Date(request.body.timestamp || Date.now()),
    };

    await gpsTrackingService.updateTransportLocation(
      userId(request),
      request.params.transportId,
      location,
    );

    sendSuccess(response, { message: "Location updated successfully" });
  } catch (error) {
    next(error);
  }
}

/**
 * Get transport tracking (Buyer)
 */
export async function getTrackingController(
  request: Request<{ transportId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const tracking = await gpsTrackingService.getTransportTracking(
      userId(request),
      request.params.transportId,
    );
    sendSuccess(response, tracking);
  } catch (error) {
    next(error);
  }
}

/**
 * Get current location (Buyer/Transporter)
 */
export async function getCurrentLocationController(
  request: Request<{ transportId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const location = await gpsTrackingService.getCurrentLocation(
      userId(request),
      request.params.transportId,
    );
    sendSuccess(response, location);
  } catch (error) {
    next(error);
  }
}

/**
 * Get ETA (Buyer)
 */
export async function getETAController(
  request: Request<{ transportId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const eta = await gpsTrackingService.calculateETA(
      userId(request),
      request.params.transportId,
    );
    sendSuccess(response, eta);
  } catch (error) {
    next(error);
  }
}

/**
 * Submit proof of delivery (Transporter)
 */
export async function submitProofOfDeliveryController(
  request: Request<{ transportId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const pod = {
      images: request.body.images,
      notes: request.body.notes,
      recipientName: request.body.recipientName,
      recipientPhone: request.body.recipientPhone,
      timestamp: new Date(request.body.timestamp || Date.now()),
      location: {
        latitude: request.body.location.latitude,
        longitude: request.body.location.longitude,
        accuracy: request.body.location.accuracy,
        altitude: request.body.location.altitude,
        speed: request.body.location.speed,
        heading: request.body.location.heading,
        timestamp: new Date(request.body.location.timestamp || Date.now()),
      },
    };

    await gpsTrackingService.submitProofOfDelivery(
      userId(request),
      request.params.transportId,
      pod,
    );

    sendSuccess(response, { message: "Proof of delivery submitted successfully" });
  } catch (error) {
    next(error);
  }
}

/**
 * Get transport route (Buyer)
 */
export async function getRouteController(
  request: Request<{ transportId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const route = await gpsTrackingService.getTransportRoute(
      userId(request),
      request.params.transportId,
    );
    sendSuccess(response, route);
  } catch (error) {
    next(error);
  }
}
