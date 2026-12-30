import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { adminPermissionForAdminActorMiddleware } from "../../middleware/admin-permission.middleware";
import { validateBody, validateQuery } from "../../middleware/validation.middleware";
import {
  createDisputeSchema,
  disputeQuerySchema,
  updateDisputeStatusSchema,
} from "@scs/validation";
import {
  createDisputeController,
  getDisputeController,
  listDisputesController,
  updateDisputeStatusController,
} from "./dispute.controller";

export const disputeRouter = Router();

// All dispute endpoints require authentication
disputeRouter.use(authMiddleware, adminPermissionForAdminActorMiddleware);

// User endpoints: Create and list own/participating disputes
disputeRouter.post("/", validateBody(createDisputeSchema), createDisputeController);
disputeRouter.get("/", validateQuery(disputeQuerySchema), listDisputesController);
disputeRouter.get("/:id", getDisputeController);

// Admin endpoint: Update dispute status and resolution
disputeRouter.patch(
  "/:id/status",
  requireRole("ADMIN", "OPERATIONS_MANAGER"),
  validateBody(updateDisputeStatusSchema),
  updateDisputeStatusController,
);
