import React from "react";
import { render } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OwnerFacilitiesScreen } from "../OwnerFacilitiesScreen";

const mockUseOwnerFacilitiesQuery = jest.fn();

jest.mock("../../../hooks/storage", () => ({
  useOwnerFacilitiesQuery: () => mockUseOwnerFacilitiesQuery(),
}));

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
  }),
  useRoute: () => ({
    params: {},
  }),
}));

describe("OwnerFacilitiesScreen", () => {
  function renderScreen(): ReturnType<typeof render> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <OwnerFacilitiesScreen />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    mockUseOwnerFacilitiesQuery.mockReturnValue({ 
      data: [], 
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });
  });

  it("renders the facilities list screen", () => {
    const screen = renderScreen();

    expect(screen.getByText("No Facilities Yet")).toBeTruthy();
  });

  it("shows empty state when no facilities exist", () => {
    const screen = renderScreen();

    expect(screen.getByText("No Facilities Yet")).toBeTruthy();
    expect(screen.getByText("You haven't registered any storage facilities.")).toBeTruthy();
  });

  it("shows loading state while fetching", () => {
    mockUseOwnerFacilitiesQuery.mockReturnValue({ 
      data: undefined, 
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Loading facilities...")).toBeTruthy();
  });

  it("shows error state on API failure", () => {
    mockUseOwnerFacilitiesQuery.mockReturnValue({ 
      data: undefined, 
      isLoading: false,
      error: new Error("API Error"),
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Unable to Load Facilities")).toBeTruthy();
    expect(screen.getByText("Retry")).toBeTruthy();
  });

  it("displays facility cards when data is loaded", () => {
    mockUseOwnerFacilitiesQuery.mockReturnValue({ 
      data: [
        { 
          id: "1", 
          name: "Test Facility", 
          address: "123 Main St", 
          district: "Test District",
          totalCapacityKg: "10000",
          availableCapacityKg: "5000",
          status: "ACTIVE",
          chambers: [{ id: "ch1" }]
        }
      ], 
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const screen = renderScreen();

    expect(screen.getByText("Test Facility")).toBeTruthy();
    expect(screen.getByText("123 Main St, Test District")).toBeTruthy();
    expect(screen.getByText("10.0t")).toBeTruthy(); // Capacity
  });
});