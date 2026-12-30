import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { adminPermissionForAdminActorMiddleware } from "../../middleware/admin-permission.middleware";
import { validateBody, validateQuery } from "../../middleware/validation.middleware";
import { createReviewSchema, reviewQuerySchema, updateReviewSchema } from "@scs/validation";
import {
  createReviewController,
  deleteReviewController,
  getReviewController,
  listFacilityReviewsController,
  listMyReviewsController,
  updateReviewController,
} from "./review.controller";

export const reviewRouter = Router();

// Public: Get reviews for a specific facility
reviewRouter.get(
  "/facility/:facilityId",
  validateQuery(reviewQuerySchema),
  listFacilityReviewsController,
);

// Authenticated: Get reviews written by the logged-in user
reviewRouter.get("/my", authMiddleware, validateQuery(reviewQuerySchema), listMyReviewsController);

// Public: Get a single review by ID
reviewRouter.get("/:id", getReviewController);

// Authenticated: Create a review for an eligible facility
reviewRouter.post("/", authMiddleware, validateBody(createReviewSchema), createReviewController);

// Authenticated: Update own review
reviewRouter.patch(
  "/:id",
  authMiddleware,
  adminPermissionForAdminActorMiddleware,
  validateBody(updateReviewSchema),
  updateReviewController,
);

// Authenticated: Delete review (author or admin)
reviewRouter.delete(
  "/:id",
  authMiddleware,
  adminPermissionForAdminActorMiddleware,
  deleteReviewController,
);
