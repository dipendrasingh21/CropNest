jest.mock("../src/config/redis", () => ({
  redisConfig: { isConfigured: false, client: null },
}));

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    adminPermissionAssignment: { findMany: jest.fn() },
    userRoleAssignment: { findFirst: jest.fn() },
  },
}));

jest.mock("../src/modules/users/user.service", () => ({
  userService: {
    findUserForAuthentication: jest.fn(),
    ensureAccountActive: jest.fn(),
    recordLogin: jest.fn(),
  },
}));

jest.mock("../src/modules/auth/refresh-session.repository", () => ({
  refreshSessionRepository: {
    create: jest.fn(),
    findByTokenHash: jest.fn(),
    rotate: jest.fn(),
    revokeByTokenHash: jest.fn(),
  },
  RefreshSessionRotationConflict: class extends Error {},
}));

jest.mock("../src/common/utils/password", () => ({
  verifyPassword: jest.fn(),
}));

jest.mock("../src/common/utils/jwt", () => ({
  signAccessToken: jest.fn(() => "access-token"),
}));

jest.mock("../src/common/utils/refresh-token", () => ({
  createRefreshToken: jest.fn(() => "refresh-token"),
  getRefreshTokenExpiresAt: jest.fn(() => new Date("2030-01-01T00:00:00.000Z")),
}));

jest.mock("../src/modules/auth/turnstile.service", () => ({
  verifyTurnstileToken: jest.fn(),
}));

import type { PublicUserDto } from "@scs/shared-types";
import type { Request, Response } from "express";
import { loginSchema } from "@scs/validation";
import { verifyPassword } from "../src/common/utils/password";
import { prisma } from "../src/lib/prisma";
import { meController } from "../src/modules/auth/auth.controller";
import { authService } from "../src/modules/auth/auth.service";
import {
  refreshSessionRepository,
  RefreshSessionRotationConflict,
} from "../src/modules/auth/refresh-session.repository";
import { verifyTurnstileToken } from "../src/modules/auth/turnstile.service";
import { userService } from "../src/modules/users/user.service";

const mockVerifyPassword = verifyPassword as jest.MockedFunction<typeof verifyPassword>;
const mockVerifyTurnstile = verifyTurnstileToken as jest.MockedFunction<
  typeof verifyTurnstileToken
>;
const mockUserService = userService as jest.Mocked<typeof userService>;
const mockFindPermissions = prisma.adminPermissionAssignment.findMany as jest.Mock;
const mockFindRoleAssignment = prisma.userRoleAssignment.findFirst as jest.Mock;
const mockRefreshSessions = refreshSessionRepository as jest.Mocked<
  typeof refreshSessionRepository
>;

const adminUser = {
  id: "admin-1",
  phone: null,
  email: "admin@example.test",
  username: "admin_user",
  loginId: "CN-000001",
  name: "Platform Admin",
  role: "ADMIN",
  status: "ACTIVE",
  verificationStatus: "VERIFIED",
  avatarUrl: null,
  createdAt: new Date("2024-01-01T00:00:00.000Z"),
  updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  lastLoginAt: null,
  passwordHash: "password-hash",
} as const;

const publicAdminUser: PublicUserDto = {
  id: adminUser.id,
  phone: adminUser.phone,
  email: adminUser.email,
  username: adminUser.username,
  loginId: adminUser.loginId,
  name: adminUser.name,
  role: adminUser.role,
  status: adminUser.status,
  verificationStatus: adminUser.verificationStatus,
  avatarUrl: adminUser.avatarUrl,
  createdAt: adminUser.createdAt,
  updatedAt: adminUser.updatedAt,
  lastLoginAt: adminUser.lastLoginAt,
};

