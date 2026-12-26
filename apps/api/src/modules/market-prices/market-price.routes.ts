import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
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

// Read endpoints accessible to all authenticated roles (Farmer, Buyer, Storage Owner, Transporter, Admin)
marketPriceRouter.get(
  "/latest",
  authMiddleware,
  validateQuery(latestMarketPriceQuerySchema),
  getLatestPriceController,
);

marketPriceRouter.get(
  "/history",
  authMiddleware,
  validateQuery(marketPriceHistoryQuerySchema),
  getPriceHistoryController,
);

marketPriceRouter.get("/markets", authMiddleware, listMarketsController);

marketPriceRouter.get(
  "/",
  authMiddleware,
  validateQuery(marketPriceQuerySchema),
  listMarketPricesController,
);

marketPriceRouter.get("/:id", authMiddleware, getMarketPriceByIdController);

// Authenticated callers receive the explicit disabled-contract response; manual CRUD is retired.
marketPriceRouter.post("/", authMiddleware, createMarketPriceController);
marketPriceRouter.patch("/:id", authMiddleware, updateMarketPriceController);
marketPriceRouter.delete("/:id", authMiddleware, deleteMarketPriceController);
