import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { adminPermissionForAdminActorMiddleware } from "../../middleware/admin-permission.middleware";
import { validateBody, validateQuery } from "../../middleware/validation.middleware";
import {
  alertQuerySchema,
  globalTelemetryQuerySchema,
  ingestTelemetrySchema,
  latestTelemetryQuerySchema,
  registerDeviceSchema,
  telemetryQuerySchema,
  updateAlertStatusSchema,
} from "@scs/validation";
import {
  getAlertController,
  getDeviceController,
  getLatestTelemetryController,
  getLatestTelemetryGlobalController,
  getTelemetryController,
  getTelemetryHistoryController,
  ingestTelemetryController,
  listAlertsController,
  listDevicesController,
  registerDeviceController,
  resolveAlertController,
  updateAlertStatusController,
} from "./iot.controller";

export const iotRouter = Router();
iotRouter.use(authMiddleware, adminPermissionForAdminActorMiddleware);

// Devices
iotRouter.post(
  "/devices",
  validateBody(registerDeviceSchema),
  registerDeviceController,
);

iotRouter.get("/devices", listDevicesController);

iotRouter.get("/devices/:id", getDeviceController);

// Telemetry Ingestion
iotRouter.post(
  "/telemetry",
  validateBody(ingestTelemetrySchema),
  ingestTelemetryController,
);

// Telemetry Retrieval
iotRouter.get(
  "/telemetry/latest",
  validateQuery(latestTelemetryQuerySchema),
  getLatestTelemetryGlobalController,
);

iotRouter.get(
  "/telemetry",
  validateQuery(globalTelemetryQuerySchema),
  getTelemetryController,
);

iotRouter.get("/devices/:id/latest", getLatestTelemetryController);

iotRouter.get(
  "/devices/:id/telemetry",
  validateQuery(telemetryQuerySchema),
  getTelemetryHistoryController,
);

// Cold-Chain Threshold Alerts
iotRouter.get("/alerts", validateQuery(alertQuerySchema), listAlertsController);

iotRouter.get("/alerts/:id", getAlertController);

iotRouter.patch("/alerts/:id/resolve", resolveAlertController);

iotRouter.patch(
  "/alerts/:id/status",
  validateBody(updateAlertStatusSchema),
  updateAlertStatusController,
);
