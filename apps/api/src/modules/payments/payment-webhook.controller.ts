import type { NextFunction, Request, Response } from "express";
import { createHmac } from "node:crypto";
import { razorpayService } from "./razorpay.service";
import { sendSuccess } from "../../common/response";
import { AppError } from "../../common/errors";

/**
 * Verify Razorpay webhook signature
 */
function verifyWebhookSignature(
  body: string | Buffer,
  signature: string,
): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!webhookSecret) {
    throw new AppError("Webhook secret not configured", {
      code: "WEBHOOK_SECRET_NOT_CONFIGURED",
      statusCode: 500,
    });
  }

  const expectedSignature = createHmac("sha256", webhookSecret)
    .update(body)
    .digest("hex");

  return expectedSignature === signature;
}

function webhookBody(request: Request): Buffer {
  if (Buffer.isBuffer(request.body)) return request.body;
  return Buffer.from(JSON.stringify(request.body));
}

function webhookEvent(request: Request): any {
  const body = webhookBody(request);
  return JSON.parse(body.toString("utf8"));
}

/**
 * Handle Razorpay payment captured webhook
 */
export async function handlePaymentCapturedWebhook(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const signature = request.headers["x-razorpay-signature"] as string;
    const body = webhookBody(request);

    // Verify webhook signature
    if (!verifyWebhookSignature(body, signature)) {
      throw new AppError("Invalid webhook signature", {
        code: "INVALID_WEBHOOK_SIGNATURE",
        statusCode: 401,
      });
    }

    const event = webhookEvent(request);
    const payload = event.payload;

    if (event.event === "payment.captured") {
      const payment = payload.payment.entity;
      const { notes } = payment;

      // Extract payment ID from notes
      const paymentId = notes?.paymentId;

      if (!paymentId) {
        throw new AppError("Payment ID not found in notes", {
          code: "PAYMENT_ID_MISSING",
          statusCode: 400,
        });
      }

      // Process payment success
      await razorpayService.processRazorpayPaymentSuccess(
        notes.userId || "",
        paymentId,
        payment.id,
        payment.order_id,
        { amountPaise: payment.amount, currency: payment.currency },
      );

      sendSuccess(response, { message: "Payment captured successfully" });
    } else {
      sendSuccess(response, { message: "Webhook received" });
    }
  } catch (error) {
    next(error);
  }
}

/**
 * Handle Razorpay payment failed webhook
 */
export async function handlePaymentFailedWebhook(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const signature = request.headers["x-razorpay-signature"] as string;
    const body = webhookBody(request);

    // Verify webhook signature
    if (!verifyWebhookSignature(body, signature)) {
      throw new AppError("Invalid webhook signature", {
        code: "INVALID_WEBHOOK_SIGNATURE",
        statusCode: 401,
      });
    }

    const event = webhookEvent(request);
    const payload = event.payload;

    if (event.event === "payment.failed") {
      const payment = payload.payment.entity;
      const { notes, error_code, error_description } = payment;

      // Extract payment ID from notes
      const paymentId = notes?.paymentId;

      if (!paymentId) {
        throw new AppError("Payment ID not found in notes", {
          code: "PAYMENT_ID_MISSING",
          statusCode: 400,
        });
      }

      // Process payment failure
      await razorpayService.processRazorpayPaymentFailure(
        paymentId,
        payment.id,
        payment.order_id,
        error_code,
        error_description,
      );

      sendSuccess(response, { message: "Payment failure processed" });
    } else {
      sendSuccess(response, { message: "Webhook received" });
    }
  } catch (error) {
    next(error);
  }
}

/**
 * Handle Razorpay refund processed webhook
 */
export async function handleRefundProcessedWebhook(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const signature = request.headers["x-razorpay-signature"] as string;
    const body = webhookBody(request);

    // Verify webhook signature
    if (!verifyWebhookSignature(body, signature)) {
      throw new AppError("Invalid webhook signature", {
        code: "INVALID_WEBHOOK_SIGNATURE",
        statusCode: 401,
      });
    }

    const event = webhookEvent(request);

    if (event.event === "refund.processed") {
      const refund = event.payload.refund.entity;
      const { notes } = refund;

      // Log refund processed
      console.log("Refund processed:", refund.id, notes);

      sendSuccess(response, { message: "Refund processed successfully" });
    } else {
      sendSuccess(response, { message: "Webhook received" });
    }
  } catch (error) {
    next(error);
  }
}

/**
 * Generic webhook handler for all Razorpay events
 */
export async function handleRazorpayWebhook(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const signature = request.headers["x-razorpay-signature"] as string;
    const body = webhookBody(request);

    // Verify webhook signature
    if (!verifyWebhookSignature(body, signature)) {
      throw new AppError("Invalid webhook signature", {
        code: "INVALID_WEBHOOK_SIGNATURE",
        statusCode: 401,
      });
    }

    const event = webhookEvent(request);
    console.log("Razorpay webhook received:", event.event);

    // Handle different event types
    switch (event.event) {
      case "payment.captured":
        await handlePaymentCapturedWebhook(request, response, next);
        break;
      case "payment.failed":
        await handlePaymentFailedWebhook(request, response, next);
        break;
      case "refund.processed":
        await handleRefundProcessedWebhook(request, response, next);
        break;
      default:
        console.log("Unhandled Razorpay event:", event.event);
        sendSuccess(response, { message: "Webhook received" });
    }
  } catch (error) {
    next(error);
  }
}
