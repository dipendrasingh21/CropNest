import Razorpay from "razorpay";
import crypto from "crypto";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { env } from "../../config/env";
import { paymentRepository } from "./payment.repository";
import { PaymentStatus, Prisma } from "@prisma/client";
import { custodyService } from "./custody.service";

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
  const amountPaise = Math.round(input.amount * 100);
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
    throw new AppError("Payment amount must be a positive INR amount", {
      code: "PAYMENT_AMOUNT_INVALID",
      statusCode: 422,
    });
  }
  const razorpay = getRazorpayInstance();

  const options = {
    amount: amountPaise,
    currency: input.currency || "INR",
    receipt: input.receipt,
    notes: input.notes,
  };

  try {
    const order = await razorpay.orders.create(options);

    return {
      orderId: order.id,
      amount: Number(order.amount) / 100,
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

export async function createRazorpayOrderForPayment(
  userId: string,
  paymentId: string,
): Promise<{ orderId: string; amount: number; currency: string; keyId: string }> {
  const payment = await paymentRepository.findBuyerPayment(userId, paymentId);
  if (!payment) {
    throw new AppError("Payment not found", { code: "PAYMENT_NOT_FOUND", statusCode: 404 });
  }
  if (payment.status !== "PENDING" || payment.providerOrderId) {
    throw new AppError("Payment already has an active provider order", {
      code: "PAYMENT_PROVIDER_ORDER_EXISTS",
      statusCode: 409,
    });
  }

  const order = await createRazorpayOrder({
    amount: payment.amount.toNumber(),
    currency: payment.currency,
    receipt: payment.paymentNumber,
    notes: { paymentId, userId },
  });
  const stored = await prisma.payment.updateMany({
    where: { id: paymentId, userId, status: "PENDING", providerOrderId: null },
    data: { provider: "RAZORPAY", providerOrderId: order.orderId },
  });
  if (stored.count !== 1) {
    throw new AppError("Payment state changed while creating provider order", {
      code: "PAYMENT_STATE_CONFLICT",
      statusCode: 409,
    });
  }
  return order;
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

  const generated = Buffer.from(generatedSignature, "hex");
  const supplied = Buffer.from(razorpaySignature, "hex");
  return generated.length === supplied.length && crypto.timingSafeEqual(generated, supplied);
}

/**
 * Process Razorpay payment success
 */
export async function processRazorpayPaymentSuccess(
  userId: string,
  paymentId: string,
  razorpayPaymentId: string,
  razorpayOrderId: string,
  providerDetails: { amountPaise: number; currency: string },
): Promise<void> {
  const payment = await paymentRepository.findPaymentById(paymentId);

  if (!payment) {
    throw new AppError("Payment not found", { code: "PAYMENT_NOT_FOUND", statusCode: 404 });
  }

  if (
    payment.userId !== userId ||
    !payment.providerOrderId ||
    payment.providerOrderId !== razorpayOrderId ||
    providerDetails.amountPaise !== Math.round(payment.amount.toNumber() * 100) ||
    providerDetails.currency !== payment.currency
  ) {
    throw new AppError("Payment does not match the authenticated order", {
      code: "PAYMENT_ORDER_MISMATCH",
      statusCode: 403,
    });
  }

  if (payment.status === "SUCCESS" && payment.providerPaymentId === razorpayPaymentId) {
    return;
  }
  if (payment.status !== "PENDING") {
    throw new AppError("Payment already processed", {
      code: "PAYMENT_ALREADY_PROCESSED",
      statusCode: 409,
    });
  }

  await prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({
      where: { id: paymentId, userId, status: "PENDING", providerOrderId: razorpayOrderId },
      data: {
        providerPaymentId: razorpayPaymentId,
        metadata: { razorpayOrderId, razorpayPaymentId },
        status: PaymentStatus.SUCCESS,
      },
    });
    if (updated.count !== 1) {
      throw new AppError("Payment state changed before capture could be recorded", {
        code: "PAYMENT_STATE_CONFLICT",
        statusCode: 409,
      });
    }

    if (payment.orderId) {
      const order = await tx.order.update({
        where: { id: payment.orderId },
        data: { status: "CONFIRMED" },
      });
      if (env.escrowLedgerMode === "internal") {
        await tx.escrowAccount.upsert({
          where: { orderId: order.id },
          create: {
            orderId: order.id,
            totalAmount: order.totalAmount,
            heldAmount: order.totalAmount,
            holdReceiptNumber: `HOLD-${payment.paymentNumber}`,
            holdIssuedAt: new Date(),
            status: "HELD",
          },
          update: {},
        });
      }
    }
  });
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
  if (!payment.providerOrderId || payment.providerOrderId !== razorpayOrderId) {
    throw new AppError("Payment does not match the provider order", {
      code: "PAYMENT_ORDER_MISMATCH",
      statusCode: 409,
    });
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
  userId: string,
  paymentId: string,
  input: RefundRequest,
): Promise<{ refundId: string; amount: number; status: string }> {
  const payment = await paymentRepository.findBuyerPayment(userId, paymentId);

  if (!payment) {
    throw new AppError("Payment not found", { code: "PAYMENT_NOT_FOUND", statusCode: 404 });
  }

  if (!["SUCCESS", "PARTIALLY_REFUNDED"].includes(payment.status)) {
    throw new AppError("Payment must be successful to refund", {
      code: "PAYMENT_NOT_ELIGIBLE_FOR_REFUND",
      statusCode: 409,
    });
  }
  const previouslyRefunded = payment.refundedAmount.toNumber();
  const remainingPaymentAmount = payment.amount.toNumber() - previouslyRefunded;
  if (
    input.amount !== undefined &&
    (!Number.isFinite(input.amount) ||
      input.amount <= 0 ||
      Math.round(input.amount * 100) > Math.round(remainingPaymentAmount * 100))
  ) {
    throw new AppError("Refund amount must be positive and no greater than the payment", {
      code: "REFUND_AMOUNT_INVALID",
      statusCode: 422,
    });
  }
  const escrow = payment.orderId
    ? await prisma.escrowAccount.findUnique({ where: { orderId: payment.orderId } })
    : null;
  if (escrow && !["RELEASED", "PARTIALLY_REFUNDED"].includes(escrow.status)) {
    throw new AppError("Funds are held or frozen in escrow and cannot be refunded yet", {
      code: "ESCROW_HOLD_ACTIVE",
      statusCode: 409,
    });
  }
  if (
    escrow &&
    input.amount !== undefined &&
    Math.round(input.amount * 100) >
      Math.round((escrow.totalAmount.toNumber() - escrow.refundedAmount.toNumber()) * 100)
  ) {
    throw new AppError("Refund amount exceeds the remaining escrow balance", {
      code: "REFUND_AMOUNT_INVALID",
      statusCode: 422,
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
    amount: Math.round((input.amount ?? remainingPaymentAmount) * 100),
    notes: input.notes,
  };

  let refund: { id: string; amount?: number; status: string };
  try {
    refund = await razorpay.payments.refund(payment.providerPaymentId, options);
  } catch (error) {
    console.error("Razorpay refund failed:", error);
    throw new AppError("Failed to create refund", {
      code: "REFUND_CREATION_FAILED",
      statusCode: 500,
    });
  }

  if (escrow && payment.orderId && payment.order?.buyerId && refund.amount) {
    await custodyService.recordRefund(payment.orderId, payment.order.buyerId, refund.amount / 100);
  }

  const fullyRefunded =
    refund.amount !== undefined &&
    refund.amount + previouslyRefunded * 100 >= Math.round(payment.amount.toNumber() * 100);
  const newRefundedAmount = new Prisma.Decimal(previouslyRefunded + (refund.amount ?? 0) / 100);
  await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: fullyRefunded ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED,
      refundedAmount: newRefundedAmount,
    },
  });

  return {
    refundId: refund.id,
    amount: (refund.amount ?? 0) / 100,
    status: refund.status,
  };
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
export async function retryPayment(
  userId: string,
  paymentId: string,
): Promise<{
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
}> {
  const payment = await paymentRepository.findBuyerPayment(userId, paymentId);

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
  const reset = await prisma.payment.updateMany({
    where: { id: paymentId, userId, status: "FAILED" },
    data: {
      status: PaymentStatus.PENDING,
      providerOrderId: null,
      providerPaymentId: null,
      metadata: {},
    },
  });
  if (reset.count !== 1) {
    throw new AppError("Payment state changed and cannot be retried", {
      code: "PAYMENT_STATE_CONFLICT",
      statusCode: 409,
    });
  }

  // Create new Razorpay order
  const order = await createRazorpayOrder({
    amount: payment.amount.toNumber(),
    currency: payment.currency,
    receipt: payment.paymentNumber,
    notes: { paymentId, userId },
  });
  const stored = await prisma.payment.updateMany({
    where: { id: paymentId, userId, status: "PENDING", providerOrderId: null },
    data: { provider: "RAZORPAY", providerOrderId: order.orderId },
  });
  if (stored.count !== 1) {
    throw new AppError("Payment state changed while creating retry order", {
      code: "PAYMENT_STATE_CONFLICT",
      statusCode: 409,
    });
  }
  return order;
}

export const razorpayService = {
  createRazorpayOrder,
  createRazorpayOrderForPayment,
  verifyRazorpaySignature,
  processRazorpayPaymentSuccess,
  processRazorpayPaymentFailure,
  createRefund,
  getRazorpayPaymentDetails,
  retryPayment,
};
