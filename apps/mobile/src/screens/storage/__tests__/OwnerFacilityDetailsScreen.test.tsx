import React from "react";
import { render } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OwnerFacilityDetailsScreen } from "../OwnerFacilityDetailsScreen";

const mockUseOwnerFacilityQuery = jest.fn();
const mockUseOwnerFacilityChambersQuery = jest.fn();
const mockNavigate = jest.fn();

jest.mock("../../../hooks/storage", () => ({
  useOwnerFacilityQuery: () => mockUseOwnerFacilityQuery(),
  useOwnerFacilityChambersQuery: () => mockUseOwnerFacilityChambersQuery(),
}));

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useRoute: () => ({ params: { facilityId: "fac-123" } }),
}));

const mockFacility = {
  id: "fac-123",
  ownerId: "owner-1",
  name: "Cool Store Alpha",
  description: "A premium cold storage",
  address: "12 Industrial Road",
  village: "Nashik",
  district: "Nashik",
  state: "Maharashtra",
  pincode: "422001",
  latitude: null,
  longitude: null,
  phone: null,
  verificationStatus: "VERIFIED",
  status: "ACTIVE",
  totalCapacityKg: "50000",
  availableCapacityKg: "30000",
  minimumBookingKg: null,
  maximumBookingKg: null,
  temperatureMin: null,
  temperatureMax: null,
  humidityMin: null,
  humidityMax: null,
  powerBackup: true,
  solarPower: false,
  insurance: true,
  loadingFacility: true,
  unloadingFacility: true,
  preCooling: false,
  grading: false,
  packing: false,
  rating: null,
  reviewCount: 0,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
  storageTypeId: "type-1",
  storageType: null,
  chambers: [],
  features: [],
  prices: [],
};

describe("OwnerFacilityDetailsScreen", () => {
  function renderScreen(): ReturnType<typeof render> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <OwnerFacilityDetailsScreen />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseOwnerFacilityQuery.mockReturnValue({
      data: mockFacility,
      isLoading: false,
      error: null,
    });
    mockUseOwnerFacilityChambersQuery.mockReturnValue({
      data: [],
      isLoading: false,
    });
  });

  it("shows loading state while fetching", () => {
    mockUseOwnerFacilityQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    const screen = renderScreen();

    expect(screen.getByText("Loading facility details...")).toBeTruthy();
  });

  it("shows error state when API fails", () => {
    mockUseOwnerFacilityQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error("Unauthorized"),
    });

    const screen = renderScreen();

    expect(screen.getByText("Unable to Load Facility")).toBeTruthy();
    expect(screen.getByText("Unauthorized")).toBeTruthy();
  });

  it("shows error state when facility is null (IDOR: non-owned ID)", () => {
    mockUseOwnerFacilityQuery.mockReturnValue({
      data: null,
      isLoading: false,
      error: null,
    });

    const screen = renderScreen();

    expect(screen.getByText("Unable to Load Facility")).toBeTruthy();
    expect(screen.getByText("Facility not found")).toBeTruthy();
  });

  it("displays facility name and status badge", () => {
    const screen = renderScreen();

    expect(screen.getByText("Cool Store Alpha")).toBeTruthy();
    expect(screen.getByText("ACTIVE")).toBeTruthy();
  });

  it("displays location information", () => {
    const screen = renderScreen();

    expect(screen.getByText("12 Industrial Road")).toBeTruthy();
    expect(screen.getByText("Nashik, Maharashtra")).toBeTruthy();
    expect(screen.getByText("PIN: 422001")).toBeTruthy();
  });

  it("displays capacity in tonnes", () => {
    const screen = renderScreen();

    expect(screen.getByText("50.0t")).toBeTruthy(); // total
    expect(screen.getByText("30.0t")).toBeTruthy(); // available
  });

  it("shows chamber count from query", () => {
    mockUseOwnerFacilityChambersQuery.mockReturnValue({
      data: [{ id: "ch1" }, { id: "ch2" }],
      isLoading: false,
    });

    const screen = renderScreen();

    expect(screen.getByText("2")).toBeTruthy();
  });

  it("shows description when present", () => {
    const screen = renderScreen();

    expect(screen.getByText("A premium cold storage")).toBeTruthy();
  });

  it("shows enabled features", () => {
    const screen = renderScreen();

    expect(screen.getByText("✓ Power Backup")).toBeTruthy();
    expect(screen.getByText("✓ Insurance")).toBeTruthy();
    expect(screen.getByText("✓ Loading Facility")).toBeTruthy();
    expect(screen.getByText("✓ Unloading Facility")).toBeTruthy();
  });

  it("does not show disabled features", () => {
    const screen = renderScreen();

    expect(screen.queryByText("✓ Solar Power")).toBeNull();
    expect(screen.queryByText("✓ Pre-cooling")).toBeNull();
  });

  it("renders action buttons for navigation", () => {
    const screen = renderScreen();

    expect(screen.getByText("Manage Chambers")).toBeTruthy();
    expect(screen.getByText("Manage Pricing")).toBeTruthy();
    expect(screen.getByText("Edit Facility")).toBeTruthy();
  });
});
