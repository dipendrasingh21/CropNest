import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import { orderCreateFromOfferSchema, orderStatusSchema } from "@scs/validation";
import {
  createOrderController,
  getBuyerOrderController,
  getFarmerOrderController,
  listBuyerOrdersController,
  listFarmerOrdersController,
  updateFarmerOrderStatusController,
} from "./order.controller";

export const buyerOrderRouter = Router();
buyerOrderRouter.use(authMiddleware, requireRole("BUYER", "FPO"));
buyerOrderRouter.post("/orders", validateBody(orderCreateFromOfferSchema), createOrderController);
buyerOrderRouter.get("/orders", listBuyerOrdersController);
buyerOrderRouter.get("/orders/:orderId", getBuyerOrderController);

export const farmerOrderRouter = Router();
farmerOrderRouter.use(authMiddleware, requireRole("FARMER"));
farmerOrderRouter.get("/orders", listFarmerOrdersController);
farmerOrderRouter.get("/orders/:orderId", getFarmerOrderController);
farmerOrderRouter.patch(
  "/orders/:orderId/status",
  validateBody(orderStatusSchema),
  updateFarmerOrderStatusController,
);
