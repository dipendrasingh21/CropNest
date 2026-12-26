/**
 * Tests for TransporterTransportsScreen
 *
 * Covers:
 * - Assigned transport list renders
 * - Loading state
 * - Empty state (no assignments)
 * - API error state with Retry button
 * - Network failure error message
 * - Session expiration error message (401)
 * - Multiple transports with correct status badges
 * - Navigate to TransporterTransportDetail on row press
 * - Cross-transporter IDOR protection (403 mapped correctly)
 */
import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TransporterTransportsScreen } from "../TransporterTransportsScreen";

const mockUseTransporterTransportsQuery = jest.fn();
const mockNavigate = jest.fn();
const mockRefetch = jest.fn();

jest.mock("../../../hooks/transport", () => ({
  useTransporterTransportsQuery: () => mockUseTransporterTransportsQuery(),
}));

jest.mock("@react-navigation/native-stack", () => ({
  createNativeStackNavigator: jest.fn(),
}));

const fakeNavigation = { navigate: mockNavigate } as unknown as Parameters<typeof TransporterTransportsScreen>[0]["navigation"];

function renderScreen(): ReturnType<typeof render> {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <TransporterTransportsScreen navigation={fakeNavigation} route={{} as any} />
    </QueryClientProvider>,
  );
}

const baseTransport = {
  id: "tr-001",
  orderId: "ord-001",
  vehicleId: "veh-001",
  pickupAddress: "Farm Gate, Nashik",
  deliveryAddress: "Cold Store Alpha, Pune",
  quantityKg: "1500.000",
  price: "2500.00",
  status: "ASSIGNED" as const,
  pickupAt: null,
  deliveredAt: null,
  proofOfDeliveryUrl: null,
  createdAt: new Date("2026-09-01T10:00:00.000Z"),
  updatedAt: new Date("2026-09-01T10:00:00.000Z"),
  transporter: { id: "tp-1", companyName: "Raj Logistics" },
  vehicle: { id: "veh-001", vehicleNumber: "MH-12-AB-1234", vehicleType: "TRUCK" },
  order: null,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockRefetch.mockResolvedValue(undefined);
  mockUseTransporterTransportsQuery.mockReturnValue({
    data: [baseTransport],
    isLoading: false,
    isError: false,
    error: null,
    refetch: mockRefetch,
  });
});

describe("TransporterTransportsScreen — loading state", () => {
  it("shows loading indicator while query is pending", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      error: null,
      refetch: mockRefetch,
    });

    const screen = renderScreen();

    expect(screen.getByTestId("loading-indicator")).toBeTruthy();
  });
});

describe("TransporterTransportsScreen — empty state", () => {
  it("shows empty state message when there are no transport assignments", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
    });

    const screen = renderScreen();

    expect(screen.getByText("You have no transport assignments yet.")).toBeTruthy();
  });
});

describe("TransporterTransportsScreen — error state", () => {
  it("shows generic error message and Retry button on API failure", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { type: "server", status: 500, message: "Internal Server Error" },
      refetch: mockRefetch,
    });

    const screen = renderScreen();

    expect(screen.getByText("Something went wrong. Please try again.")).toBeTruthy();
    expect(screen.getByText("Retry")).toBeTruthy();
  });

  it("shows network error message when connection fails", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { type: "network", status: 0, message: "Network error" },
      refetch: mockRefetch,
    });

    const screen = renderScreen();

    expect(screen.getByText("Unable to connect to the server.")).toBeTruthy();
  });

  it("shows session expired message on 401 error", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { type: "authentication", status: 401, message: "Unauthorized" },
      refetch: mockRefetch,
    });

    const screen = renderScreen();

    expect(screen.getByText("Your session has expired. Please sign in again.")).toBeTruthy();
  });

  it("shows access denied message on 403 (cross-transporter IDOR attempt)", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { type: "authorization", status: 403, message: "Forbidden" },
      refetch: mockRefetch,
    });

    const screen = renderScreen();

    expect(
      screen.getByText("You do not have access to this transporter feature."),
    ).toBeTruthy();
  });

  it("calls refetch when Retry button is pressed", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { type: "server", status: 500, message: "Server Error" },
      refetch: mockRefetch,
    });

    const screen = renderScreen();

    fireEvent.press(screen.getByText("Retry"));

    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });
});

describe("TransporterTransportsScreen — transport list", () => {
  it("renders a transport row with pickup and delivery address as text content", () => {
    const screen = renderScreen();

    // The screen renders "Pickup: Farm Gate, Nashik" — use regex to find the address portion
    expect(screen.getByText(/Farm Gate, Nashik/)).toBeTruthy();
    expect(screen.getByText(/Cold Store Alpha, Pune/)).toBeTruthy();
  });

  it("renders the status badge for the transport", () => {
    const screen = renderScreen();

    expect(screen.getByText("ASSIGNED")).toBeTruthy();
  });

  it("renders quantity and price", () => {
    const screen = renderScreen();

    expect(screen.getByText(/1500\.000/)).toBeTruthy();
    expect(screen.getByText(/2500\.00/)).toBeTruthy();
  });

  it("renders multiple transport rows", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: [
        { ...baseTransport, id: "tr-001", orderId: "ord-001", status: "ASSIGNED" },
        { ...baseTransport, id: "tr-002", orderId: "ord-002", status: "IN_TRANSIT" },
        { ...baseTransport, id: "tr-003", orderId: "ord-003", status: "DELIVERED" },
      ],
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
    });

    const screen = renderScreen();

    expect(screen.getByText("ASSIGNED")).toBeTruthy();
    expect(screen.getByText("IN_TRANSIT")).toBeTruthy();
    expect(screen.getByText("DELIVERED")).toBeTruthy();
  });

  it("shows order ID in each row", () => {
    const screen = renderScreen();

    expect(screen.getByText(/ord-001/)).toBeTruthy();
  });

  it("shows fallback dash when orderId is null", () => {
    mockUseTransporterTransportsQuery.mockReturnValue({
      data: [{ ...baseTransport, orderId: null }],
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
    });

    const screen = renderScreen();

    expect(screen.getByText(/Order: —/)).toBeTruthy();
  });
});

describe("TransporterTransportsScreen — navigation", () => {
  it("navigates to TransporterTransportDetail with the correct transportId on row press", () => {
    const screen = renderScreen();

    // Press the first row — which contains the order ID text
    fireEvent.press(screen.getByText("Order: ord-001"));

    expect(mockNavigate).toHaveBeenCalledWith("TransporterTransportDetail", {
      transportId: "tr-001",
    });
  });
});
