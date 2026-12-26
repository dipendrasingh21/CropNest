import { Router } from "express";
import { z } from "zod";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import { paymentCreateSchema, paymentStatusSchema } from "@scs/validation";
import {
  createPaymentController,
  getBuyerPaymentController,
  getFarmerPaymentController,
  listBuyerPaymentsController,
  listFarmerPaymentsController,
  updatePaymentStatusController,
  createRazorpayOrderController,
  verifyRazorpayPaymentController,
  createRefundController,
  retryPaymentController,
} from "./payment.controller";

export const buyerPaymentRouter = Router();
buyerPaymentRouter.use(authMiddleware, requireRole("BUYER", "FPO"));
buyerPaymentRouter.post("/payments", validateBody(paymentCreateSchema), createPaymentController);
buyerPaymentRouter.get("/payments", listBuyerPaymentsController);
buyerPaymentRouter.get("/payments/:paymentId", getBuyerPaymentController);
buyerPaymentRouter.post("/payments/:paymentId/razorpay-order", createRazorpayOrderController);
buyerPaymentRouter.post("/payments/:paymentId/verify", verifyRazorpayPaymentController);
buyerPaymentRouter.post(
  "/payments/:paymentId/refund",
  validateBody(
    z
      .object({
        amount: z.number().positive().optional(),
        notes: z.record(z.string()).optional(),
      })
      .strict(),
  ),
  createRefundController,
);
buyerPaymentRouter.post("/payments/:paymentId/retry", retryPaymentController);

export const farmerPaymentRouter = Router();
farmerPaymentRouter.use(authMiddleware, requireRole("FARMER"));
farmerPaymentRouter.get("/payments", listFarmerPaymentsController);
farmerPaymentRouter.get("/payments/:paymentId", getFarmerPaymentController);
farmerPaymentRouter.patch(
  "/payments/:paymentId/status",
  validateBody(paymentStatusSchema),
  updatePaymentStatusController,
);
