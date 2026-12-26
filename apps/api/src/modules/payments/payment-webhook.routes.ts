import { Router } from "express";
import { handleRazorpayWebhook } from "./payment-webhook.controller";

export const paymentWebhookRouter = Router();

// Razorpay webhook endpoint (no authentication required)
paymentWebhookRouter.post("/razorpay", handleRazorpayWebhook);
