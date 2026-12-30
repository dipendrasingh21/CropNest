import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { adminPermissionForAdminActorMiddleware } from "../../middleware/admin-permission.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import { z } from "zod";
import {
  subscribeToDeviceController,
  unsubscribeFromDeviceController,
  publishCommandController,
  subscribeToAlertsController,
  getDeviceStatusController,
  sendDeviceConfigController,
  requestFirmwareUpdateController,
} from "./mqtt.controller";

// Command schema
const commandSchema = z.object({
  command: z.string().min(1),
  payload: z.record(z.any()),
});

// Config schema
const configSchema = z.object({
  config: z.record(z.any()),
});

// Firmware update schema
const firmwareUpdateSchema = z.object({
  firmwareVersion: z.string().min(1),
});

export const mqttRouter = Router();
mqttRouter.use(
  authMiddleware,
  requireRole("ADMIN", "STORAGE_OWNER"),
  adminPermissionForAdminActorMiddleware,
);

mqttRouter.post("/devices/:deviceId/subscribe", subscribeToDeviceController);
mqttRouter.post("/devices/:deviceId/unsubscribe", unsubscribeFromDeviceController);
mqttRouter.post(
  "/devices/:deviceId/command",
  validateBody(commandSchema),
  publishCommandController,
);
mqttRouter.post("/devices/:deviceId/alerts/subscribe", subscribeToAlertsController);
mqttRouter.get("/devices/:deviceId/status", getDeviceStatusController);
mqttRouter.post(
  "/devices/:deviceId/config",
  validateBody(configSchema),
  sendDeviceConfigController,
);
mqttRouter.post(
  "/devices/:deviceId/firmware-update",
  validateBody(firmwareUpdateSchema),
  requestFirmwareUpdateController,
);
