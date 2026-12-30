import type {
  AuthPermission,
  LoginRequest,
  LoginResponseDto,
  LogoutResponseDto,
  PublicUserDto,
  RefreshResponseDto,
  RefreshTokenRequest,
  RegisterRequest,
  UserRole,
} from "@scs/shared-types";
import { normalizePhoneNumber } from "@scs/validation";
import { AppError } from "../../common/errors/app-error";
import { signAccessToken } from "../../common/utils/jwt";
import { verifyPassword } from "../../common/utils/password";
import { createRefreshToken, getRefreshTokenExpiresAt } from "../../common/utils/refresh-token";
import { sha256 } from "../../common/utils/token";
import { loginAttemptTracker } from "./login-attempts.service";
import { getEffectiveAdminPermissions } from "./permissions.service";
import { verifyTurnstileToken } from "./turnstile.service";
import {
  refreshSessionRepository,
  RefreshSessionRotationConflict,
} from "./refresh-session.repository";
import { userService } from "../users/user.service";
import { prisma } from "../../lib/prisma";

class AuthService {
  async register(input: RegisterRequest, createdAtIp?: string): Promise<PublicUserDto> {
    return userService.createUser(input, createdAtIp);
  }

  async listRoles(userId: string) {
    const now = new Date();
    return prisma.userRoleAssignment.findMany({
      where: {
        userId,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      select: { role: true, scopeKey: true, isPrimary: true },
      orderBy: [{ isPrimary: "desc" }, { role: "asc" }, { scopeKey: "asc" }],
    });
  }

  async login(input: LoginRequest, remoteIp?: string): Promise<LoginResponseDto> {
    const rawIdentifier = input.identifier ?? input.email ?? input.phone ?? "";
    const attemptKey = this.loginAttemptKey(rawIdentifier, remoteIp);
    if ((await loginAttemptTracker.failedCount(attemptKey)) >= 3) {
      if (!input.captchaToken) {
        throw new AppError("CAPTCHA verification is required", {
          code: "CAPTCHA_REQUIRED",
          statusCode: 403,
        });
      }
      if (!(await verifyTurnstileToken(input.captchaToken, remoteIp))) {
        throw new AppError("CAPTCHA verification failed", {
          code: "CAPTCHA_INVALID",
          statusCode: 403,
        });
      }
    }

    const email = input.email?.trim().toLowerCase();
    const phone = input.phone ? normalizePhoneNumber(input.phone) : undefined;
    const user = await userService.findUserForAuthentication({
      identifier: input.identifier,
      email,
      phone,
      password: input.password,
    });
    const passwordMatches = await verifyPassword(input.password, user?.passwordHash ?? null);

    if (!user || !passwordMatches) {
      await loginAttemptTracker.recordFailure(attemptKey);
      throw new AppError("Invalid identifier or password", {
        code: "INVALID_CREDENTIALS",
        statusCode: 401,
      });
    }

    await loginAttemptTracker.clear(attemptKey);
    userService.ensureAccountActive(user);
    const publicUser = await userService.recordLogin(user.id);
    const role = publicUser.role;
    const permissions = await this.getPermissions(publicUser.id, role);
    const refreshToken = createRefreshToken();
    await refreshSessionRepository.create({
      userId: publicUser.id,
      role,
      scopeKey: "GLOBAL",
      tokenHash: sha256(refreshToken),
      expiresAt: getRefreshTokenExpiresAt(),
    });

    return {
      user: publicUser,
      role,
      permissions,
      accessToken: signAccessToken({ sub: publicUser.id, role, scopeKey: "GLOBAL" }),
      tokenType: "Bearer",
      refreshToken,
    };
  }

  async getPermissions(userId: string, role: UserRole): Promise<AuthPermission[]> {
    return getEffectiveAdminPermissions(userId, role);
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

      const role = session.role ?? session.user.role;
      const scopeKey = session.scopeKey || "GLOBAL";
      const roleAssignment = await prisma.userRoleAssignment.findFirst({
        where: {
          userId: session.userId,
          role,
          scopeKey,
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        select: { id: true },
      });
      if (!roleAssignment) {
        throw this.invalidRefreshTokenError();
      }

      const refreshToken = createRefreshToken();
      await refreshSessionRepository.rotate(
        session.id,
        session.userId,
        sha256(refreshToken),
        getRefreshTokenExpiresAt(now),
        now,
        role,
        scopeKey,
      );
      return {
        accessToken: signAccessToken({ sub: session.user.id, role, scopeKey }),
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

  async switchRole(
    input: { refreshToken: string; role: UserRole; scopeKey?: string },
    userId: string,
  ): Promise<RefreshResponseDto> {
    const now = new Date();
    const session = await refreshSessionRepository.findByTokenHash(sha256(input.refreshToken));
    if (
      !session ||
      session.userId !== userId ||
      session.revokedAt ||
      session.expiresAt <= now
    ) {
      throw this.invalidRefreshTokenError();
    }

    userService.ensureAccountActive(session.user);
    const scopeKey = input.scopeKey?.trim() || "GLOBAL";
    const assignment = await prisma.userRoleAssignment.findFirst({
      where: {
        userId,
        role: input.role,
        scopeKey,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      select: { id: true },
    });
    if (!assignment) {
      throw new AppError("Role or scope is not assigned to this account", {
        code: "ROLE_NOT_ASSIGNED",
        statusCode: 403,
      });
    }

    const refreshToken = createRefreshToken();
    await refreshSessionRepository.rotate(
      session.id,
      userId,
      sha256(refreshToken),
      getRefreshTokenExpiresAt(now),
      now,
      input.role,
      scopeKey,
    );
    return {
      accessToken: signAccessToken({ sub: userId, role: input.role, scopeKey }),
      tokenType: "Bearer",
      refreshToken,
    };
  }

  private invalidRefreshTokenError(): AppError {
    return new AppError("Invalid refresh token", {
      code: "INVALID_REFRESH_TOKEN",
      statusCode: 401,
    });
  }

  private loginAttemptKey(identifier: string, remoteIp?: string): string {
    const trimmed = identifier.trim();
    const normalizedPhone = normalizePhoneNumber(trimmed);
    const normalizedIdentifier = trimmed.includes("@")
      ? trimmed.toLowerCase()
      : /^\+?\d{10,15}$/.test(normalizedPhone)
        ? normalizedPhone
        : /^CN-\d{6,}$/i.test(trimmed)
          ? trimmed.toUpperCase()
          : trimmed.toLowerCase();
    return `scs:auth:login-attempts:${sha256(`${remoteIp ?? "unknown"}\0${normalizedIdentifier}`)}`;
  }
}

export const authService = new AuthService();
