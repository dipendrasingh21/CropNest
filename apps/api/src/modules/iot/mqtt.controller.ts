import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { mqttBrokerService } from "./mqtt-broker.service";

/**
 * Subscribe to device topic
 */
export async function subscribeToDeviceController(
  request: Request<{ deviceId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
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
