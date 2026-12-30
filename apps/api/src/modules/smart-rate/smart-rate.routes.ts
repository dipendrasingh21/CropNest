import { Router } from "express";
import { smartRateAnalyzeSchema } from "@scs/validation";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import { analyzeSmartRateController } from "./smart-rate.controller";

export const smartRateAnalysisRouter = Router();
smartRateAnalysisRouter.use(authMiddleware, requireRole("FARMER", "FPO"));
smartRateAnalysisRouter.post(
  "/analyze",
  validateBody(smartRateAnalyzeSchema),
  analyzeSmartRateController,
);
