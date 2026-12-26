import { Router } from "express";
import { cartItemCreateSchema, cartItemUpdateSchema } from "@scs/validation";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import {
  addCartItemController,
  checkoutCartController,
  clearCartController,
  getCartController,
  removeCartItemController,
  updateCartItemController,
} from "./cart.controller";

export const cartRouter = Router();
cartRouter.use(authMiddleware, requireRole("BUYER", "FPO"));
cartRouter.get("/", getCartController);
cartRouter.post("/items", validateBody(cartItemCreateSchema), addCartItemController);
cartRouter.patch("/items/:itemId", validateBody(cartItemUpdateSchema), updateCartItemController);
cartRouter.delete("/items/:itemId", removeCartItemController);
cartRouter.delete("/", clearCartController);
cartRouter.post("/checkout", checkoutCartController);
