import React from "react";
import { render } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StorageOwnerHomeScreen } from "../StorageOwnerHomeScreen";
import { useAuthStore } from "../../../stores/auth.store";

const mockUseOwnerFacilitiesQuery = jest.fn();
const mockUseOwnerBookingsQuery = jest.fn();

jest.mock("../../../hooks/storage", () => ({
  useOwnerFacilitiesQuery: () => mockUseOwnerFacilitiesQuery(),
  useOwnerBookingsQuery: () => mockUseOwnerBookingsQuery(),
}));

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
  }),
}));

const user = {
  id: "user-1",
  phone: null,
  email: "storage-owner@example.com",
  username: null,
  loginId: "CN-000001",
  name: "Test Storage Owner",
  role: "STORAGE_OWNER" as const,
  status: "ACTIVE" as const,
  verificationStatus: "VERIFIED" as const,
  avatarUrl: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  lastLoginAt: null,
};

beforeEach(() => {
  useAuthStore.getState().setSession({
    accessToken: "access-token",
    refreshToken: "refresh-token",
    user,
  });
  mockUseOwnerFacilitiesQuery.mockReturnValue({
    data: [],
    isLoading: false,
  });
  mockUseOwnerBookingsQuery.mockReturnValue({
    data: { items: [] },
    isLoading: false,
  });
});

describe("StorageOwnerHomeScreen", () => {
  function renderScreen(): ReturnType<typeof render> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <StorageOwnerHomeScreen />
      </QueryClientProvider>,
    );
  }

  it("renders the storage owner home screen with welcome message", () => {
    const screen = renderScreen();

    expect(screen.getByText("Welcome, Test Storage Owner")).toBeTruthy();
    expect(screen.getByText("Manage your cold storage facilities")).toBeTruthy();
  });

  it("displays all quick action buttons", () => {
    const screen = renderScreen();

    expect(screen.getByText("View My Facilities")).toBeTruthy();
    expect(screen.getByText("View Bookings")).toBeTruthy();
    expect(screen.getByText("Add New Facility")).toBeTruthy();
    expect(screen.getByText("Profile")).toBeTruthy();
  });

  it("shows stat labels even while loading", () => {
    mockUseOwnerFacilitiesQuery.mockReturnValue({ data: undefined, isLoading: true });
    mockUseOwnerBookingsQuery.mockReturnValue({ data: undefined, isLoading: true });

    const screen = renderScreen();

    expect(screen.getByText("Welcome, Test Storage Owner")).toBeTruthy();
    expect(screen.getByText("Facilities")).toBeTruthy();
    expect(screen.getByText("Active Bookings")).toBeTruthy();
    expect(screen.getByText("Total Capacity")).toBeTruthy();
  });

  it("shows zero stats when no facilities or bookings exist", () => {
    // Empty arrays already set in beforeEach
    const screen = renderScreen();

    expect(screen.getByText("Facilities")).toBeTruthy();
    expect(screen.getByText("Active Bookings")).toBeTruthy();
    // capacity shows "—" when zero
    expect(screen.getByText("—")).toBeTruthy();
  });

  it("shows correct facility count with one facility", () => {
    mockUseOwnerFacilitiesQuery.mockReturnValue({
      data: [
        {
          id: "fac-1",
          name: "Test Facility",
          totalCapacityKg: "10000",
          chambers: [],
        },
      ],
      isLoading: false,
    });
    mockUseOwnerBookingsQuery.mockReturnValue({
      data: { items: [] },
      isLoading: false,
    });

    const screen = renderScreen();

    // Use getAllByText to handle multiple matches safely; check at least one "1"
    const ones = screen.getAllByText("1");
    expect(ones.length).toBeGreaterThanOrEqual(1);
  });

  it("shows correct active bookings count", () => {
    mockUseOwnerFacilitiesQuery.mockReturnValue({
      data: [],
      isLoading: false,
    });
    mockUseOwnerBookingsQuery.mockReturnValue({
      data: {
        items: [
          { id: "b1", status: "ACTIVE" },
          { id: "b2", status: "CONFIRMED" },
          { id: "b3", status: "PENDING" }, // should not be counted
        ],
      },
      isLoading: false,
    });

    const screen = renderScreen();

    // "2" active bookings (ACTIVE + CONFIRMED)
    expect(screen.getByText("2")).toBeTruthy();
  });

  it("shows total capacity in tonnes for one facility", () => {
    mockUseOwnerFacilitiesQuery.mockReturnValue({
      data: [
        {
          id: "fac-1",
          name: "Test Facility",
          totalCapacityKg: "5000",
          chambers: [],
        },
      ],
      isLoading: false,
    });
    mockUseOwnerBookingsQuery.mockReturnValue({ data: { items: [] }, isLoading: false });

    const screen = renderScreen();

    expect(screen.getByText("5.0t")).toBeTruthy();
  });

  it("uses fallback name when user name is missing", () => {
    useAuthStore.getState().setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      user: { ...user, name: "" },
    });

    const screen = renderScreen();

    expect(screen.getByText("Welcome, Storage Owner")).toBeTruthy();
  });
});