describe("login authentication contract", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUserService.findUserForAuthentication.mockResolvedValue(null);
    mockUserService.recordLogin.mockResolvedValue(publicAdminUser);
    mockUserService.ensureAccountActive.mockImplementation(() => undefined);
    mockVerifyPassword.mockResolvedValue(false);
    mockVerifyTurnstile.mockResolvedValue(true);
    mockFindPermissions.mockResolvedValue([]);
    mockFindRoleAssignment.mockResolvedValue({ id: "role-assignment-1" });
    mockRefreshSessions.findByTokenHash.mockResolvedValue(null);
    mockRefreshSessions.rotate.mockResolvedValue();
    mockRefreshSessions.revokeByTokenHash.mockResolvedValue(true);
  });

  it("accepts identifier, legacy email, and legacy phone request bodies", () => {
    expect(loginSchema.safeParse({ identifier: "farmer_user", password: "pass" }).success).toBe(
      true,
    );
    expect(loginSchema.safeParse({ email: "farmer@example.test", password: "pass" }).success).toBe(
      true,
    );
    expect(loginSchema.safeParse({ phone: "+919876543210", password: "pass" }).success).toBe(true);
    expect(
      loginSchema.safeParse({
        identifier: "farmer_user",
        email: "farmer@example.test",
        password: "pass",
      }).success,
    ).toBe(false);
    expect(loginSchema.safeParse({ identifier: "", password: "pass" }).success).toBe(false);
    expect(loginSchema.safeParse({ identifier: "farmer", password: "" }).success).toBe(false);
  });

  it("uses the same credential error for an unknown account and a wrong password", async () => {
    mockUserService.findUserForAuthentication.mockResolvedValue(null);
    const unknownAccount = authService.login(
      { identifier: "missing-user", password: "wrong" },
      "192.0.2.10",
    );
    await expect(unknownAccount).rejects.toMatchObject({
      message: "Invalid identifier or password",
      code: "INVALID_CREDENTIALS",
    });

    mockUserService.findUserForAuthentication.mockResolvedValue(
      adminUser as typeof adminUser & PublicUserDto,
    );
    const wrongPassword = authService.login(
      { identifier: "admin@example.test", password: "wrong" },
      "192.0.2.10",
    );
    await expect(wrongPassword).rejects.toMatchObject({
      message: "Invalid identifier or password",
      code: "INVALID_CREDENTIALS",
    });
  });

  it("requires a verified Turnstile token after three failed attempts", async () => {
    const input = { identifier: "captcha-user", password: "wrong" };
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await expect(authService.login(input, "192.0.2.11")).rejects.toMatchObject({
        code: "INVALID_CREDENTIALS",
      });
    }

    await expect(authService.login(input, "192.0.2.11")).rejects.toMatchObject({
      code: "CAPTCHA_REQUIRED",
    });
    expect(mockVerifyTurnstile).not.toHaveBeenCalled();

    mockVerifyTurnstile.mockResolvedValue(false);
    await expect(
      authService.login({ ...input, captchaToken: "invalid-token" }, "192.0.2.11"),
    ).rejects.toMatchObject({ code: "CAPTCHA_INVALID" });
    expect(mockVerifyTurnstile).toHaveBeenCalledWith("invalid-token", "192.0.2.11");
  });

  it("returns role and effective permissions in the login response", async () => {
    const input = { identifier: "admin_user_after_captcha", password: "correct" };
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await expect(authService.login(input, "192.0.2.13")).rejects.toMatchObject({
        code: "INVALID_CREDENTIALS",
      });
    }

    mockUserService.findUserForAuthentication.mockResolvedValue(
      adminUser as typeof adminUser & PublicUserDto,
    );
    mockUserService.recordLogin.mockResolvedValue(publicAdminUser);
    mockVerifyPassword.mockResolvedValue(true);
    mockFindPermissions.mockResolvedValue([{ permission: "PAYOUT_APPROVAL" }]);

    const result = await authService.login(
      { ...input, captchaToken: "verified-token" },
      "192.0.2.13",
    );

    expect(result.role).toBe("ADMIN");
    expect(result.permissions).toEqual(["PAYOUT_APPROVAL"]);
    expect(result.user.loginId).toBe("CN-000001");
    expect(result.user).not.toHaveProperty("passwordHash");
    expect(mockVerifyTurnstile).toHaveBeenCalledWith("verified-token", "192.0.2.13");

    mockUserService.findUserForAuthentication.mockResolvedValue(null);
    mockVerifyPassword.mockResolvedValue(false);
    await expect(authService.login(input, "192.0.2.13")).rejects.toMatchObject({
      code: "INVALID_CREDENTIALS",
    });
  });

  it("returns role and permissions from /auth/me", async () => {
    mockFindPermissions.mockResolvedValue([{ permission: "PAYOUT_APPROVAL" }]);
    const request = {
      user: { userId: "admin-1", role: "ADMIN" },
    } as Request;
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as unknown as Response;
    const next = jest.fn();

    await meController(request, response, next);

    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          userId: "admin-1",
          role: "ADMIN",
          permissions: ["PAYOUT_APPROVAL"],
        },
      }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects inactive accounts before creating a session", async () => {
    mockUserService.findUserForAuthentication.mockResolvedValue({
      ...adminUser,
      status: "INACTIVE",
    });
    mockVerifyPassword.mockResolvedValue(true);
    mockUserService.ensureAccountActive.mockImplementation(() => {
      throw Object.assign(new Error("Account is inactive"), { code: "ACCOUNT_INACTIVE" });
    });

    await expect(
      authService.login({ identifier: "admin@example.test", password: "correct" }, "192.0.2.14"),
    ).rejects.toMatchObject({ code: "ACCOUNT_INACTIVE" });
    expect(mockRefreshSessions.create).not.toHaveBeenCalled();
  });

  it("rotates a valid refresh token and rejects revoked or expired sessions", async () => {
    const now = new Date();
    mockRefreshSessions.findByTokenHash.mockResolvedValue({
      id: "session-1",
      userId: publicAdminUser.id,
      role: "ADMIN",
      scopeKey: "GLOBAL",
      tokenHash: "stored-hash",
      expiresAt: new Date(now.getTime() + 60_000),
      revokedAt: null,
      user: publicAdminUser,
    });

    const refreshed = await authService.refresh({ refreshToken: "old-refresh-token" });
    expect(refreshed).toEqual({
      accessToken: "access-token",
      tokenType: "Bearer",
      refreshToken: "refresh-token",
    });
    expect(mockRefreshSessions.rotate).toHaveBeenCalledWith(
      "session-1",
      publicAdminUser.id,
      expect.any(String),
      expect.any(Date),
      expect.any(Date),
      "ADMIN",
      "GLOBAL",
    );

    mockRefreshSessions.findByTokenHash.mockResolvedValueOnce({
      id: "session-2",
      userId: publicAdminUser.id,
      role: "ADMIN",
      scopeKey: "GLOBAL",
      tokenHash: "stored-hash",
      expiresAt: new Date(now.getTime() + 60_000),
      revokedAt: new Date(),
      user: publicAdminUser,
    });
    await expect(
      authService.refresh({ refreshToken: "revoked-refresh-token" }),
    ).rejects.toMatchObject({ code: "INVALID_REFRESH_TOKEN" });

    mockRefreshSessions.findByTokenHash.mockResolvedValueOnce({
      id: "session-3",
      userId: publicAdminUser.id,
      role: "ADMIN",
      scopeKey: "GLOBAL",
      tokenHash: "stored-hash",
      expiresAt: new Date(now.getTime() - 1),
      revokedAt: null,
      user: publicAdminUser,
    });
    await expect(
      authService.refresh({ refreshToken: "expired-refresh-token" }),
    ).rejects.toMatchObject({ code: "INVALID_REFRESH_TOKEN" });
  });

  it("invalidates a refresh token when its role assignment is unavailable", async () => {
    mockRefreshSessions.findByTokenHash.mockResolvedValue({
      id: "session-4",
      userId: publicAdminUser.id,
      role: "ADMIN",
      scopeKey: "GLOBAL",
      tokenHash: "stored-hash",
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      user: publicAdminUser,
    });
    mockFindRoleAssignment.mockResolvedValue(null);

    await expect(authService.refresh({ refreshToken: "role-revoked-token" })).rejects.toMatchObject(
      { code: "INVALID_REFRESH_TOKEN" },
    );
    expect(mockRefreshSessions.rotate).not.toHaveBeenCalled();
  });

  it("revokes valid sessions on logout and rejects expired refresh tokens", async () => {
    mockRefreshSessions.findByTokenHash.mockResolvedValue({
      id: "session-5",
      userId: publicAdminUser.id,
      role: "ADMIN",
      scopeKey: "GLOBAL",
      tokenHash: "stored-hash",
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      user: publicAdminUser,
    });
    await expect(authService.logout({ refreshToken: "valid-refresh-token" })).resolves.toEqual({
      loggedOut: true,
    });
    expect(mockRefreshSessions.revokeByTokenHash).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Date),
    );

    mockRefreshSessions.findByTokenHash.mockResolvedValueOnce({
      id: "session-6",
      userId: publicAdminUser.id,
      role: "ADMIN",
      scopeKey: "GLOBAL",
      tokenHash: "stored-hash",
      expiresAt: new Date(Date.now() - 1),
      revokedAt: null,
      user: publicAdminUser,
    });
    await expect(
      authService.logout({ refreshToken: "expired-refresh-token" }),
    ).rejects.toMatchObject({ code: "INVALID_REFRESH_TOKEN" });
  });

  it("maps a concurrent refresh rotation conflict to an invalid token", async () => {
    mockRefreshSessions.findByTokenHash.mockResolvedValue({
      id: "session-7",
      userId: publicAdminUser.id,
      role: "ADMIN",
      scopeKey: "GLOBAL",
      tokenHash: "stored-hash",
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      user: publicAdminUser,
    });
    mockRefreshSessions.rotate.mockRejectedValue(new RefreshSessionRotationConflict());

    await expect(
      authService.refresh({ refreshToken: "raced-refresh-token" }),
    ).rejects.toMatchObject({ code: "INVALID_REFRESH_TOKEN" });
  });
});
