import type { NextFunction, Request, Response } from "express";
import type {
  AuthMeResponseDto,
  LoginRequest,
  RefreshTokenRequest,
  RegisterRequest,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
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
        permissions: await authService.getPermissions(user.userId, user.role),
      } satisfies AuthMeResponseDto,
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
    const loginResponse = await authService.login(request.body, request.ip);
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

export async function switchRoleController(
  request: Request<
    unknown,
    unknown,
    { refreshToken: string; role: import("@scs/shared-types").UserRole; scopeKey?: string }
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!request.user) {
      throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
    }
    sendSuccess(
      response,
      await authService.switchRole(request.body, request.user.userId),
      "Active role switched",
    );
  } catch (error) {
    next(error);
  }
}

export async function listRolesController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!request.user) {
      throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
    }
    sendSuccess(response, await authService.listRoles(request.user.userId));
  } catch (error) {
    next(error);
  }
}
