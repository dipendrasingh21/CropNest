import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StorageOwnerProfileScreen } from "../StorageOwnerProfileScreen";
import { useAuthStore } from "../../../stores/auth.store";

const mockNavigate = jest.fn();
const mockReset = jest.fn();

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockNavigate, reset: mockReset }),
}));

const user = {
  id: "user-1",
  phone: "+919876543210",
  email: "storage@example.com",
  username: null,
  loginId: "CN-000001",
  name: "Rakesh Kumar",
  role: "STORAGE_OWNER" as const,
  status: "ACTIVE" as const,
  verificationStatus: "VERIFIED" as const,
  avatarUrl: null,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
  lastLoginAt: null,
};

describe("StorageOwnerProfileScreen", () => {
  function renderScreen(): ReturnType<typeof render> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <StorageOwnerProfileScreen />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.getState().setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      user,
    });
  });

  it("renders user name and role", () => {
    const screen = renderScreen();

    // Name appears in both avatar section and account info row
    const names = screen.getAllByText("Rakesh Kumar");
    expect(names.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("STORAGE_OWNER")).toBeTruthy();
  });

  it("renders account information section", () => {
    const screen = renderScreen();

    expect(screen.getByText("Account Information")).toBeTruthy();
    expect(screen.getByText("storage@example.com")).toBeTruthy();
    expect(screen.getByText("+919876543210")).toBeTruthy();
  });

  it("shows avatar initial from user name", () => {
    const screen = renderScreen();

    expect(screen.getByText("R")).toBeTruthy();
  });

  it("shows fallback initial when name is missing", () => {
    useAuthStore.getState().setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      user: { ...user, name: "" },
    });

    const screen = renderScreen();

    expect(screen.getByText("S")).toBeTruthy(); // fallback "S"
  });

  it("shows logout button", () => {
    const screen = renderScreen();

    expect(screen.getByText("Logout")).toBeTruthy();
  });

  it("clears session on logout", () => {
    const { getByText } = renderScreen();

    fireEvent.press(getByText("Logout"));

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("shows em-dash placeholders for missing email and phone", () => {
    useAuthStore.getState().setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      user: { ...user, email: "", phone: null },
    });

    const screen = renderScreen();

    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });
});
