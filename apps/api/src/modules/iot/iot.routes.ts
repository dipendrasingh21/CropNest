import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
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

// Devices
iotRouter.post(
  "/devices",
  authMiddleware,
  validateBody(registerDeviceSchema),
  registerDeviceController,
);

iotRouter.get("/devices", authMiddleware, listDevicesController);

iotRouter.get("/devices/:id", authMiddleware, getDeviceController);

// Telemetry Ingestion
iotRouter.post(
  "/telemetry",
  authMiddleware,
  validateBody(ingestTelemetrySchema),
  ingestTelemetryController,
);

// Telemetry Retrieval
iotRouter.get(
  "/telemetry/latest",
  authMiddleware,
  validateQuery(latestTelemetryQuerySchema),
  getLatestTelemetryGlobalController,
);

iotRouter.get(
  "/telemetry",
  authMiddleware,
  validateQuery(globalTelemetryQuerySchema),
  getTelemetryController,
);

iotRouter.get("/devices/:id/latest", authMiddleware, getLatestTelemetryController);

iotRouter.get(
  "/devices/:id/telemetry",
  authMiddleware,
  validateQuery(telemetryQuerySchema),
  getTelemetryHistoryController,
);

// Cold-Chain Threshold Alerts
iotRouter.get("/alerts", authMiddleware, validateQuery(alertQuerySchema), listAlertsController);

iotRouter.get("/alerts/:id", authMiddleware, getAlertController);

iotRouter.patch("/alerts/:id/resolve", authMiddleware, resolveAlertController);

iotRouter.patch(
  "/alerts/:id/status",
  authMiddleware,
  validateBody(updateAlertStatusSchema),
  updateAlertStatusController,
);
