import type { NextFunction, Request, Response } from "express";
import type {
  CreateFarmPlotRequest,
  CreateFarmRequest,
  CreateProduceLotRequest,
  UpdateProduceLotRequest,
  UpdateFarmPlotRequest,
  UpdateFarmRequest,
  UpdateFarmerProfileRequest,
  UpdateProduceLotStatusRequest,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { farmerService } from "./farmer.service";

function userId(request: Request): string {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user.userId;
}

export async function getFarmerProfileController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(response, await farmerService.getProfile(userId(request)));
  } catch (error) {
    next(error);
  }
}

export async function updateFarmerProfileController(
  request: Request<Record<string, never>, unknown, UpdateFarmerProfileRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    sendSuccess(response, await farmerService.updateProfile(userId(request), request.body));
  } catch (error) {
    next(error);
  }
}

export async function listFarmsController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await farmerService.listFarms(userId(request)));
  } catch (error) {
    next(error);
  }
}

export async function createFarmController(
  request: Request<Record<string, never>, unknown, CreateFarmRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await farmerService.createFarm(userId(request), request.body),
      "Farm created",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function getFarmController(
  request: Request<{ farmId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await farmerService.getFarm(userId(request), request.params.farmId));
  } catch (error) {
    next(error);
  }
}

export async function updateFarmController(
  request: Request<{ farmId: string }, unknown, UpdateFarmRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await farmerService.updateFarm(userId(request), request.params.farmId, request.body),
    );
  } catch (error) {
    next(error);
  }
}

export async function deleteFarmController(
  request: Request<{ farmId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    await farmerService.deleteFarm(userId(request), request.params.farmId);
    sendSuccess(response, { deleted: true });
  } catch (error) {
    next(error);
  }
}

export async function listPlotsController(
  request: Request<{ farmId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await farmerService.listPlots(userId(request), request.params.farmId));
  } catch (error) {
    next(error);
  }
}

export async function createPlotController(
  request: Request<{ farmId: string }, unknown, CreateFarmPlotRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await farmerService.createPlot(userId(request), request.params.farmId, request.body),
      "Farm plot created",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function getPlotController(
  request: Request<{ farmId: string; plotId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await farmerService.getPlot(userId(request), request.params.farmId, request.params.plotId),
    );
  } catch (error) {
    next(error);
  }
}

export async function updatePlotController(
  request: Request<{ farmId: string; plotId: string }, unknown, UpdateFarmPlotRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await farmerService.updatePlot(
        userId(request),
        request.params.farmId,
        request.params.plotId,
        request.body,
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function deletePlotController(
  request: Request<{ farmId: string; plotId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    await farmerService.deletePlot(userId(request), request.params.farmId, request.params.plotId);
    sendSuccess(response, { deleted: true });
  } catch (error) {
    next(error);
  }
}

export async function listCropsController(
  _request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await farmerService.listCrops());
  } catch (error) {
    next(error);
  }
}

export async function getCropController(
  request: Request<{ cropId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await farmerService.getCrop(request.params.cropId));
  } catch (error) {
    next(error);
  }
}

export async function listCropVarietiesController(
  request: Request<{ cropId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await farmerService.listCropVarieties(request.params.cropId));
  } catch (error) {
    next(error);
  }
}

export async function listGradesController(
  _request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await farmerService.listGrades());
  } catch (error) {
    next(error);
  }
}

export async function listProduceLotsController(
  request: Request<Record<string, never>, unknown, unknown, { page?: string; pageSize?: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const page = Math.max(1, Number(request.query.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(request.query.pageSize ?? 20)));
    sendSuccess(response, await farmerService.listProduceLots(userId(request), page, pageSize));
  } catch (error) {
    next(error);
  }
}

export async function getProduceLotController(
  request: Request<{ lotId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await farmerService.getProduceLot(userId(request), request.params.lotId));
  } catch (error) {
    next(error);
  }
}

export async function createProduceLotController(
  request: Request<Record<string, never>, unknown, CreateProduceLotRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await farmerService.createProduceLot(userId(request), request.body),
      "Produce lot created",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function updateProduceLotController(
  request: Request<{ lotId: string }, unknown, UpdateProduceLotRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await farmerService.updateProduceLot(userId(request), request.params.lotId, request.body),
    );
  } catch (error) {
    next(error);
  }
}

export async function deleteProduceLotController(
  request: Request<{ lotId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    await farmerService.deleteProduceLot(userId(request), request.params.lotId);
    sendSuccess(response, { deleted: true });
  } catch (error) {
    next(error);
  }
}

export async function updateProduceLotStatusController(
  request: Request<{ lotId: string }, unknown, UpdateProduceLotStatusRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await farmerService.changeProduceLotStatus(
        userId(request),
        request.params.lotId,
        request.body,
      ),
    );
  } catch (error) {
    next(error);
  }
}
