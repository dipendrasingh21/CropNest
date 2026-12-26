import type { NextFunction, Request, Response } from "express";
import type {
  AlertQueryParams,
  DeviceQueryParams,
  GlobalTelemetryQueryParams,
  LatestTelemetryQueryParams,
  TelemetryQueryParams,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { iotService } from "./iot.service";

function userId(request: Request): string {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user.userId;
}

function userRole(request: Request): string {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user.role;
}

export async function registerDeviceController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.registerDevice(
      userId(request),
      userRole(request),
      request.body,
    );
    sendSuccess(response, result, "Device registered successfully", 201);
  } catch (error) {
    next(error);
  }
}

export async function getDeviceController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.getDevice(
      userId(request),
      userRole(request),
      request.params.id as string,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function listDevicesController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.listDevices(
      userId(request),
      userRole(request),
      request.query as unknown as DeviceQueryParams,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function ingestTelemetryController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.ingestTelemetry(
      userId(request),
      userRole(request),
      request.body,
    );
    sendSuccess(response, result, "Telemetry recorded successfully", 201);
  } catch (error) {
    next(error);
  }
}

export async function getLatestTelemetryController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.getLatestTelemetry(
      userId(request),
      userRole(request),
      request.params.id as string,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function getTelemetryHistoryController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.getTelemetryHistory(
      userId(request),
      userRole(request),
      request.params.id as string,
      request.query as unknown as TelemetryQueryParams,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function listAlertsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.listAlerts(
      userId(request),
      userRole(request),
      request.query as unknown as AlertQueryParams,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function updateAlertStatusController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.updateAlertStatus(
      userId(request),
      userRole(request),
      request.params.id as string,
      request.body,
    );
    sendSuccess(response, result, "Alert status updated successfully");
  } catch (error) {
    next(error);
  }
}

export async function getAlertController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.getAlert(
      userId(request),
      userRole(request),
      request.params.id as string,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function resolveAlertController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.resolveAlert(
      userId(request),
      userRole(request),
      request.params.id as string,
    );
    sendSuccess(response, result, "Alert resolved successfully");
  } catch (error) {
    next(error);
  }
}

export async function getTelemetryController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.getTelemetry(
      userId(request),
      userRole(request),
      request.query as unknown as GlobalTelemetryQueryParams,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function getLatestTelemetryGlobalController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await iotService.getLatestTelemetryGlobal(
      userId(request),
      userRole(request),
      request.query as unknown as LatestTelemetryQueryParams,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}
