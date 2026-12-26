import type { NextFunction, Request, Response } from "express";
import type { UserQueryParams } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { userService } from "./user.service";

function userId(request: Request): string {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }

  return request.user.userId;
}

export async function listUsersController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await userService.listUsers(request.query as unknown as UserQueryParams);
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function getUserController(
  request: Request<{ userId: string }>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    void userId(request);
    const result = await userService.getUserForAdmin(request.params.userId);
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}
