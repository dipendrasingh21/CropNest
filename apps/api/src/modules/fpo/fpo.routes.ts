import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { featureRestrictionMiddleware } from "../../middleware/feature-restriction.middleware";
import { adminPermissionMiddleware } from "../../middleware/admin-permission.middleware";
import { sensitiveAdminActionMiddleware } from "../../middleware/sensitive-admin-action.middleware";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../middleware/validation.middleware";
import {
  listAdminPayoutsController,
  listAdminOrganizationsController,
  listMembersController,
  listOrganizationsController,
  listPayoutsController,
  recordManualPayoutController,
  requestMembershipController,
  requestPayoutController,
  reviewMembershipController,
  reviewPayoutController,
  createAdminOrganizationController,
  updateAdminOrganizationVerificationController,
} from "./fpo.controller";

const fpoIdSchema = z.object({ fpoId: z.string().trim().min(1).max(64) }).strict();
const membershipParamsSchema = z
  .object({ membershipId: z.string().trim().min(1).max(64) })
  .strict();
const payoutParamsSchema = z.object({ payoutId: z.string().trim().min(1).max(64) }).strict();
const membershipReviewSchema = z.object({ status: z.enum(["APPROVED", "REJECTED"]) }).strict();
const payoutRequestSchema = z
  .object({
    memberUserId: z.string().trim().min(1).max(64),
    amount: z.coerce
      .number()
      .finite()
      .positive()
      .max(999999999999.99)
      .refine(
        (amount) => Number.isInteger(amount * 100),
        "Amount must have at most two decimal places",
      ),
    reason: z.string().trim().min(5).max(1000),
  })
  .strict();
const payoutReviewSchema = z
  .object({
    status: z.enum(["APPROVED", "REJECTED"]),
    reviewNote: z.string().trim().min(5).max(1000),
  })
  .strict();
const paidPayoutSchema = z.object({ paymentReference: z.string().trim().min(3).max(255) }).strict();
const adminPayoutQuerySchema = z
  .object({ status: z.enum(["PENDING", "APPROVED", "REJECTED", "PAID"]).optional() })
  .strict();
const adminFpoParamsSchema = z.object({ fpoId: z.string().trim().min(1).max(64) }).strict();
const adminFpoCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(255),
    managerUserId: z.string().trim().min(1).max(64),
    registrationNumber: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(32).optional(),
    email: z.string().trim().email().max(255).optional(),
    address: z.string().trim().max(500).optional(),
    village: z.string().trim().max(120).optional(),
    district: z.string().trim().max(120).optional(),
    state: z.string().trim().max(120).optional(),
    pincode: z.string().trim().max(20).optional(),
  })
  .strict();
const adminFpoVerificationSchema = z
  .object({
    verificationStatus: z.enum(["PENDING", "VERIFIED", "REJECTED"]),
  })
  .strict();

export const fpoRouter = Router();
fpoRouter.use(authMiddleware);
fpoRouter.get("/organizations", requireRole("FARMER", "FPO"), listOrganizationsController);
fpoRouter.post(
  "/memberships",
  requireRole("FARMER"),
  validateBody(fpoIdSchema),
  requestMembershipController,
);
fpoRouter.get("/members", requireRole("FPO"), listMembersController);
fpoRouter.patch(
  "/members/:membershipId",
  requireRole("FPO"),
  validateParams(membershipParamsSchema),
  validateBody(membershipReviewSchema),
  reviewMembershipController,
);
fpoRouter.get("/payouts", requireRole("FPO"), listPayoutsController);
fpoRouter.post(
  "/payouts",
  requireRole("FPO"),
  featureRestrictionMiddleware,
  validateBody(payoutRequestSchema),
  requestPayoutController,
);

export const adminFpoPayoutRouter = Router();
adminFpoPayoutRouter.use(
  authMiddleware,
  requireRole("ADMIN", "SUPER_ADMIN", "FINANCE_ANALYST"),
  adminPermissionMiddleware,
  sensitiveAdminActionMiddleware,
);
adminFpoPayoutRouter.get("/organizations", listAdminOrganizationsController);
adminFpoPayoutRouter.post(
  "/organizations",
  validateBody(adminFpoCreateSchema),
  createAdminOrganizationController,
);
adminFpoPayoutRouter.patch(
  "/organizations/:fpoId/verification",
  validateParams(adminFpoParamsSchema),
  validateBody(adminFpoVerificationSchema),
  updateAdminOrganizationVerificationController,
);
adminFpoPayoutRouter.get(
  "/payouts",
  validateQuery(adminPayoutQuerySchema),
  listAdminPayoutsController,
);
adminFpoPayoutRouter.patch(
  "/payouts/:payoutId/review",
  validateParams(payoutParamsSchema),
  validateBody(payoutReviewSchema),
  reviewPayoutController,
);
adminFpoPayoutRouter.patch(
  "/payouts/:payoutId/paid",
  validateParams(payoutParamsSchema),
  validateBody(paidPayoutSchema),
  recordManualPayoutController,
);
