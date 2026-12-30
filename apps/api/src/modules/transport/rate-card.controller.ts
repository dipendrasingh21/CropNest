import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../common/response";
import {
  rateCardService,
  type TransportRateCardInput,
  type TransportRateCardUpdate,
} from "./rate-card.service";

export async function createTransportRateCardController(
  request: Request<Record<string, never>, unknown, TransportRateCardInput>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const card = await rateCardService.create(request.body);
    sendSuccess(response, card, "Transport rate card created", 201);
  } catch (error) {
    next(error);
  }
}

export async function listTransportRateCardsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const cards = await rateCardService.list({
      vehicleType:
        typeof request.query.vehicleType === "string" ? request.query.vehicleType : undefined,
      transporterId:
        typeof request.query.transporterId === "string" ? request.query.transporterId : undefined,
      isActive:
        request.query.isActive === "true"
          ? true
          : request.query.isActive === "false"
            ? false
            : undefined,
    });
    sendSuccess(response, cards, "Transport rate cards retrieved");
  } catch (error) {
    next(error);
  }
}

export async function updateTransportRateCardController(
  request: Request<{ id: string }, unknown, TransportRateCardUpdate>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const card = await rateCardService.update(request.params.id, request.body);
    sendSuccess(response, card, "Transport rate card updated");
  } catch (error) {
    next(error);
  }
}
