import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { cartService } from "./cart.service";

function userId(request: Request) {
  if (!request.user) throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  return request.user.userId;
}

export async function getCartController(request: Request, response: Response, next: NextFunction) {
  try {
    sendSuccess(response, await cartService.get(userId(request)));
  } catch (error) {
    next(error);
  }
}
export async function addCartItemController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await cartService.add(userId(request), request.body.listingId, request.body.quantityKg),
      "Item added",
      201,
    );
  } catch (error) {
    next(error);
  }
}
export async function updateCartItemController(
  request: Request<{ itemId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await cartService.update(userId(request), request.params.itemId, request.body.quantityKg),
    );
  } catch (error) {
    next(error);
  }
}
export async function removeCartItemController(
  request: Request<{ itemId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await cartService.remove(userId(request), request.params.itemId));
  } catch (error) {
    next(error);
  }
}
export async function clearCartController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await cartService.clear(userId(request)));
  } catch (error) {
    next(error);
  }
}
export async function checkoutCartController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await cartService.checkout(userId(request)), "Order created", 201);
  } catch (error) {
    next(error);
  }
}
