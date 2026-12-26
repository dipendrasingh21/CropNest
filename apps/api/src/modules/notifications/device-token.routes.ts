import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import { z } from "zod";
import {
  registerDeviceTokenController,
  listDeviceTokensController,
  deleteDeviceTokenController,
  sendTestPushNotificationController,
  subscribeToTopicController,
  unsubscribeFromTopicController,
} from "./device-token.controller";

// Device token schema
const deviceTokenSchema = z.object({
  token: z.string().min(1),
  platform: z.enum(["ANDROID", "IOS", "WEB"]),
  deviceId: z.string().optional(),
});

// Topic subscription schema
const topicSubscriptionSchema = z.object({
  token: z.string().min(1),
  topic: z.string().min(1),
});

export const deviceTokenRouter = Router();
deviceTokenRouter.use(authMiddleware);

deviceTokenRouter.post(
  "/device-tokens",
  validateBody(deviceTokenSchema),
  registerDeviceTokenController,
);
deviceTokenRouter.get("/device-tokens", listDeviceTokensController);
deviceTokenRouter.delete("/device-tokens/:tokenId", deleteDeviceTokenController);
deviceTokenRouter.post(
  "/device-tokens/test",
  validateBody(z.object({ token: z.string().min(1) })),
  sendTestPushNotificationController,
);
deviceTokenRouter.post(
  "/device-tokens/subscribe",
  validateBody(topicSubscriptionSchema),
  subscribeToTopicController,
);
deviceTokenRouter.post(
  "/device-tokens/unsubscribe",
  validateBody(topicSubscriptionSchema),
  unsubscribeFromTopicController,
);
