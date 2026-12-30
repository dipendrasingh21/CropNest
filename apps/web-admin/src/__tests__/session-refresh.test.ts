import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  readStoredSession,
  writeStoredSession,
  clearStoredSession,
  rotateStoredTokens,
} from "../utils/session";
import type { PublicUserDto } from "@scs/shared-types";

const adminUser: PublicUserDto = {
  id: "admin-1",
  name: "Platform Admin",
  email: "admin@example.com",
  phone: null,
  username: null,
  loginId: "CN-000001",
  role: "ADMIN",
  status: "ACTIVE",
  verificationStatus: "VERIFIED",
  avatarUrl: null,
  createdAt: new Date("2024-01-01T00:00:00.000Z"),
  updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  lastLoginAt: null,
};

describe("session refresh utilities", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("reads null when no session is stored", () => {
    expect(readStoredSession()).toBeNull();
  });

  it("writes and reads back a session correctly", () => {
    writeStoredSession({
      user: adminUser,
      accessToken: "access-1",
      refreshToken: "refresh-1",
    });

    const session = readStoredSession();
    expect(session).not.toBeNull();
    expect(session?.accessToken).toBe("access-1");
    expect(session?.refreshToken).toBe("refresh-1");
    expect(session?.user.email).toBe("admin@example.com");
  });

  it("clears a stored session", () => {
    writeStoredSession({
      user: adminUser,
      accessToken: "access-1",
      refreshToken: "refresh-1",
    });

    clearStoredSession();
    expect(readStoredSession()).toBeNull();
  });

  it("rotates stored tokens while preserving the user object", () => {
    writeStoredSession({
      user: adminUser,
      accessToken: "old-access",
      refreshToken: "old-refresh",
    });

    rotateStoredTokens("new-access", "new-refresh");

    const session = readStoredSession();
    expect(session?.accessToken).toBe("new-access");
    expect(session?.refreshToken).toBe("new-refresh");
    // User must be preserved
    expect(session?.user.id).toBe("admin-1");
    expect(session?.user.email).toBe("admin@example.com");
  });

  it("rotateStoredTokens is a no-op when no session exists", () => {
    // should not throw
    expect(() => rotateStoredTokens("new-access", "new-refresh")).not.toThrow();
    expect(readStoredSession()).toBeNull();
  });

  it("returns null for a malformed stored session", () => {
    localStorage.setItem("scs-admin-session", "not-json{");
    expect(readStoredSession()).toBeNull();
  });

  it("returns null for session missing required fields", () => {
    localStorage.setItem(
      "scs-admin-session",
      JSON.stringify({ user: adminUser, accessToken: "access" }),
      // missing refreshToken
    );
    expect(readStoredSession()).toBeNull();
  });

  it("does not log tokens in error messages", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    clearStoredSession();
    rotateStoredTokens("secret-token-value", "secret-refresh-value");
    const calls = consoleSpy.mock.calls.flat().join(" ");
    expect(calls).not.toContain("secret-token-value");
    expect(calls).not.toContain("secret-refresh-value");
    consoleSpy.mockRestore();
  });
});
