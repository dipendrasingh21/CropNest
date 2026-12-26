import type { NextFunction, Request, Response } from "express";
import type { CreatePaymentRequest } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { paymentService } from "./payment.service";
import { razorpayService } from "./razorpay.service";
import { paymentRepository } from "./payment.repository";

function userId(request: Request): string {
  if (!request.user) throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  return request.user.userId;
}
export async function createPaymentController(
  request: Request<Record<string, never>, unknown, CreatePaymentRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await paymentService.createPayment(userId(request), request.body),
      "Payment created",
      201,
    );
  } catch (error) {
    next(error);
  }
}
export async function listBuyerPaymentsController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await paymentService.listBuyerPayments(userId(request)));
  } catch (error) {
    next(error);
  }
}
export async function getBuyerPaymentController(
  request: Request<{ paymentId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await paymentService.getBuyerPayment(userId(request), request.params.paymentId),
    );
  } catch (error) {
    next(error);
  }
}
export async function listFarmerPaymentsController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await paymentService.listFarmerPayments(userId(request)));
  } catch (error) {
    next(error);
  }
}
export async function getFarmerPaymentController(
  request: Request<{ paymentId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await paymentService.getFarmerPayment(userId(request), request.params.paymentId),
    );
  } catch (error) {
    next(error);
  }
}
export async function updatePaymentStatusController(
  request: Request<
    { paymentId: string },
    unknown,
    { status: "PROCESSING" | "SUCCESS" | "FAILED" | "REFUNDED" | "PARTIALLY_REFUNDED" }
  >,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await paymentService.updatePaymentStatus(
        userId(request),
        request.params.paymentId,
        request.body.status,
      ),
    );
  } catch (error) {
    next(error);
  }
}

/**
 * Create Razorpay order for payment
 */
export async function createRazorpayOrderController(
  request: Request<{ paymentId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const paymentId = request.params.paymentId;
    const razorpayOrder = await razorpayService.createRazorpayOrderForPayment(
      userId(request),
      paymentId,
    );

    sendSuccess(response, razorpayOrder, "Razorpay order created");
  } catch (error) {
    next(error);
  }
}

/**
 * Verify Razorpay payment
 */
export async function verifyRazorpayPaymentController(
  request: Request<
    { paymentId: string },
    unknown,
    {
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    }
  >,
  response: Response,
  next: NextFunction,
) {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = request.body;
    const paymentId = request.params.paymentId;

    // Verify signature
    const isValid = razorpayService.verifyRazorpaySignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    );

    if (!isValid) {
      throw new AppError("Invalid payment signature", {
        code: "INVALID_PAYMENT_SIGNATURE",
        statusCode: 400,
      });
    }

    const payment = await paymentService.getBuyerPayment(userId(request), paymentId);
    if (!payment) {
      throw new AppError("Payment not found", { code: "PAYMENT_NOT_FOUND", statusCode: 404 });
    }
    const persistedPayment = await paymentRepository.findBuyerPayment(
      userId(request),
      paymentId,
    );
    if (persistedPayment?.providerOrderId !== razorpayOrderId) {
      throw new AppError("Razorpay order does not belong to this payment", {
        code: "PAYMENT_ORDER_MISMATCH",
        statusCode: 409,
      });
    }
    const providerPayment = await razorpayService.getRazorpayPaymentDetails(razorpayPaymentId);
    if (
      providerPayment.order_id !== razorpayOrderId ||
      providerPayment.status !== "captured" ||
      providerPayment.amount !== Math.round(Number(payment.amount) * 100) ||
      providerPayment.currency !== payment.currency
    ) {
      throw new AppError("Provider payment details do not match the order", {
        code: "PAYMENT_PROVIDER_DETAILS_MISMATCH",
        statusCode: 409,
      });
    }

    // Process payment success
    await razorpayService.processRazorpayPaymentSuccess(
      userId(request),
      paymentId,
      razorpayPaymentId,
      razorpayOrderId,
      { amountPaise: providerPayment.amount, currency: providerPayment.currency },
    );

    sendSuccess(response, { verified: true }, "Payment verified successfully");
  } catch (error) {
    next(error);
  }
}

/**
 * Create refund
 */
export async function createRefundController(
  request: Request<
    { paymentId: string },
    unknown,
    { amount?: number; notes?: Record<string, string> }
  >,
  response: Response,
  next: NextFunction,
) {
  try {
    const refund = await razorpayService.createRefund(
      userId(request),
      request.params.paymentId,
      request.body,
    );
    sendSuccess(response, refund, "Refund created successfully");
  } catch (error) {
    next(error);
  }
}

/**
 * Retry failed payment
 */
export async function retryPaymentController(
  request: Request<{ paymentId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    const razorpayOrder = await razorpayService.retryPayment(
      userId(request),
      request.params.paymentId,
    );
    sendSuccess(response, razorpayOrder, "Payment retry initiated");
  } catch (error) {
    next(error);
  }
}
