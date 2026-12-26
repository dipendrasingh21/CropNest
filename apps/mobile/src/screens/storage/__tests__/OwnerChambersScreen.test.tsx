import React from "react";
import { render } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OwnerChambersScreen } from "../OwnerChambersScreen";

const mockUseOwnerFacilityChambersQuery = jest.fn();
const mockUseOwnerFacilityQuery = jest.fn();
const mockNavigate = jest.fn();

jest.mock("../../../hooks/storage", () => ({
  useOwnerFacilityChambersQuery: () => mockUseOwnerFacilityChambersQuery(),
  useOwnerFacilityQuery: () => mockUseOwnerFacilityQuery(),
}));

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useRoute: () => ({ params: { facilityId: "fac-123" } }),
}));

const mockChamber = {
  id: "ch-1",
  facilityId: "fac-123",
  name: "Chamber A",
  capacityKg: "5000",
  occupiedKg: "2000",
  temperatureMin: "2",
  temperatureMax: "8",
  humidityMin: null,
  humidityMax: null,
  status: "PARTIALLY_OCCUPIED",
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

describe("OwnerChambersScreen", () => {
  function renderScreen(): ReturnType<typeof render> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <OwnerChambersScreen />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseOwnerFacilityChambersQuery.mockReturnValue({
      data: [mockChamber],
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUseOwnerFacilityQuery.mockReturnValue({
      data: { id: "fac-123", name: "Cool Store Alpha" },
      isLoading: false,
    });
  });

  it("shows loading state while fetching", () => {
    mockUseOwnerFacilityChambersQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Loading chambers...")).toBeTruthy();
  });

  it("shows error state on API failure", () => {
    mockUseOwnerFacilityChambersQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error("Forbidden"),
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Unable to Load Chambers")).toBeTruthy();
    expect(screen.getByText("Forbidden")).toBeTruthy();
    expect(screen.getByText("Retry")).toBeTruthy();
  });

  it("shows empty state when no chambers exist", () => {
    mockUseOwnerFacilityChambersQuery.mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("No Chambers Yet")).toBeTruthy();
    expect(screen.getByText("Add Your First Chamber")).toBeTruthy();
  });

  it("shows chamber list with name and status", () => {
    const screen = renderScreen();

    expect(screen.getByText("Chamber A")).toBeTruthy();
    expect(screen.getByText("PARTIALLY_OCCUPIED")).toBeTruthy();
  });

  it("displays capacity and occupancy in tonnes", () => {
    const screen = renderScreen();

    expect(screen.getByText("5.0t")).toBeTruthy();  // capacity
    expect(screen.getByText("2.0t")).toBeTruthy();  // occupied
    expect(screen.getByText("3.0t")).toBeTruthy();  // available (5 - 2)
  });

  it("shows temperature range when present", () => {
    const screen = renderScreen();

    expect(screen.getByText("Temp: 2°C - 8°C")).toBeTruthy();
  });

  it("shows facility name as subtitle from facility query", () => {
    const screen = renderScreen();

    expect(screen.getByText("Cool Store Alpha")).toBeTruthy();
  });

  it("shows Add Chamber button in header", () => {
    const screen = renderScreen();

    expect(screen.getByText("+ Add Chamber")).toBeTruthy();
  });

  it("shows chamber cards for multiple chambers", () => {
    mockUseOwnerFacilityChambersQuery.mockReturnValue({
      data: [
        { ...mockChamber, id: "ch-1", name: "Chamber A", status: "AVAILABLE" },
        { ...mockChamber, id: "ch-2", name: "Chamber B", status: "FULL" },
      ],
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Chamber A")).toBeTruthy();
    expect(screen.getByText("Chamber B")).toBeTruthy();
    expect(screen.getByText("AVAILABLE")).toBeTruthy();
    expect(screen.getByText("FULL")).toBeTruthy();
  });

  it("does not show temperature line when temperature is null", () => {
    mockUseOwnerFacilityChambersQuery.mockReturnValue({
      data: [
        {
          ...mockChamber,
          temperatureMin: null,
          temperatureMax: null,
        },
      ],
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    // Should not show "Temp: null°C - null°C"
    expect(screen.queryByText(/Temp:/)).toBeNull();
  });
});
