import React from "react";
import { render } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OwnerBookingsScreen } from "../OwnerBookingsScreen";

const mockUseOwnerBookingsQuery = jest.fn();
const mockNavigate = jest.fn();

jest.mock("../../../hooks/storage", () => ({
  useOwnerBookingsQuery: () => mockUseOwnerBookingsQuery(),
}));

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const baseSummary = {
  id: "bk-1",
  bookingNumber: "BK-20260001",
  farmerId: "farmer-1",
  facilityId: "fac-1",
  chamberId: "ch-1",
  produceLotId: "lot-1",
  cropId: "crop-1",
  varietyId: null,
  quantityKg: "2000",
  startDate: new Date("2026-09-01"),
  expectedEndDate: new Date("2026-10-01"),
  status: "CONFIRMED" as const,
  storageCost: "3000.00",
  totalCost: "3000.00",
  createdAt: new Date("2026-08-01"),
  updatedAt: new Date("2026-08-01"),
};

describe("OwnerBookingsScreen", () => {
  function renderScreen(): ReturnType<typeof render> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <OwnerBookingsScreen />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseOwnerBookingsQuery.mockReturnValue({
      data: { items: [baseSummary], page: 1, pageSize: 20, total: 1 },
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });
  });

  it("shows loading state while fetching", () => {
    mockUseOwnerBookingsQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Loading bookings...")).toBeTruthy();
  });

  it("shows error state on API failure", () => {
    mockUseOwnerBookingsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error("Network error"),
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Unable to Load Bookings")).toBeTruthy();
    expect(screen.getByText("Network error")).toBeTruthy();
    expect(screen.getByText("Retry")).toBeTruthy();
  });

  it("shows empty state when no bookings exist", () => {
    mockUseOwnerBookingsQuery.mockReturnValue({
      data: { items: [], page: 1, pageSize: 20, total: 0 },
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("No Bookings Yet")).toBeTruthy();
    expect(screen.getByText("There are no storage bookings for your facilities.")).toBeTruthy();
  });

  it("displays booking number", () => {
    const screen = renderScreen();

    expect(screen.getByText("BK-20260001")).toBeTruthy();
  });

  it("displays booking status badge", () => {
    const screen = renderScreen();

    expect(screen.getByText("CONFIRMED")).toBeTruthy();
  });

  it("displays quantity in tonnes", () => {
    const screen = renderScreen();

    expect(screen.getByText("2.0t")).toBeTruthy();
  });

  it("displays total cost", () => {
    const screen = renderScreen();

    expect(screen.getByText("₹3000")).toBeTruthy();
  });

  it("shows booking count in subtitle", () => {
    const screen = renderScreen();

    expect(screen.getByText("1 bookings")).toBeTruthy();
  });

  it("renders multiple booking cards", () => {
    mockUseOwnerBookingsQuery.mockReturnValue({
      data: {
        items: [
          { ...baseSummary, id: "bk-1", bookingNumber: "BK-001", status: "PENDING" },
          { ...baseSummary, id: "bk-2", bookingNumber: "BK-002", status: "ACTIVE" },
          { ...baseSummary, id: "bk-3", bookingNumber: "BK-003", status: "COMPLETED" },
        ],
        page: 1,
        pageSize: 20,
        total: 3,
      },
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("BK-001")).toBeTruthy();
    expect(screen.getByText("BK-002")).toBeTruthy();
    expect(screen.getByText("BK-003")).toBeTruthy();
    expect(screen.getByText("PENDING")).toBeTruthy();
    expect(screen.getByText("ACTIVE")).toBeTruthy();
    expect(screen.getByText("COMPLETED")).toBeTruthy();
  });

  it("handles null/undefined data items gracefully", () => {
    mockUseOwnerBookingsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    // Should show empty state, not crash
    expect(screen.getByText("No Bookings Yet")).toBeTruthy();
  });
});
