import type { Request, Response } from "express";
import { AppError } from "../src/common/errors";
import { hashPassword } from "../src/common/utils/password";
import { authMiddleware } from "../src/middleware/auth.middleware";
import { adminPermissionMiddleware } from "../src/middleware/admin-permission.middleware";
import { prisma } from "../src/lib/prisma";
import { authService } from "../src/modules/auth/auth.service";
import { meController } from "../src/modules/auth/auth.controller";
import { userRepository } from "../src/modules/users/user.repository";
import { userService } from "../src/modules/users/user.service";

const TEST_DATABASE = "cropnest_part4_verify_20261229_214541_3023e2";
const PASSWORD = "Part4-Integration-Password-2026!";
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const createdUserIds: string[] = [];

let primaryUser: Awaited<ReturnType<typeof userService.createUser>>;
let firstExpectedLoginId: bigint;

function formatLoginId(value: bigint): string {
  return `CN-${value.toString().padStart(6, "0")}`;
}

async function assertTestDatabaseIdentity(): Promise<void> {
  const rows = await prisma.$queryRaw<Array<{ database: string }>>`
    SELECT current_database() AS database
  `;
  if (rows[0]?.database !== TEST_DATABASE) {
    throw new Error(
      `Refusing database integration test: expected ${TEST_DATABASE}, got ${rows[0]?.database ?? "no database"}`,
    );
  }
}

function makeAdminRequest(userId: string, role: "ADMIN" | "FARMER", path: string): Request {
  return {
    baseUrl: "/api/v1/admin",
    path,
    user: { userId, role },
  } as unknown as Request;
}

