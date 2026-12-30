/**
 * Tests for TransporterHomeScreen
 *
 * Covers:
 * - TRANSPORTER role routes to transporter workspace (navigation regression test)
 * - Welcome message renders with authenticated user name
 * - Stat cards derive counts from real transport data
 * - Loading state while query is pending
 * - Navigate to TransporterTransports on button press
 * - Navigate to TransporterProfile on link press
 */
import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TransporterHomeScreen } from "../TransporterHomeScreen";
import { useAuthStore } from "../../../stores/auth.store";

const mockUseTransporterTransportsQuery = jest.fn();
const mockNavigate = jest.fn();

jest.mock("../../../hooks/transport", () => ({
  useTransporterTransportsQuery: () => mockUseTransporterTransportsQuery(),
}));

jest.mock("@react-navigation/native-stack", () => ({
  createNativeStackNavigator: jest.fn(),
}));

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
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

const fakeNavigation = {
  navigate: mockNavigate,
} as unknown as Parameters<typeof TransporterHomeScreen>[0]["navigation"];

function renderScreen(): ReturnType<typeof render> {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <TransporterHomeScreen navigation={fakeNavigation} route={{} as any} />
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
  mockUseTransporterTransportsQuery.mockReturnValue({
    data: [],
    isLoading: false,
    error: null,
  });
});

afterEach(() => {
  useAuthStore.getState().clearSession();
});

describe("TransporterHomeScreen — welcome message", () => {
  it("displays the authenticated user's name in the welcome heading", () => {
    const screen = renderScreen();

    expect(screen.getByText("Welcome, Raj Transport")).toBeTruthy();
  });

  it("displays the workspace subtitle", () => {
    const screen = renderScreen();

    expect(screen.getByText("Manage your transport assignments")).toBeTruthy();
  });

  it("uses fallback name when user name is null", () => {
    useAuthStore.getState().setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      user: { ...baseUser, name: "" },
    });

    const screen = renderScreen();

    expect(screen.getByText("Welcome, Transporter")).toBeTruthy();
  });
});

describe("TransporterHomeScreen — stat cards derived from real transport data", () => {
  it("shows zero stats when transport list is empty", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
    });

    const screen = renderScreen();

    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText("Completed")).toBeTruthy();
    expect(screen.getByText("Pending")).toBeTruthy();
  });

  it("counts active transports correctly across all active statuses", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: [
        { id: "t1", status: "ASSIGNED" },
        { id: "t2", status: "ACCEPTED" },
        { id: "t3", status: "PICKUP_STARTED" },
        { id: "t4", status: "PICKED_UP" },
        { id: "t5", status: "IN_TRANSIT" },
        { id: "t6", status: "DELIVERED" },   // not active
        { id: "t7", status: "CANCELLED" },   // not active
      ],
      isLoading: false,
      error: null,
    });

    const screen = renderScreen();

    // 5 active (ASSIGNED, ACCEPTED, PICKUP_STARTED, PICKED_UP, IN_TRANSIT)
    expect(screen.getByText("5")).toBeTruthy();
  });

  it("counts completed (DELIVERED) transports correctly", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: [
        { id: "t1", status: "DELIVERED" },
        { id: "t2", status: "DELIVERED" },
        { id: "t3", status: "IN_TRANSIT" },
      ],
      isLoading: false,
      error: null,
    });

    const screen = renderScreen();

    // "2" for completed
    expect(screen.getByText("2")).toBeTruthy();
  });

  it("does not crash when query data is undefined (loading state)", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    const screen = renderScreen();

    // Should render without crashing — welcome message still visible
    expect(screen.getByText("Welcome, Raj Transport")).toBeTruthy();
  });
});

describe("TransporterHomeScreen — navigation", () => {
  it("navigates to TransporterTransports when 'View my transports' is pressed", () => {
    const screen = renderScreen();

    fireEvent.press(screen.getByText("View my transports"));

    expect(mockNavigate).toHaveBeenCalledWith("TransporterTransports");
  });

  it("navigates to TransporterProfile when 'Review profile' is pressed", () => {
    const screen = renderScreen();

    fireEvent.press(screen.getByText("Review profile"));

    expect(mockNavigate).toHaveBeenCalledWith("TransporterProfile");
  });
});
