import type { NextFunction, Request, Response } from "express";
import type {
  CreateMarketplaceListingRequest,
  UpdateMarketplaceListingRequest,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { marketplaceService } from "./marketplace.service";

function userId(request: Request): string {
  if (!request.user) throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  return request.user.userId;
}

export async function listMarketplaceController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const { marketplaceListingFilterSchema } = await import("@scs/validation");
    sendSuccess(
      response,
      await marketplaceService.listMarketplace(marketplaceListingFilterSchema.parse(request.query)),
    );
  } catch (error) {
    next(error);
  }
}

export async function getPublicListingController(
  request: Request<{ listingId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await marketplaceService.getPublicListing(request.params.listingId));
  } catch (error) {
    next(error);
  }
}

export async function listMyListingsController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await marketplaceService.listMyListings(userId(request)));
  } catch (error) {
    next(error);
  }
}

export async function getMyListingController(
  request: Request<{ listingId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await marketplaceService.getMyListing(userId(request), request.params.listingId),
    );
  } catch (error) {
    next(error);
  }
}

export async function createListingController(
  request: Request<Record<string, never>, unknown, CreateMarketplaceListingRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    const { marketplaceListingCreateSchema } = await import("@scs/validation");
    const input = marketplaceListingCreateSchema.parse(request.body);
    sendSuccess(
      response,
      await marketplaceService.createListing(userId(request), input),
      "Listing created",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function updateListingController(
  request: Request<{ listingId: string }, unknown, UpdateMarketplaceListingRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    const { marketplaceListingUpdateSchema } = await import("@scs/validation");
    const input = marketplaceListingUpdateSchema.parse(request.body);
    sendSuccess(
      response,
      await marketplaceService.updateListing(userId(request), request.params.listingId, input),
    );
  } catch (error) {
    next(error);
  }
}

export async function changeListingStatusController(
  request: Request<{ listingId: string }, unknown, { status: "ACTIVE" | "PAUSED" | "CANCELLED" }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const { marketplaceListingStatusSchema } = await import("@scs/validation");
    const input = marketplaceListingStatusSchema.parse(request.body);
    sendSuccess(
      response,
      await marketplaceService.changeStatus(
        userId(request),
        request.params.listingId,
        input.status,
      ),
    );
  } catch (error) {
    next(error);
  }
}
