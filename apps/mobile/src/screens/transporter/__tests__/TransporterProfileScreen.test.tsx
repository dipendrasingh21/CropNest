/**
 * Tests for TransporterProfileScreen
 *
 * Covers:
 * - Profile fields render for authenticated TRANSPORTER user
 * - Fallback dashes when optional fields are null
 * - Sign out clears the session (clearSession called)
 */
import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TransporterProfileScreen } from "../TransporterProfileScreen";
import { useAuthStore } from "../../../stores/auth.store";

jest.mock("@react-navigation/native-stack", () => ({
  createNativeStackNavigator: jest.fn(),
}));

const baseUser = {
  id: "transporter-user-1",
  phone: "+91-9876543210",
  email: "driver@example.com",
  username: null,
  loginId: "CN-000001",
  name: "Raj Transport",
  role: "TRANSPORTER" as const,
  status: "ACTIVE" as const,
  verificationStatus: "VERIFIED" as const,
  avatarUrl: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  lastLoginAt: null,
};

function renderScreen(): ReturnType<typeof render> {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <TransporterProfileScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.getState().setSession({
    accessToken: "access-token",
    refreshToken: "refresh-token",
    user: baseUser,
  });
});

afterEach(() => {
  useAuthStore.getState().clearSession();
});

describe("TransporterProfileScreen — profile fields", () => {
  it("renders the Profile heading", () => {
    const screen = renderScreen();

    expect(screen.getByText("Profile")).toBeTruthy();
  });

  it("displays the authenticated user's name", () => {
    const screen = renderScreen();

    expect(screen.getByText("Raj Transport")).toBeTruthy();
  });

  it("displays the authenticated user's email", () => {
    const screen = renderScreen();

    expect(screen.getByText("driver@example.com")).toBeTruthy();
  });

  it("displays the authenticated user's phone number", () => {
    const screen = renderScreen();

    expect(screen.getByText("+91-9876543210")).toBeTruthy();
  });

  it("displays the user's role", () => {
    const screen = renderScreen();

    expect(screen.getByText("TRANSPORTER")).toBeTruthy();
  });

  it("displays the user's status", () => {
    const screen = renderScreen();

    expect(screen.getByText("ACTIVE")).toBeTruthy();
  });

  it("displays the verification status", () => {
    const screen = renderScreen();

    expect(screen.getByText("VERIFIED")).toBeTruthy();
  });

  it("shows dash when email is null", () => {
    useAuthStore.getState().setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      user: { ...baseUser, email: null },
    });

    const screen = renderScreen();

    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });

  it("shows dash when phone is null", () => {
    useAuthStore.getState().setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      user: { ...baseUser, phone: null },
    });

    const screen = renderScreen();

    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });
});

describe("TransporterProfileScreen — sign out", () => {
  it("shows Sign out button", () => {
    const screen = renderScreen();

    expect(screen.getByText("Sign out")).toBeTruthy();
  });

  it("clears the auth session when Sign out is pressed", () => {
    const screen = renderScreen();

    fireEvent.press(screen.getByText("Sign out"));

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
    expect(state.accessToken).toBeNull();
  });
});
