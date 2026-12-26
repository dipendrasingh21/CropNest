import React from "react";
import { render } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OwnerPricingScreen } from "../OwnerPricingScreen";

const mockUseOwnerFacilityPricingQuery = jest.fn();
const mockUseOwnerFacilityQuery = jest.fn();

jest.mock("../../../hooks/storage", () => ({
  useOwnerFacilityPricingQuery: () => mockUseOwnerFacilityPricingQuery(),
  useOwnerFacilityQuery: () => mockUseOwnerFacilityQuery(),
}));

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: { facilityId: "fac-123" } }),
}));

const mockPrice = {
  id: "price-1",
  facilityId: "fac-123",
  name: "Standard Rate",
  unit: "PER_KG_PER_DAY",
  price: "0.50",
  minimumQuantityKg: "500",
  effectiveFrom: new Date("2026-01-01"),
  effectiveTo: null,
  isActive: true,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

describe("OwnerPricingScreen", () => {
  function renderScreen(): ReturnType<typeof render> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <OwnerPricingScreen />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseOwnerFacilityPricingQuery.mockReturnValue({
      data: [mockPrice],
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
    mockUseOwnerFacilityPricingQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Loading pricing...")).toBeTruthy();
  });

  it("shows error state on API failure", () => {
    mockUseOwnerFacilityPricingQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error("Server error"),
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Unable to Load Pricing")).toBeTruthy();
    expect(screen.getByText("Server error")).toBeTruthy();
    expect(screen.getByText("Retry")).toBeTruthy();
  });

  it("shows empty state when no pricing plans exist", () => {
    mockUseOwnerFacilityPricingQuery.mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("No Pricing Yet")).toBeTruthy();
    expect(screen.getByText("Add Your First Pricing Plan")).toBeTruthy();
  });

  it("displays pricing plan name and active status", () => {
    const screen = renderScreen();

    expect(screen.getByText("Standard Rate")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
  });

  it("displays formatted price with unit", () => {
    const screen = renderScreen();

    expect(screen.getByText("₹0.50/PER_KG_PER_DAY")).toBeTruthy();
  });

  it("displays minimum quantity in tonnes", () => {
    const screen = renderScreen();

    expect(screen.getByText("0.5t")).toBeTruthy();
  });

  it("shows effective from date", () => {
    const screen = renderScreen();

    // Date string format depends on locale; just check the prefix
    expect(screen.getByText(/From:/)).toBeTruthy();
  });

  it("shows inactive pricing badge for inactive plans", () => {
    mockUseOwnerFacilityPricingQuery.mockReturnValue({
      data: [{ ...mockPrice, isActive: false, name: "Old Rate" }],
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Inactive")).toBeTruthy();
  });

  it("shows facility name as subtitle", () => {
    const screen = renderScreen();

    expect(screen.getByText("Cool Store Alpha")).toBeTruthy();
  });

  it("shows Add Pricing button in header", () => {
    const screen = renderScreen();

    expect(screen.getByText("+ Add Pricing")).toBeTruthy();
  });

  it("handles pricing plan with null name (shows fallback)", () => {
    mockUseOwnerFacilityPricingQuery.mockReturnValue({
      data: [{ ...mockPrice, name: null }],
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Pricing Plan")).toBeTruthy();
  });
});
