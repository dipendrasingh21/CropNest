import { Router } from "express";
import {
  transportRateCardCreateSchema,
  transportRateCardParamsSchema,
  transportRateCardQuerySchema,
  transportRateCardUpdateSchema,
} from "@scs/validation";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { adminPermissionMiddleware } from "../../middleware/admin-permission.middleware";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../middleware/validation.middleware";
import {
  createTransportRateCardController,
  listTransportRateCardsController,
  updateTransportRateCardController,
} from "./rate-card.controller";

export const transportRateCardAdminRouter = Router();
transportRateCardAdminRouter.use(authMiddleware, requireRole("ADMIN"), adminPermissionMiddleware);
transportRateCardAdminRouter.post(
  "/",
  validateBody(transportRateCardCreateSchema),
  createTransportRateCardController,
);
transportRateCardAdminRouter.get(
  "/",
  validateQuery(transportRateCardQuerySchema),
  listTransportRateCardsController,
);
transportRateCardAdminRouter.patch(
  "/:id",
  validateParams(transportRateCardParamsSchema),
  validateBody(transportRateCardUpdateSchema),
  updateTransportRateCardController,
);
