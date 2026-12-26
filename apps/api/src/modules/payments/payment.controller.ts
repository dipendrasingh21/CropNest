import type { NextFunction, Request, Response } from "express";
import type { CreatePaymentRequest } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { paymentService } from "./payment.service";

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