describe("PostgreSQL authentication identifier integration", () => {
  beforeAll(async () => {
    await assertTestDatabaseIdentity();

    const existingUsers = await prisma.user.count();
    if (existingUsers !== 0) {
      throw new Error(
        `Expected a fresh disposable database with 0 users; found ${existingUsers}. No fixtures were created.`,
      );
    }

    const sequenceState = await prisma.$queryRaw<
      Array<{ last_value: bigint; is_called: boolean }>
    >`SELECT last_value, is_called FROM "user_login_id_seq"`;
    if (!sequenceState[0]) {
      throw new Error("The identifier sequence state could not be read");
    }
    firstExpectedLoginId = sequenceState[0].is_called
      ? sequenceState[0].last_value + 1n
      : sequenceState[0].last_value;

    primaryUser = await userService.createUser({
      name: "Part 4 Primary User",
      email: `part4-${suffix}@example.test`,
      phone: "+91 (98765) 43210",
      username: `part4_user_${suffix.replace(/-/g, "")}`,
      password: PASSWORD,
      confirmPassword: PASSWORD,
    });
    createdUserIds.push(primaryUser.id);
  });

  beforeEach(async () => {
    await assertTestDatabaseIdentity();
  });

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.$disconnect();
  });

  it("generates sequential unique IDs, permits nullable usernames, and rejects duplicates", async () => {
    expect(primaryUser.loginId).toBe(formatLoginId(firstExpectedLoginId));
    expect(primaryUser.username).toMatch(/^part4_user_/);

    const secondUser = await userService.createUser({
      name: "Part 4 Second User",
      email: `part4-second-${suffix}@example.test`,
      password: PASSWORD,
      confirmPassword: PASSWORD,
    });
    createdUserIds.push(secondUser.id);
    expect(secondUser.loginId).toBe(formatLoginId(firstExpectedLoginId + 1n));
    expect(secondUser.username).toBeNull();

    const concurrentUsers = await Promise.all(
      Array.from({ length: 8 }, (_, index) =>
        userRepository.create({
          name: `Part 4 Concurrent ${index}`,
          email: `part4-concurrent-${index}-${suffix}@example.test`,
          passwordHash: "integration-hash",
          role: "FARMER",
        }),
      ),
    );
    createdUserIds.push(...concurrentUsers.map((user) => user.id));
    const generatedIds = [secondUser.loginId, ...concurrentUsers.map((user) => user.loginId)];

    expect(new Set(generatedIds).size).toBe(generatedIds.length);
    expect(generatedIds.every((loginId) => /^CN-\d{6,}$/.test(loginId))).toBe(true);
    expect(concurrentUsers.map((user) => user.loginId).sort()).toEqual(
      Array.from({ length: 8 }, (_, index) =>
        formatLoginId(firstExpectedLoginId + 2n + BigInt(index)),
      ).sort(),
    );

    await expect(
      prisma.user.create({
        data: {
          id: `part4-duplicate-loginid-${suffix}`,
          name: "Duplicate loginId",
          role: "FARMER",
          loginId: primaryUser.loginId,
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });

    await expect(
      prisma.user.create({
        data: {
          id: `part4-duplicate-username-${suffix}`,
          name: "Duplicate username",
          role: "FARMER",
          username: primaryUser.username,
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });

    await expect(
      userService.createUser({
        name: "Duplicate username through registration",
        email: `part4-duplicate-register-${suffix}@example.test`,
        username: primaryUser.username ?? undefined,
        password: PASSWORD,
        confirmPassword: PASSWORD,
      }),
    ).rejects.toMatchObject({ code: "USER_USERNAME_CONFLICT" });

    await expect(
      userService.createUser({
        name: "Duplicate normalized phone",
        email: `part4-duplicate-phone-${suffix}@example.test`,
        phone: "+919876543210",
        password: PASSWORD,
        confirmPassword: PASSWORD,
      }),
    ).rejects.toMatchObject({ code: "USER_PHONE_CONFLICT" });
  });

  it("authenticates by email, phone, username, loginId and legacy email/phone fields", async () => {
    expect(primaryUser.verificationStatus).toBe("UNVERIFIED");

    const attempts = [
      { identifier: primaryUser.email ?? "", password: PASSWORD },
      { identifier: "+91 98765-43210", password: PASSWORD },
      { identifier: primaryUser.username ?? "", password: PASSWORD },
      { identifier: primaryUser.loginId, password: PASSWORD },
      { email: primaryUser.email ?? undefined, password: PASSWORD },
      { phone: "+91 (98765) 43210", password: PASSWORD },
    ];

    for (const input of attempts) {
      const response = await authService.login(input, `192.0.2.${attempts.indexOf(input) + 20}`);
      expect(response.user.id).toBe(primaryUser.id);
      expect(response.role).toBe("FARMER");
      expect(response.permissions).toEqual([]);
      expect(response.user).not.toHaveProperty("passwordHash");
    }

    const fromRepository = await userRepository.findByLoginIdForAuthentication(primaryUser.loginId);
    expect(fromRepository?.id).toBe(primaryUser.id);
  });

  it("enforces account status and requires CAPTCHA after three failed attempts", async () => {
    const inactiveEmail = `part4-inactive-${suffix}@example.test`;
    const inactiveHash = await hashPassword(PASSWORD);
    const inactiveUser = await prisma.user.create({
      data: {
        name: "Part 4 Inactive User",
        email: inactiveEmail,
        role: "FARMER",
        passwordHash: inactiveHash,
        status: "INACTIVE",
      },
      select: { id: true },
    });
    createdUserIds.push(inactiveUser.id);

    await expect(
      authService.login({ identifier: inactiveEmail, password: PASSWORD }, `192.0.2.30`),
    ).rejects.toMatchObject({ code: "ACCOUNT_INACTIVE" });

    const attemptIp = `192.0.2.31`;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await expect(
        authService.login(
          { identifier: primaryUser.email ?? "", password: "incorrect-password" },
          attemptIp,
        ),
      ).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    }
    await expect(
      authService.login(
        { identifier: primaryUser.email ?? "", password: "incorrect-password" },
        attemptIp,
      ),
    ).rejects.toMatchObject({ code: "CAPTCHA_REQUIRED" });
  });

  it("rotates and revokes refresh sessions and returns the current role from /auth/me", async () => {
    const login = await authService.login(
      { identifier: primaryUser.loginId, password: PASSWORD },
      `192.0.2.32`,
    );
    const refreshed = await authService.refresh({ refreshToken: login.refreshToken });
    await expect(
      authService.refresh({ refreshToken: login.refreshToken }),
    ).rejects.toMatchObject({ code: "INVALID_REFRESH_TOKEN" });

    await expect(authService.logout({ refreshToken: refreshed.refreshToken })).resolves.toEqual({
      loggedOut: true,
    });
    await expect(
      authService.refresh({ refreshToken: refreshed.refreshToken }),
    ).rejects.toMatchObject({ code: "INVALID_REFRESH_TOKEN" });

    const request = {
      get: (name: string) => (name.toLowerCase() === "authorization"
        ? `Bearer ${login.accessToken}`
        : undefined),
    } as unknown as Request;
    const next = jest.fn();
    await authMiddleware(request, {} as Response, next);
    expect(next).toHaveBeenCalledWith();
    expect(request.user).toMatchObject({ userId: primaryUser.id, role: "FARMER" });

    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as unknown as Response;
    await meController(request, response, jest.fn());
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { userId: primaryUser.id, role: "FARMER", permissions: [] },
      }),
    );
  });

  it("returns and enforces persisted admin permissions", async () => {
    const admin = await userRepository.create({
      name: "Part 4 Permission Admin",
      email: `part4-admin-${suffix}@example.test`,
      passwordHash: await hashPassword(PASSWORD),
      role: "ADMIN",
    });
    createdUserIds.push(admin.id);
    await prisma.adminPermissionAssignment.create({
      data: {
        userId: admin.id,
        permission: "USER_MANAGEMENT",
        grantedBy: admin.id,
      },
    });

    const login = await authService.login(
      { identifier: admin.email ?? "", password: PASSWORD },
      `192.0.2.33`,
    );
    expect(login.role).toBe("ADMIN");
    expect(login.permissions).toEqual(["USER_MANAGEMENT"]);

    const allowed = jest.fn();
    await adminPermissionMiddleware(
      makeAdminRequest(admin.id, "ADMIN", "/users"),
      {} as Response,
      allowed,
    );
    expect(allowed).toHaveBeenCalledWith();

    const denied = jest.fn();
    await adminPermissionMiddleware(
      makeAdminRequest(admin.id, "ADMIN", "/payments"),
      {} as Response,
      denied,
    );
    expect(denied.mock.calls[0]?.[0]).toBeInstanceOf(AppError);
    expect(denied.mock.calls[0]?.[0]).toMatchObject({
      code: "ADMIN_PERMISSION_REQUIRED",
      statusCode: 403,
    });
  });
});
