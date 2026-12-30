import { useAuthStore } from "../auth.store";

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

beforeEach(() => {
  useAuthStore.getState().clearSession();
});

describe("auth store", () => {
  it("starts empty", () => {
    expect(useAuthStore.getState()).toMatchObject({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
    });
  });

  it("stores a session in memory without password fields", () => {
    useAuthStore.getState().setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      user,
    });

    expect(useAuthStore.getState()).toMatchObject({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      user,
      isAuthenticated: true,
    });
    expect(Object.keys(useAuthStore.getState())).not.toEqual(
      expect.arrayContaining(["password", "confirmPassword"]),
    );
  });

  it("changes only the access token", () => {
    useAuthStore.getState().setSession({
      accessToken: "old-access-token",
      refreshToken: "refresh-token",
      user,
    });

    useAuthStore.getState().setAccessToken("new-access-token");

    expect(useAuthStore.getState()).toMatchObject({
      accessToken: "new-access-token",
      refreshToken: "refresh-token",
      user,
      isAuthenticated: true,
    });
  });

  it("clears the complete session", () => {
    useAuthStore.getState().setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      user,
    });

    useAuthStore.getState().clearSession();

    expect(useAuthStore.getState()).toMatchObject({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
    });
  });
});
