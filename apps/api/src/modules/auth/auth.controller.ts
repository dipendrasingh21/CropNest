import type { NextFunction, Request, Response } from "express";
import type { LoginRequest, RefreshTokenRequest, RegisterRequest } from "@scs/shared-types";
import { sendSuccess } from "../../common/response";
import { authService } from "./auth.service";

export async function meController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = request.user;

    if (!user) {
      throw new Error("Missing authenticated user");
    }

    sendSuccess(
      response,
      {
        userId: user.userId,
        role: user.role,
      },
      "Authenticated user context",
    );
  } catch (error) {
    next(error);
  }
}

export async function rbacStatusController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = request.user;

    if (!user) {
      throw new Error("Missing authenticated user");
    }

    sendSuccess(
      response,
      {
        authorized: true,
        role: user.role,
      },
      "Role authorization successful",
    );
  } catch (error) {
    next(error);
  }
}

export async function registerController(
  request: Request<unknown, unknown, RegisterRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await authService.register(request.body, request.ip);
    sendSuccess(response, user, "Registration successful", 201);
  } catch (error) {
    next(error);
  }
}

export async function loginController(
  request: Request<unknown, unknown, LoginRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const loginResponse = await authService.login(request.body);
    sendSuccess(response, loginResponse, "Login successful");
  } catch (error) {
    next(error);
  }
}

export async function refreshController(
  request: Request<unknown, unknown, RefreshTokenRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshResponse = await authService.refresh(request.body);
    sendSuccess(response, refreshResponse, "Token refreshed");
  } catch (error) {
    next(error);
  }
}

export async function logoutController(
  request: Request<unknown, unknown, RefreshTokenRequest>,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const logoutResponse = await authService.logout(request.body);
    sendSuccess(response, logoutResponse, "Logout successful");
  } catch (error) {
    next(error);
  }
}
