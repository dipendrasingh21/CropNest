import type { NextFunction, Request, Response } from "express";
import type { CreateOrderFromOfferRequest } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { orderService } from "./order.service";

function userId(request: Request): string {
  if (!request.user) throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  return request.user.userId;
}

export async function createOrderController(
  request: Request<Record<string, never>, unknown, CreateOrderFromOfferRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await orderService.createFromOffer(userId(request), request.body),
      "Order created",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function listBuyerOrdersController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await orderService.listBuyerOrders(
        userId(request),
        Number(request.query.page),
        Number(request.query.pageSize),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function getBuyerOrderController(
  request: Request<{ orderId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await orderService.getBuyerOrder(userId(request), request.params.orderId),
    );
  } catch (error) {
    next(error);
  }
}

export async function listFarmerOrdersController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await orderService.listFarmerOrders(
        userId(request),
        Number(request.query.page),
        Number(request.query.pageSize),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function getFarmerOrderController(
  request: Request<{ orderId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await orderService.getFarmerOrder(userId(request), request.params.orderId),
    );
  } catch (error) {
    next(error);
  }
}

export async function updateFarmerOrderStatusController(
  request: Request<
    { orderId: string },
    unknown,
    { status: "CONFIRMED" | "PROCESSING" | "COMPLETED" | "CANCELLED" }
  >,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await orderService.changeFarmerOrderStatus(
        userId(request),
        request.params.orderId,
        request.body.status,
      ),
    );
  } catch (error) {
    next(error);
  }
}
