import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import {
  transportAssignSchema,
  transportCreateSchema,
  transportEstimationSchema,
  transportManualCostSchema,
  transportStatusSchema,
} from "@scs/validation";
import {
  assignTransportController,
  createTransportController,
  getTransportController,
  listTransportController,
  updateTransportStatusController,
} from "./transport.controller";
import {
  estimateTransportCostController,
  validateManualTransportCostController,
} from "./transport-estimation.controller";

export const buyerTransportRouter = Router();
buyerTransportRouter.use(authMiddleware, requireRole("BUYER", "FPO"));
buyerTransportRouter.post(
  "/transports",
  validateBody(transportCreateSchema),
  createTransportController,
);
buyerTransportRouter.get("/transports", listTransportController);
buyerTransportRouter.get("/transports/:transportId", getTransportController);
buyerTransportRouter.post(
  "/transports/estimate-cost",
  validateBody(transportEstimationSchema),
  estimateTransportCostController,
);
buyerTransportRouter.post(
  "/transports/validate-manual-cost",
  validateBody(transportManualCostSchema),
  validateManualTransportCostController,
);

export const farmerTransportRouter = Router();
farmerTransportRouter.use(authMiddleware, requireRole("FARMER"));
farmerTransportRouter.get("/transports", listTransportController);
farmerTransportRouter.get("/transports/:transportId", getTransportController);
farmerTransportRouter.patch(
  "/transports/:transportId/assign",
  validateBody(transportAssignSchema),
  assignTransportController,
);

export const transporterRouter = Router();
transporterRouter.use(authMiddleware, requireRole("TRANSPORTER"));
transporterRouter.get("/transports", listTransportController);
transporterRouter.get("/transports/:transportId", getTransportController);
transporterRouter.patch(
  "/transports/:transportId/status",
  validateBody(transportStatusSchema),
  updateTransportStatusController,
);
