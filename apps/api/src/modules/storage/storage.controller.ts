import type { NextFunction, Request, Response } from "express";
import type {
  CreateStorageChamberRequest,
  CreateStorageFacilityRequest,
  CreateStoragePriceRequest,
  UpdateStorageChamberRequest,
  UpdateStorageFacilityRequest,
  UpdateStoragePriceRequest,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { storageService } from "./storage.service";

function userId(request: Request): string {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user.userId;
}

export async function listStorageFacilitiesController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { facilityFilterSchema } = await import("@scs/validation");
    const filters = facilityFilterSchema.parse(request.query);
    sendSuccess(response, await storageService.listPublicFacilities(filters));
  } catch (error) {
    next(error);
  }
}

export async function getStorageFacilityController(
  request: Request<{ facilityId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(response, await storageService.getPublicFacility(request.params.facilityId));
  } catch (error) {
    next(error);
  }
}

export async function listStorageFeaturesController(
  _request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(response, await storageService.listStorageFeatures());
  } catch (error) {
    next(error);
  }
}

export async function listStorageFacilityChambersController(
  request: Request<{ facilityId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.listPublicFacilityChambers(request.params.facilityId),
    );
  } catch (error) {
    next(error);
  }
}

export async function listStorageFacilityFeaturesController(
  request: Request<{ facilityId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.listPublicFacilityFeatures(request.params.facilityId),
    );
  } catch (error) {
    next(error);
  }
}

export async function listStorageFacilityCropsController(
  request: Request<{ facilityId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.listPublicFacilityCompatibility(request.params.facilityId),
    );
  } catch (error) {
    next(error);
  }
}

export async function listStorageFacilityPricingController(
  request: Request<{ facilityId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.listPublicFacilityPricing(request.params.facilityId),
    );
  } catch (error) {
    next(error);
  }
}

export async function listOwnerFacilitiesController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(response, await storageService.listOwnerFacilities(userId(request)));
  } catch (error) {
    next(error);
  }
}

export async function createOwnerFacilityController(
  request: Request<Record<string, never>, unknown, CreateStorageFacilityRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.createOwnerFacility(userId(request), request.body),
      "Storage facility created",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function getOwnerFacilityController(
  request: Request<{ facilityId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.getOwnerFacility(userId(request), request.params.facilityId),
    );
  } catch (error) {
    next(error);
  }
}

export async function updateOwnerFacilityController(
  request: Request<{ facilityId: string }, unknown, UpdateStorageFacilityRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.updateOwnerFacility(
        userId(request),
        request.params.facilityId,
        request.body,
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function listOwnerFacilityChambersController(
  request: Request<{ facilityId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.listOwnerFacilityChambers(userId(request), request.params.facilityId),
    );
  } catch (error) {
    next(error);
  }
}

export async function createOwnerFacilityChamberController(
  request: Request<{ facilityId: string }, unknown, CreateStorageChamberRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.createOwnerChamber(
        userId(request),
        request.params.facilityId,
        request.body,
      ),
      "Storage chamber created",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function getOwnerFacilityChamberController(
  request: Request<{ facilityId: string; chamberId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.getOwnerChamber(
        userId(request),
        request.params.facilityId,
        request.params.chamberId,
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function updateOwnerFacilityChamberController(
  request: Request<{ facilityId: string; chamberId: string }, unknown, UpdateStorageChamberRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.updateOwnerChamber(
        userId(request),
        request.params.facilityId,
        request.params.chamberId,
        request.body,
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function deleteOwnerFacilityChamberController(
  request: Request<{ facilityId: string; chamberId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await storageService.deleteOwnerChamber(
      userId(request),
      request.params.facilityId,
      request.params.chamberId,
    );
    sendSuccess(response, { deleted: true }, "Storage chamber deleted");
  } catch (error) {
    next(error);
  }
}

export async function setOwnerFacilityFeaturesController(
  request: Request<{ facilityId: string }, unknown, { featureIds: string[] }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.setFacilityFeatures(
        userId(request),
        request.params.facilityId,
        request.body.featureIds,
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function setOwnerFacilityCropCompatibilityController(
  request: Request<{ facilityId: string }, unknown, { cropIds: string[] }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.setCropCompatibility(
        userId(request),
        request.params.facilityId,
        request.body.cropIds,
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function listOwnerFacilityPricingController(
  request: Request<{ facilityId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.listFacilityPricing(userId(request), request.params.facilityId),
    );
  } catch (error) {
    next(error);
  }
}

export async function createOwnerFacilityPriceController(
  request: Request<{ facilityId: string }, unknown, CreateStoragePriceRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.createFacilityPrice(
        userId(request),
        request.params.facilityId,
        request.body,
      ),
      "Storage price created",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function updateOwnerFacilityPriceController(
  request: Request<{ facilityId: string; priceId: string }, unknown, UpdateStoragePriceRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(
      response,
      await storageService.updateFacilityPrice(
        userId(request),
        request.params.facilityId,
        request.params.priceId,
        request.body,
      ),
    );
  } catch (error) {
    next(error);
  }
}
