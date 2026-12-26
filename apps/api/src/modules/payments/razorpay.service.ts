import Razorpay from "razorpay";
import crypto from "crypto";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { paymentRepository } from "./payment.repository";
import { PaymentStatus, PaymentType } from "@prisma/client";

/**
 * Razorpay Payment Service
 * Handles Razorpay integration for payment processing
 */

export interface CreateRazorpayOrderRequest {
  amount: number;
  currency?: string;
  receipt?: string;
  notes?: Record<string, string>;
}

export interface VerifyPaymentRequest {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export interface RefundRequest {
  amount?: number;
  notes?: Record<string, string>;
}

/**
 * Initialize Razorpay instance
 */
function getRazorpayInstance(): Razorpay {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new AppError("Razorpay credentials not configured", {
      code: "PAYMENT_PROVIDER_NOT_CONFIGURED",
      statusCode: 500,
    });
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

/**
 * Create Razorpay order
 */
export async function createRazorpayOrder(
  input: CreateRazorpayOrderRequest,
): Promise<{ orderId: string; amount: number; currency: string; keyId: string }> {
  const razorpay = getRazorpayInstance();

  const options = {
    amount: input.amount * 100, // Razorpay expects amount in paise
    currency: input.currency || "INR",
    receipt: input.receipt,
    notes: input.notes,
  };

  try {
    const order = await razorpay.orders.create(options);

    return {
      orderId: order.id,
      amount: order.amount / 100,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID!,
    };
  } catch (error) {
    console.error("Razorpay order creation failed:", error);
    throw new AppError("Failed to create Razorpay order", {
      code: "RAZORPAY_ORDER_CREATION_FAILED",
      statusCode: 500,
    });
  }
}

/**
 * Verify Razorpay payment signature
 */
export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
): boolean {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keySecret) {
    throw new AppError("Razorpay credentials not configured", {
      code: "PAYMENT_PROVIDER_NOT_CONFIGURED",
      statusCode: 500,
    });
  }

  const generatedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  return generatedSignature === razorpaySignature;
}

/**
 * Process Razorpay payment success
 */
export async function processRazorpayPaymentSuccess(
  userId: string,
  paymentId: string,
  razorpayPaymentId: string,
  razorpayOrderId: string,
): Promise<void> {
  const payment = await paymentRepository.findPaymentById(paymentId);

  if (!payment) {
    throw new AppError("Payment not found", { code: "PAYMENT_NOT_FOUND", statusCode: 404 });
  }

  if (payment.status !== "PENDING") {
    throw new AppError("Payment already processed", {
      code: "PAYMENT_ALREADY_PROCESSED",
      statusCode: 409,
    });
  }

  // Update payment with Razorpay details
  await prisma.payment.update({
    where: { id: paymentId },
    data: {
      providerPaymentId: razorpayPaymentId,
      metadata: {
        razorpayOrderId,
        razorpayPaymentId,
      },
      status: PaymentStatus.PROCESSING,
    },
  });

  // Update order status
  if (payment.orderId) {
    await prisma.order.update({
      where: { id: payment.orderId },
      data: { status: "CONFIRMED" },
    });
  }
}

/**
 * Process Razorpay payment failure
 */
export async function processRazorpayPaymentFailure(
  paymentId: string,
  razorpayPaymentId: string,
  razorpayOrderId: string,
  errorCode?: string,
  errorDescription?: string,
): Promise<void> {
  const payment = await paymentRepository.findPaymentById(paymentId);

  if (!payment) {
    throw new AppError("Payment not found", { code: "PAYMENT_NOT_FOUND", statusCode: 404 });
  }

  if (payment.status !== "PENDING") {
    throw new AppError("Payment already processed", {
      code: "PAYMENT_ALREADY_PROCESSED",
      statusCode: 409,
    });
  }

  // Update payment with failure details
  await prisma.payment.update({
    where: { id: paymentId },
    data: {
      providerPaymentId: razorpayPaymentId,
      metadata: {
        razorpayOrderId,
        razorpayPaymentId,
        errorCode,
        errorDescription,
      },
      status: PaymentStatus.FAILED,
    },
  });
}

/**
 * Create refund
 */
export async function createRefund(
  paymentId: string,
  input: RefundRequest,
): Promise<{ refundId: string; amount: number; status: string }> {
  const payment = await paymentRepository.findPaymentById(paymentId);

  if (!payment) {
    throw new AppError("Payment not found", { code: "PAYMENT_NOT_FOUND", statusCode: 404 });
  }

  if (payment.status !== "SUCCESS") {
    throw new AppError("Payment must be successful to refund", {
      code: "PAYMENT_NOT_ELIGIBLE_FOR_REFUND",
      statusCode: 409,
    });
  }

  if (!payment.providerPaymentId) {
    throw new AppError("No provider payment ID found", {
      code: "PAYMENT_PROVIDER_ID_MISSING",
      statusCode: 400,
    });
  }

  const razorpay = getRazorpayInstance();

  const options = {
    amount: input.amount ? input.amount * 100 : undefined, // Convert to paise
    notes: input.notes,
  };

  try {
    const refund = await razorpay.payments.refund(payment.providerPaymentId, options);

    // Update payment status
    if (refund.amount === payment.amount * 100) {
      await prisma.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.REFUNDED },
      });
    } else {
      await prisma.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.PARTIALLY_REFUNDED },
      });
    }

    return {
      refundId: refund.id,
      amount: refund.amount / 100,
      status: refund.status,
    };
  } catch (error) {
    console.error("Razorpay refund failed:", error);
    throw new AppError("Failed to create refund", {
      code: "REFUND_CREATION_FAILED",
      statusCode: 500,
    });
  }
}

/**
 * Get payment details from Razorpay
 */
export async function getRazorpayPaymentDetails(razorpayPaymentId: string): Promise<any> {
  const razorpay = getRazorpayInstance();

  try {
    return await razorpay.payments.fetch(razorpayPaymentId);
  } catch (error) {
    console.error("Failed to fetch Razorpay payment:", error);
    throw new AppError("Failed to fetch payment details", {
      code: "PAYMENT_FETCH_FAILED",
      statusCode: 500,
    });
  }
}

/**
 * Retry failed payment
 */
export async function retryPayment(paymentId: string): Promise<{
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
}> {
  const payment = await paymentRepository.findPaymentById(paymentId);

  if (!payment) {
    throw new AppError("Payment not found", { code: "PAYMENT_NOT_FOUND", statusCode: 404 });
  }

  if (payment.status !== "FAILED") {
    throw new AppError("Only failed payments can be retried", {
      code: "PAYMENT_NOT_ELIGIBLE_FOR_RETRY",
      statusCode: 409,
    });
  }

  // Reset payment to pending
  await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: PaymentStatus.PENDING,
      providerPaymentId: null,
      metadata: {},
    },
  });

  // Create new Razorpay order
  return createRazorpayOrder({
    amount: payment.amount.toNumber(),
    currency: payment.currency,
    receipt: payment.paymentNumber,
  });
}

export const razorpayService = {
  createRazorpayOrder,
  verifyRazorpaySignature,
  processRazorpayPaymentSuccess,
  processRazorpayPaymentFailure,
  createRefund,
  getRazorpayPaymentDetails,
  retryPayment,
};
