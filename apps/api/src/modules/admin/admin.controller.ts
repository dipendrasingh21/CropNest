import type { NextFunction, Request, Response } from "express";
import type { OrderStatus, PaymentStatus, TransportStatus } from "@prisma/client";
import type { AdminOrderQuery, AdminPaymentQuery, AdminTransportQuery } from "@scs/shared-types";
import { sendSuccess } from "../../common/response";
import { orderService } from "../orders/order.service";
import { paymentService } from "../payments/payment.service";
import { transportService } from "../transport/transport.service";

export async function listAdminOrdersController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await orderService.listAdminOrders(request.query as unknown as AdminOrderQuery),
    );
  } catch (error) {
    next(error);
  }
}
export async function getAdminOrderController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await orderService.getAdminOrder(request.params.orderId!));
  } catch (error) {
    next(error);
  }
}
export async function updateAdminOrderStatusController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await orderService.changeAdminOrderStatus(
        request.params.orderId!,
        request.body.status as OrderStatus,
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function resolveAdminOrderReportController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await orderService.resolveAdminOrderReport(
        request.params.orderId!,
        request.body.decision,
        request.body.notes,
        request.user!,
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function listAdminPaymentsController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await paymentService.listAdminPayments(request.query as unknown as AdminPaymentQuery),
    );
  } catch (error) {
    next(error);
  }
}
export async function getAdminPaymentController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await paymentService.getAdminPayment(request.params.paymentId!));
  } catch (error) {
    next(error);
  }
}
export async function updateAdminPaymentStatusController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await paymentService.updateAdminPaymentStatus(
        request.params.paymentId!,
        request.body.status as PaymentStatus,
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function listAdminTransportsController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await transportService.listAdminTransports(request.query as unknown as AdminTransportQuery),
    );
  } catch (error) {
    next(error);
  }
}
export async function getAdminTransportController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await transportService.getAdminTransport(request.params.transportId!));
  } catch (error) {
    next(error);
  }
}
export async function updateAdminTransportStatusController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await transportService.updateAdminTransportStatus(
        request.params.transportId!,
        request.body.status as TransportStatus,
      ),
    );
  } catch (error) {
    next(error);
  }
}
