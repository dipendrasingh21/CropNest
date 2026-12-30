import type { LoginResponseDto } from "@scs/shared-types";
import { apiClient, refreshAccessToken } from "../../api";
import {
  establishSession,
  getAuthErrorMessage,
  getMe,
  login,
  logout,
  refreshSession,
  register,
} from "../auth.service";
import { useAuthStore } from "../../stores/auth.store";

jest.mock("../../api", () => ({
  apiClient: { get: jest.fn(), post: jest.fn() },
  refreshAccessToken: jest.fn(),
}));

const user = {
  id: "user-1",
  phone: null,
  email: "farmer@example.com",
  username: null,
  loginId: "CN-000001",
  name: "Test Farmer",
  role: "FARMER" as const,
  status: "ACTIVE" as const,
  verificationStatus: "VERIFIED" as const,
  avatarUrl: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  lastLoginAt: null,
};

const loginResponse: LoginResponseDto = {
  user,
  role: "FARMER",
  permissions: [],
  accessToken: "old-access-token",
  tokenType: "Bearer",
  refreshToken: "old-refresh-token",
};

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.getState().clearSession();
});

describe("auth service", () => {
  it("logs in and creates a session", async () => {
    jest.mocked(apiClient.post).mockResolvedValue({ data: { success: true, data: loginResponse } });
    const credentials = { email: user.email ?? undefined, password: "not-retained" };

    await expect(login(credentials)).resolves.toEqual(loginResponse);
    expect(apiClient.post).toHaveBeenCalledWith("/auth/login", credentials);
    expect(useAuthStore.getState()).toMatchObject({
      accessToken: "old-access-token",
      refreshToken: "old-refresh-token",
      user,
      isAuthenticated: true,
    });
  });

  it("returns the created user from registration without creating a session", async () => {
    jest.mocked(apiClient.post).mockResolvedValue({ data: { success: true, data: user } });
    const registration = {
      name: user.name,
      email: user.email ?? undefined,
      password: "not-retained",
      confirmPassword: "not-retained",
    };

    await expect(register(registration)).resolves.toEqual(user);
    expect(apiClient.post).toHaveBeenCalledWith("/auth/register", registration);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it("verifies the current session through /me", async () => {
    jest.mocked(apiClient.get).mockResolvedValue({
      data: { success: true, data: { userId: user.id, role: user.role } },
    });

    await expect(getMe()).resolves.toEqual({ userId: user.id, role: user.role });
    expect(apiClient.get).toHaveBeenCalledWith("/auth/me");
  });

  it("maps errors without exposing backend details", () => {
    expect(getAuthErrorMessage({ type: "authentication", status: 401 })).toBe(
      "The email or password is incorrect.",
    );
    expect(getAuthErrorMessage({ type: "unknown", status: 409 })).toBe(
      "This email or phone number is already registered.",
    );
    expect(getAuthErrorMessage({ type: "network", status: 0 })).toContain("Unable to connect");
    expect(getAuthErrorMessage(null)).toBe("Something went wrong. Please try again.");
  });

  it("establishes a login session", () => {
    establishSession(loginResponse);

    expect(useAuthStore.getState()).toMatchObject({
      accessToken: "old-access-token",
      refreshToken: "old-refresh-token",
      user,
      isAuthenticated: true,
    });
  });

  it("rotates both tokens on refresh", async () => {
    establishSession(loginResponse);
    jest.mocked(refreshAccessToken).mockImplementation(async () => {
      useAuthStore.getState().setSession({
        accessToken: "new-access-token",
        refreshToken: "new-refresh-token",
        user,
      });
      return "new-access-token";
    });

    await expect(refreshSession()).resolves.toMatchObject({
      accessToken: "new-access-token",
      refreshToken: "new-refresh-token",
    });
    expect(useAuthStore.getState()).toMatchObject({
      accessToken: "new-access-token",
      refreshToken: "new-refresh-token",
      isAuthenticated: true,
    });
  });

  it("clears local state when refresh fails", async () => {
    establishSession(loginResponse);
    jest.mocked(refreshAccessToken).mockRejectedValue(new Error("refresh failed"));

    await expect(refreshSession()).rejects.toThrow("refresh failed");
    expect(useAuthStore.getState()).toMatchObject({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
    });
  });

  it("clears local state when logout fails", async () => {
    establishSession(loginResponse);
    jest.mocked(apiClient.post).mockRejectedValue(new Error("network failure"));

    await expect(logout()).rejects.toThrow("network failure");
    expect(useAuthStore.getState()).toMatchObject({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
    });
  });
});
