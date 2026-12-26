import { Router } from "express";
import { loginSchema, refreshTokenSchema, registerSchema } from "@scs/validation";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import {
  loginController,
  logoutController,
  meController,
  rbacStatusController,
  refreshController,
  registerController,
} from "./auth.controller";

export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), registerController);
authRouter.post("/login", validateBody(loginSchema), loginController);
authRouter.post("/refresh", validateBody(refreshTokenSchema), refreshController);
authRouter.post("/logout", validateBody(refreshTokenSchema), logoutController);
authRouter.get("/me", authMiddleware, meController);
authRouter.get("/rbac/farmer", authMiddleware, requireRole("FARMER"), rbacStatusController);
authRouter.get("/rbac/admin", authMiddleware, requireRole("ADMIN"), rbacStatusController);
authRouter.get(
  "/rbac/shared",
  authMiddleware,
  requireRole("FARMER", "ADMIN"),
  rbacStatusController,
);
