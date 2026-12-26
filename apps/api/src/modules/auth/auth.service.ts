import type {
  LoginRequest,
  LoginResponseDto,
  LogoutResponseDto,
  PublicUserDto,
  RefreshResponseDto,
  RefreshTokenRequest,
  RegisterRequest,
} from "@scs/shared-types";
import { AppError } from "../../common/errors/app-error";
import { signAccessToken } from "../../common/utils/jwt";
import { verifyPassword } from "../../common/utils/password";
import { createRefreshToken, getRefreshTokenExpiresAt } from "../../common/utils/refresh-token";
import { sha256 } from "../../common/utils/token";
import {
  refreshSessionRepository,
  RefreshSessionRotationConflict,
} from "./refresh-session.repository";
import { userService } from "../users/user.service";

class AuthService {
  async register(input: RegisterRequest, createdAtIp?: string): Promise<PublicUserDto> {
    return userService.createUser(input, createdAtIp);
  }

  async login(input: LoginRequest): Promise<LoginResponseDto> {
    const email = input.email?.trim().toLowerCase();
    const phone = input.phone?.trim();
    const user = await userService.findUserForAuthentication({
      email,
      phone,
      password: input.password,
    });
    const passwordMatches = await verifyPassword(input.password, user?.passwordHash ?? null);

    if (!user || !passwordMatches) {
      throw new AppError("Invalid email, phone, or password", {
        code: "INVALID_CREDENTIALS",
        statusCode: 401,
      });
    }

    userService.ensureAccountActive(user);
    const publicUser = await userService.recordLogin(user.id);
    const refreshToken = createRefreshToken();
    await refreshSessionRepository.create({
      userId: publicUser.id,
      tokenHash: sha256(refreshToken),
      expiresAt: getRefreshTokenExpiresAt(),
    });

    return {
      user: publicUser,
      accessToken: signAccessToken({ sub: publicUser.id, role: publicUser.role }),
      tokenType: "Bearer",
      refreshToken,
    };
  }

  async refresh(input: RefreshTokenRequest): Promise<RefreshResponseDto> {
    const now = new Date();
    const session = await refreshSessionRepository.findByTokenHash(sha256(input.refreshToken));

    if (!session || session.revokedAt || session.expiresAt <= now) {
      throw this.invalidRefreshTokenError();
    }

    try {
      try {
        userService.ensureAccountActive(session.user);
      } catch {
        throw this.invalidRefreshTokenError();
      }

      const refreshToken = createRefreshToken();
      await refreshSessionRepository.rotate(
        session.id,
        session.userId,
        sha256(refreshToken),
        getRefreshTokenExpiresAt(now),
        now,
      );
      return {
        accessToken: signAccessToken({ sub: session.user.id, role: session.user.role }),
        tokenType: "Bearer",
        refreshToken,
      };
    } catch (error) {
      if (error instanceof RefreshSessionRotationConflict) {
        throw this.invalidRefreshTokenError();
      }

      throw error;
    }
  }

  async logout(input: RefreshTokenRequest): Promise<LogoutResponseDto> {
    const session = await refreshSessionRepository.findByTokenHash(sha256(input.refreshToken));

    if (!session || session.expiresAt <= new Date()) {
      throw this.invalidRefreshTokenError();
    }

    if (!session.revokedAt) {
      await refreshSessionRepository.revokeByTokenHash(sha256(input.refreshToken), new Date());
    }

    return { loggedOut: true };
  }

  private invalidRefreshTokenError(): AppError {
    return new AppError("Invalid refresh token", {
      code: "INVALID_REFRESH_TOKEN",
      statusCode: 401,
    });
  }
}

export const authService = new AuthService();
