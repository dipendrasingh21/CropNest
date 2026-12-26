import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../common/response";
import { mqttBrokerService } from "./mqtt-broker.service";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";

async function assertDeviceAccess(request: Request<{ deviceId: string }>) {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  if (request.user.role === "ADMIN" || request.user.role === "SUPER_ADMIN") return;
  const device = await prisma.sensorDevice.findUnique({
    where: { deviceId: request.params.deviceId },
    include: { facility: { include: { owner: { select: { userId: true } } } } },
  });
  if (!device || device.facility.owner.userId !== request.user.userId) {
    throw new AppError("You do not own this IoT device", {
      code: "FORBIDDEN",
      statusCode: 403,
    });
  }
}

/**
 * Subscribe to device topic
 */
export async function subscribeToDeviceController(
  request: Request<{ deviceId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    await assertDeviceAccess(request);
    await mqttBrokerService.subscribeToDeviceTopic(request.params.deviceId);
    sendSuccess(response, { message: "Subscribed to device topic" });
  } catch (error) {
    next(error);
  }
}

/**
 * Unsubscribe from device topic
 */
export async function unsubscribeFromDeviceController(
  request: Request<{ deviceId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    await assertDeviceAccess(request);
    await mqttBrokerService.unsubscribeFromDeviceTopic(request.params.deviceId);
    sendSuccess(response, { message: "Unsubscribed from device topic" });
  } catch (error) {
    next(error);
  }
}

/**
 * Publish command to device
 */
export async function publishCommandController(
  request: Request<{ deviceId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    await assertDeviceAccess(request);
    const { command, payload } = request.body;

    await mqttBrokerService.publishCommandToDevice(
      request.params.deviceId,
      command,
      payload,
    );

    sendSuccess(response, { message: "Command published to device" });
  } catch (error) {
    next(error);
  }
}

/**
 * Subscribe to device alerts
 */
export async function subscribeToAlertsController(
  request: Request<{ deviceId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    await assertDeviceAccess(request);
    await mqttBrokerService.subscribeToDeviceAlerts(request.params.deviceId);
    sendSuccess(response, { message: "Subscribed to device alerts" });
  } catch (error) {
    next(error);
  }
}

/**
 * Get device status
 */
export async function getDeviceStatusController(
  request: Request<{ deviceId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    await assertDeviceAccess(request);
    const status = await mqttBrokerService.getDeviceStatus(request.params.deviceId);
    sendSuccess(response, status);
  } catch (error) {
    next(error);
  }
}

/**
 * Send device configuration
 */
export async function sendDeviceConfigController(
  request: Request<{ deviceId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    await assertDeviceAccess(request);
    await mqttBrokerService.sendDeviceConfiguration(
      request.params.deviceId,
      request.body,
    );
    sendSuccess(response, { message: "Device configuration sent" });
  } catch (error) {
    next(error);
  }
}

/**
 * Request firmware update
 */
export async function requestFirmwareUpdateController(
  request: Request<{ deviceId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    await assertDeviceAccess(request);
    const { firmwareVersion } = request.body;

    await mqttBrokerService.requestFirmwareUpdate(
      request.params.deviceId,
      firmwareVersion,
    );

    sendSuccess(response, { message: "Firmware update requested" });
  } catch (error) {
    next(error);
  }
}
