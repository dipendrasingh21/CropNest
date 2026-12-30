import { Router } from "express";
import { z } from "zod";
import { loginSchema, refreshTokenSchema, registerSchema } from "@scs/validation";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import {
  adminPermissionForAdminActorMiddleware,
  adminPermissionMiddleware,
} from "../../middleware/admin-permission.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import {
  loginController,
  listRolesController,
  logoutController,
  meController,
  rbacStatusController,
  refreshController,
  registerController,
  switchRoleController,
} from "./auth.controller";

export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), registerController);
authRouter.post("/login", validateBody(loginSchema), loginController);
authRouter.post("/refresh", validateBody(refreshTokenSchema), refreshController);
authRouter.post("/logout", validateBody(refreshTokenSchema), logoutController);
authRouter.post(
  "/switch-role",
  authMiddleware,
  validateBody(
    z
      .object({
        refreshToken: z.string().min(1).max(512),
        role: z.enum([
          "FARMER",
          "BUYER",
          "STORAGE_OWNER",
          "TRANSPORTER",
          "FPO",
          "ADMIN",
          "SUPER_ADMIN",
          "OPERATIONS_MANAGER",
          "LOGISTICS_LEAD",
          "FINANCE_ANALYST",
          "VERIFICATION_OFFICER",
          "COLD_CHAIN_MONITOR",
          "SUPPORT_ADMIN",
        ]),
        scopeKey: z.string().trim().min(1).max(128).optional(),
      })
      .strict(),
  ),
  switchRoleController,
);
authRouter.get("/me", authMiddleware, meController);
authRouter.get("/roles", authMiddleware, listRolesController);
authRouter.get("/rbac/farmer", authMiddleware, requireRole("FARMER"), rbacStatusController);
authRouter.get(
  "/rbac/admin",
  authMiddleware,
  requireRole("ADMIN"),
  adminPermissionMiddleware,
  rbacStatusController,
);
authRouter.get(
  "/rbac/shared",
  authMiddleware,
  requireRole("FARMER", "ADMIN"),
  adminPermissionForAdminActorMiddleware,
  rbacStatusController,
);
