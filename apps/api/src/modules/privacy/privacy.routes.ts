import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { adminPermissionMiddleware } from "../../middleware/admin-permission.middleware";
import { sensitiveAdminActionMiddleware } from "../../middleware/sensitive-admin-action.middleware";
import { validateBody, validateParams } from "../../middleware/validation.middleware";
import {
  acceptConsentController,
  approveDataRequestController,
  createTermsVersionController,
  executeDataRequestController,
  getPersonalDataSummaryController,
  listCurrentTermsController,
  listAdminDataRequestsController,
  listDataRequestsController,
  submitDataRequestController,
  withdrawConsentController,
} from "./privacy.controller";

const consentTypeSchema = z.enum([
  "TERMS_OF_SERVICE",
  "PRIVACY_POLICY",
  "MARKETING_COMMUNICATIONS",
  "DATA_PROCESSING",
]);

export const privacyRouter = Router();
privacyRouter.get("/terms", listCurrentTermsController);
privacyRouter.use(authMiddleware);
privacyRouter.get("/me", getPersonalDataSummaryController);
privacyRouter.post(
  "/consents",
  validateBody(
    z
      .object({
        termsVersionId: z.string().trim().min(1).max(64),
        consentType: consentTypeSchema,
        deviceMetadata: z.record(z.unknown()).default({}),
      })
      .strict(),
  ),
  acceptConsentController,
);
privacyRouter.post(
  "/consents/withdraw",
  validateBody(z.object({ consentType: consentTypeSchema }).strict()),
  withdrawConsentController,
);
privacyRouter.post(
  "/data-requests",
  validateBody(
    z
      .object({
        requestType: z.enum(["ACCESS", "CORRECTION", "ERASURE"]),
        details: z.record(z.unknown()).optional(),
      })
      .strict(),
  ),
  submitDataRequestController,
);
privacyRouter.get("/data-requests", listDataRequestsController);

export const privacyAdminRouter = Router();
privacyAdminRouter.use(
  authMiddleware,
  requireRole("SUPER_ADMIN"),
  adminPermissionMiddleware,
  sensitiveAdminActionMiddleware,
);
const requestParamsSchema = z.object({ requestId: z.string().trim().min(1).max(64) }).strict();
privacyAdminRouter.get("/data-requests", listAdminDataRequestsController);
privacyAdminRouter.post(
  "/data-requests/:requestId/approve",
  validateParams(requestParamsSchema),
  approveDataRequestController,
);
privacyAdminRouter.post(
  "/data-requests/:requestId/execute",
  validateParams(requestParamsSchema),
  executeDataRequestController,
);
privacyAdminRouter.post(
  "/terms-versions",
  validateBody(
    z
      .object({
        version: z.string().trim().min(1).max(64),
        type: consentTypeSchema,
        contentUrl: z.string().url().max(2048),
        auditReason: z.string().trim().min(10).max(1000),
      })
      .strict(),
  ),
  createTermsVersionController,
);
