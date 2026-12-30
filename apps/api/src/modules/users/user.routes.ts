import { Router } from "express";
import { z } from "zod";
import { userListQuerySchema } from "@scs/validation";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { adminPermissionMiddleware } from "../../middleware/admin-permission.middleware";
import { validateBody, validateQuery } from "../../middleware/validation.middleware";
import { getUserController, listUsersController } from "./user.controller";
import { submitUserAppealController } from "../admin/admin-users-moderation.controller";

export const userRouter = Router();

userRouter.use(authMiddleware);
userRouter.post(
  "/me/appeal",
  validateBody(z.object({ text: z.string().trim().min(10).max(2000) }).strict()),
  submitUserAppealController,
);
userRouter.use(requireRole("ADMIN"));
userRouter.use(adminPermissionMiddleware);

userRouter.get("/", validateQuery(userListQuerySchema), listUsersController);
userRouter.get("/:userId", getUserController);
