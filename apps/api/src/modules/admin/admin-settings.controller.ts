import type { NextFunction, Request, Response } from "express";
import type {
  ChangePasswordRequest,
  CommissionUpdateRequest,
  MarketPriceConfigDto,
  NotificationPreferenceUpdateDto,
  RevokeSessionsRequest,
  StorageHubConfigDto,
  UpdateAdminProfileRequest,
} from "@scs/shared-types";
import { sendSuccess } from "../../common/response";
import { adminSettingsService } from "./admin-settings.service";
import { marketPriceSyncJobsService } from "../market-prices/market-price-sync-jobs.service";

type ActorReq = Request & { user?: { userId: string; role: string } };

function getActor(req: ActorReq) {
  return { userId: req.user!.userId, role: req.user!.role };
}
function getMeta(req: ActorReq) {
  const ip =
    (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    req.ip;
  const userAgent = req.headers["user-agent"];
  return { ip, userAgent };
}

export async function getAdminProfileController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await adminSettingsService.getAdminProfile(getActor(req)));
  } catch (error) {
    next(error);
  }
}
export async function updateAdminProfileController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminSettingsService.updateAdminProfile(
        getActor(req),
        req.body as UpdateAdminProfileRequest,
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function changeAdminPasswordController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminSettingsService.changeAdminPassword(
        getActor(req),
        req.body as ChangePasswordRequest,
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function revokeAdminSessionsController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminSettingsService.revokeAdminSessions(
        getActor(req),
        req.body as RevokeSessionsRequest,
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function getMarketPriceConfigController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await adminSettingsService.getMarketPriceConfig(getActor(req)));
  } catch (error) {
    next(error);
  }
}
export async function getMarketPriceCoverageController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await adminSettingsService.getMarketPriceCoverage(getActor(req)));
  } catch (error) {
    next(error);
  }
}
export async function updateMarketPriceConfigController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminSettingsService.updateMarketPriceConfig(
        getActor(req),
        req.body as Partial<MarketPriceConfigDto>,
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function syncMarketPricesNowController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await adminSettingsService.syncMarketPricesNow(getActor(req), getMeta(req));
    sendSuccess(
      res,
      result,
      result.message,
      result.performed ? 202 : 200,
    );
  } catch (error) {
    next(error);
  }
}

export async function getActiveMarketPriceSyncJobController(
  _req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await marketPriceSyncJobsService.getActive());
  } catch (error) {
    next(error);
  }
}

export async function listMarketPriceSyncJobsController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await marketPriceSyncJobsService.listHistory(
        Number(req.query.page ?? 1),
        Number(req.query.pageSize ?? 20),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function getMarketPriceSyncJobController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await marketPriceSyncJobsService.getById(req.params.jobId as string));
  } catch (error) {
    next(error);
  }
}

export async function listMarketPriceSyncRejectedController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await marketPriceSyncJobsService.listRejected(
        req.params.jobId as string,
        Number(req.query.page ?? 1),
        Number(req.query.pageSize ?? 50),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function retryMarketPriceSyncJobController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await marketPriceSyncJobsService.retry(req.params.jobId as string), undefined, 202);
  } catch (error) {
    next(error);
  }
}

export async function cancelMarketPriceSyncJobController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await marketPriceSyncJobsService.cancel(req.params.jobId as string));
  } catch (error) {
    next(error);
  }
}

export async function getStorageHubConfigController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await adminSettingsService.getStorageHubConfig(getActor(req)));
  } catch (error) {
    next(error);
  }
}
export async function updateStorageHubConfigController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminSettingsService.updateStorageHubConfig(
        getActor(req),
        req.body as Partial<StorageHubConfigDto>,
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function updateSettingController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    const body = req.body as { key: string; value: unknown };
    sendSuccess(
      res,
      await adminSettingsService.updateSetting(
        getActor(req),
        body.key,
        body.value,
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function listCommissionsController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await adminSettingsService.listCommissions(getActor(req)));
  } catch (error) {
    next(error);
  }
}
export async function updateCommissionsController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminSettingsService.updateCommissions(
        getActor(req),
        req.body as CommissionUpdateRequest[],
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function getNotificationPreferencesController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await adminSettingsService.getNotificationPreferences(getActor(req)));
  } catch (error) {
    next(error);
  }
}
export async function upsertNotificationPreferencesController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminSettingsService.upsertNotificationPreferences(
        getActor(req),
        req.body as NotificationPreferenceUpdateDto[],
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function getSystemHealthController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await adminSettingsService.getSystemHealth(getActor(req)));
  } catch (error) {
    next(error);
  }
}
export async function clearCacheController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await adminSettingsService.clearCache(getActor(req), getMeta(req)));
  } catch (error) {
    next(error);
  }
}
export async function resetSettingsPreviewController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await adminSettingsService.resetSettingsPreview(getActor(req)));
  } catch (error) {
    next(error);
  }
}
export async function resetSettingsConfirmController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminSettingsService.resetSettingsConfirm(
        getActor(req),
        req.body as { confirmed: boolean },
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}
