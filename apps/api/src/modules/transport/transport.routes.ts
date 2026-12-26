import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { featureRestrictionMiddleware } from "../../middleware/feature-restriction.middleware";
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
  issueDispatchPassController,
  confirmEPODController,
} from "./transport.controller";
import {
  estimateTransportCostController,
  validateManualTransportCostController,
} from "./transport-estimation.controller";

export const buyerTransportRouter = Router();
buyerTransportRouter.use(authMiddleware, requireRole("BUYER", "FPO"));
buyerTransportRouter.post(
  "/transports",
  featureRestrictionMiddleware,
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
buyerTransportRouter.post(
  "/transports/:transportId/epod",
  validateBody(
    z
      .object({
        confirmationMethod: z.enum(["QR", "OTP"]),
        confirmationCode: z.string().trim().min(6).max(64),
        grossWeightKg: z.number().positive(),
        tareWeightKg: z.number().nonnegative(),
        moisturePercentage: z.number().nonnegative().optional(),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        imageUrl: z.string().url().max(2048).optional(),
        weighSlipUrl: z.string().url().max(2048).optional(),
      })
      .strict(),
  ),
  confirmEPODController,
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
transporterRouter.post(
  "/transports/:transportId/dispatch-pass",
  validateBody(
    z
      .object({
        grossWeightKg: z.number().positive(),
        tareWeightKg: z.number().nonnegative(),
        moisturePercentage: z.number().nonnegative().optional(),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        imageUrl: z.string().url().max(2048).optional(),
        weighSlipUrl: z.string().url().max(2048).optional(),
        partialAdvancePercentage: z.number().min(0).max(100).optional(),
      })
      .strict(),
  ),
  issueDispatchPassController,
);
