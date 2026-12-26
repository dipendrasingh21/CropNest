import type { NextFunction, Request, Response } from "express";
import type { CreateMarketplaceOfferRequest } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { offerService } from "./offer.service";

function userId(request: Request): string {
  if (!request.user) throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  return request.user.userId;
}

export async function createOfferController(
  request: Request<Record<string, never>, unknown, CreateMarketplaceOfferRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await offerService.createOffer(userId(request), request.body),
      "Offer created",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function listBuyerOffersController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await offerService.listBuyerOffers(userId(request)));
  } catch (error) {
    next(error);
  }
}

export async function getBuyerOfferController(
  request: Request<{ offerId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await offerService.getBuyerOffer(userId(request), request.params.offerId),
    );
  } catch (error) {
    next(error);
  }
}

export async function cancelBuyerOfferController(
  request: Request<{ offerId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await offerService.cancelBuyerOffer(userId(request), request.params.offerId),
    );
  } catch (error) {
    next(error);
  }
}

export async function listSellerOffersController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await offerService.listSellerOffers(userId(request)));
  } catch (error) {
    next(error);
  }
}

export async function getSellerOfferController(
  request: Request<{ offerId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await offerService.getSellerOffer(userId(request), request.params.offerId),
    );
  } catch (error) {
    next(error);
  }
}

export async function changeSellerOfferStatusController(
  request: Request<{ offerId: string }, unknown, { status: "ACCEPTED" | "REJECTED" }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await offerService.changeSellerOfferStatus(
        userId(request),
        request.params.offerId,
        request.body.status,
      ),
    );
  } catch (error) {
    next(error);
  }
}
