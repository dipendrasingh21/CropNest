import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { prisma } from "../../lib/prisma";
import { fcmService } from "./fcm.service";

function userId(request: Request): string {
  if (!request.user) throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  return request.user.userId;
}

/**
 * Register device token
 */
export async function registerDeviceTokenController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const { token, platform, deviceId } = request.body;

    // Check if token already exists
    const existingToken = await prisma.deviceToken.findUnique({
      where: { token },
    });

    if (existingToken) {
      // Update if belongs to same user
      if (existingToken.userId === userId(request)) {
        await prisma.deviceToken.update({
          where: { token },
          data: {
            isActive: true,
            platform,
            deviceId,
            lastUsedAt: new Date(),
          },
        });
        sendSuccess(response, { message: "Device token updated" });
      } else {
        throw new AppError("Device token already registered to another user", {
          code: "TOKEN_ALREADY_REGISTERED",
          statusCode: 409,
        });
      }
    } else {
      // Create new token
      await prisma.deviceToken.create({
        data: {
          userId: userId(request),
          token,
          platform,
          deviceId,
          isActive: true,
          lastUsedAt: new Date(),
        },
      });
      sendSuccess(response, { message: "Device token registered" }, "Device token registered", 201);
    }
  } catch (error) {
    next(error);
  }
}

/**
 * List user's device tokens
 */
export async function listDeviceTokensController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const tokens = await prisma.deviceToken.findMany({
      where: {
        userId: userId(request),
      },
      orderBy: { lastUsedAt: "desc" },
    });

    sendSuccess(response, tokens);
  } catch (error) {
    next(error);
  }
}

/**
 * Delete device token
 */
export async function deleteDeviceTokenController(
  request: Request<{ tokenId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const token = await prisma.deviceToken.findUnique({
      where: { id: request.params.tokenId },
    });

    if (!token) {
      throw new AppError("Device token not found", { code: "TOKEN_NOT_FOUND", statusCode: 404 });
    }

    if (token.userId !== userId(request)) {
      throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
    }

    await prisma.deviceToken.delete({
      where: { id: request.params.tokenId },
    });

    sendSuccess(response, { message: "Device token deleted" });
  } catch (error) {
    next(error);
  }
}

/**
 * Send test push notification
 */
export async function sendTestPushNotificationController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const { token } = request.body;

    const result = await fcmService.sendPushNotification(
      token,
      "Test Notification",
      "This is a test notification from CropNest",
      { type: "TEST" },
    );

    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

/**
 * Subscribe to topic
 */
export async function subscribeToTopicController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const { token, topic } = request.body;

    const result = await fcmService.subscribeToTopic(token, topic);

    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

/**
 * Unsubscribe from topic
 */
export async function unsubscribeFromTopicController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const { token, topic } = request.body;

    const result = await fcmService.unsubscribeFromTopic(token, topic);

    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}
