import jwt from "jsonwebtoken";
import { env } from "../src/config/env";
import { signAccessToken } from "../src/common/utils/jwt";
import { authMiddleware } from "../src/middleware/auth.middleware";
import { prisma } from "../src/lib/prisma";

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    userRoleAssignment: { findFirst: jest.fn() },
  },
}));
function makeRequest(headers: Record<string, string> = {}): any {
  return {
    get: (headerName: string) => headers[headerName.toLowerCase()],
  };
}

describe("authMiddleware", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.userRoleAssignment.findFirst as jest.Mock).mockImplementation(({ where }) =>
      Promise.resolve({ id: "assignment-1", role: where.role }),
    );
  });

  it("accepts a valid access token and attaches the authenticated user", async () => {
    const token = signAccessToken({ sub: "user-123", role: "FARMER" });
    const request = makeRequest({ authorization: `Bearer ${token}` });
    const response: any = {};
    const next = jest.fn();

    await authMiddleware(request, response, next);

    expect(request.user).toEqual({
      userId: "user-123",
      role: "FARMER",
      assignmentValidated: true,
    });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("accepts SUPER_ADMIN access tokens with an assignment", async () => {
    const token = signAccessToken({ sub: "super-admin-123", role: "SUPER_ADMIN" });
    const request = makeRequest({ authorization: `Bearer ${token}` });
    const next = jest.fn();

    await authMiddleware(request, {} as any, next);

    expect(request.user).toEqual({
      userId: "super-admin-123",
      role: "SUPER_ADMIN",
      assignmentValidated: true,
    });
    expect(next).toHaveBeenCalledWith();
  });

  it("rejects invalid or missing authorization headers", async () => {
    const token = signAccessToken({ sub: "user-123", role: "FARMER" });

    const missing = makeRequest();
    let next = jest.fn();
    await authMiddleware(missing, {} as any, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "UNAUTHORIZED" }));

    const basic = makeRequest({ authorization: `Basic ${token}` });
    next = jest.fn();
    await authMiddleware(basic, {} as any, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "UNAUTHORIZED" }));

    const tokenScheme = makeRequest({ authorization: `Token ${token}` });
    next = jest.fn();
    await authMiddleware(tokenScheme, {} as any, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "UNAUTHORIZED" }));

    const malformed = makeRequest({ authorization: "Bearer" });
    next = jest.fn();
    await authMiddleware(malformed, {} as any, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "UNAUTHORIZED" }));
  });

  it("rejects tampered, expired, wrong-secret, wrong-type, missing-subject, and invalid-role tokens", async () => {
    const valid = signAccessToken({ sub: "user-123", role: "FARMER" });
    const lastChar = valid.slice(-1);
    const tampered = `${valid.slice(0, -1)}${lastChar === "A" ? "B" : "A"}`;
    const expired = jwt.sign({ sub: "user-456", role: "FARMER", type: "access" }, env.jwtSecret, {
      algorithm: "HS256",
      expiresIn: -1,
    });
    const wrongSecret = jwt.sign(
      { sub: "user-789", role: "FARMER", type: "access" },
      "another-secret-that-is-long-enough",
      {
        algorithm: "HS256",
      },
    );
    const wrongType = jwt.sign(
      { sub: "user-101", role: "FARMER", type: "refresh" },
      env.jwtSecret,
      {
        algorithm: "HS256",
      },
    );
    const missingSubject = jwt.sign({ role: "FARMER", type: "access" }, env.jwtSecret, {
      algorithm: "HS256",
    });
    const invalidRole = jwt.sign(
      { sub: "user-111", role: "NOT_A_REAL_ROLE", type: "access" },
      env.jwtSecret,
      {
        algorithm: "HS256",
      },
    );

    for (const token of [tampered, expired, wrongSecret, wrongType, missingSubject, invalidRole]) {
      const request = makeRequest({ authorization: `Bearer ${token}` });
      const next = jest.fn();

      await authMiddleware(request, {} as any, next);

      expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "UNAUTHORIZED" }));
    }
  });

  it("rejects an access token after its role assignment is revoked", async () => {
    (prisma.userRoleAssignment.findFirst as jest.Mock).mockResolvedValue(null);
    const request = makeRequest({
      authorization: `Bearer ${signAccessToken({ sub: "user-123", role: "FARMER" })}`,
    });
    const next = jest.fn();

    await authMiddleware(request, {} as any, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: "ROLE_ASSIGNMENT_INACTIVE", statusCode: 403 }),
    );
  });
});
