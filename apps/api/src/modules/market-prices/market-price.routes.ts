import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { adminPermissionForAdminActorMiddleware } from "../../middleware/admin-permission.middleware";
import { validateQuery } from "../../middleware/validation.middleware";
import {
  latestMarketPriceQuerySchema,
  marketPriceHistoryQuerySchema,
  marketPriceQuerySchema,
} from "@scs/validation";
import {
  createMarketPriceController,
  deleteMarketPriceController,
  getLatestPriceController,
  getMarketPriceByIdController,
  getPriceHistoryController,
  listMarketPricesController,
  listMarketsController,
  updateMarketPriceController,
} from "./market-price.controller";

export const marketPriceRouter = Router();
marketPriceRouter.use(authMiddleware, adminPermissionForAdminActorMiddleware);

// Read endpoints accessible to all authenticated roles (Farmer, Buyer, Storage Owner, Transporter, Admin)
marketPriceRouter.get(
  "/latest",
  validateQuery(latestMarketPriceQuerySchema),
  getLatestPriceController,
);

marketPriceRouter.get(
  "/history",
  validateQuery(marketPriceHistoryQuerySchema),
  getPriceHistoryController,
);

marketPriceRouter.get("/markets", listMarketsController);

marketPriceRouter.get(
  "/",
  validateQuery(marketPriceQuerySchema),
  listMarketPricesController,
);

marketPriceRouter.get("/:id", getMarketPriceByIdController);

// Authenticated callers receive the explicit disabled-contract response; manual CRUD is retired.
marketPriceRouter.post("/", createMarketPriceController);
marketPriceRouter.patch("/:id", updateMarketPriceController);
marketPriceRouter.delete("/:id", deleteMarketPriceController);
