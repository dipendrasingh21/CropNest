import type { NextFunction, Request, Response } from "express";
import type {
  LatestMarketPriceQuery,
  MarketPriceHistoryQuery,
  MarketPriceQueryParams,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { marketPriceService } from "./market-price.service";

function authenticatedUser(request: Request) {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user;
}

export async function createMarketPriceController(
  _request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    throw new AppError(
      "Manual market price creation is disabled. Market prices are now sourced from AGMARKNET government API.",
      { code: "MANUAL_MARKET_PRICE_DISABLED", statusCode: 403 },
    );
  } catch (error) {
    next(error);
  }
}

export async function updateMarketPriceController(
  _request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    throw new AppError(
      "Manual market price updates are disabled. Market prices are now sourced from AGMARKNET government API.",
      { code: "MANUAL_MARKET_PRICE_DISABLED", statusCode: 403 },
    );
  } catch (error) {
    next(error);
  }
}

export async function deleteMarketPriceController(
  _request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    throw new AppError(
      "Manual market price deletion is disabled. Market prices are now sourced from AGMARKNET government API.",
      { code: "MANUAL_MARKET_PRICE_DISABLED", statusCode: 403 },
    );
  } catch (error) {
    next(error);
  }
}

export async function getLatestPriceController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    authenticatedUser(request);
    const result = await marketPriceService.getLatestPrice(
      request.query as unknown as LatestMarketPriceQuery,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function getPriceHistoryController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    authenticatedUser(request);
    const result = await marketPriceService.getPriceHistory(
      request.query as unknown as MarketPriceHistoryQuery,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function listMarketPricesController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    authenticatedUser(request);
    const result = await marketPriceService.listMarketPrices(
      request.query as unknown as MarketPriceQueryParams,
    );
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function getMarketPriceByIdController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    authenticatedUser(request);
    const result = await marketPriceService.getMarketPriceById(request.params.id as string);
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function listMarketsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    authenticatedUser(request);
    const { state, district } = request.query as { state?: string; district?: string };
    const result = await marketPriceService.listMarkets(state, district);
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}
