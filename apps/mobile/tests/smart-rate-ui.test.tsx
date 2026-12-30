import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { SmartRateAnalysisScreen } from "../src/screens/farmer/SmartRateAnalysisScreen";
import type { SmartRateAnalysisResponse } from "../src/modules/smart-rate/types";

const mockMutate = jest.fn();
let mockLotsQuery: Record<string, unknown>;
let mockFacilitiesQuery: Record<string, unknown>;
let mockMutation: Record<string, unknown>;

jest.mock("../src/hooks/farmer", () => ({
  useProduceLotsQuery: () => mockLotsQuery,
}));
jest.mock("../src/hooks/storage", () => ({
  useStorageFacilitiesQuery: () => mockFacilitiesQuery,
}));
jest.mock("../src/modules/smart-rate/useSmartRateAnalysis", () => ({
  useSmartRateAnalysis: () => mockMutation,
}));
const produceLot = {
  id: "lot-1",
  lotNumber: "LOT-001",
  currentQuantityKg: "250.500",
  crop: { id: "crop-1", name: "Potato" },
  variety: { id: "variety-1", name: "Kufri" },
  grade: { id: "grade-1", name: "Grade A" },
} as never;

const facility = {
  id: "facility-1",
  name: "North Cold Store",
  district: "Nashik",
  state: "Maharashtra",
  status: "ACTIVE",
  verificationStatus: "VERIFIED",
} as never;

function analysisResult(
  recommendation: SmartRateAnalysisResponse["decision"]["recommendation"] = "STORE_MAY_BE_BETTER",
): SmartRateAnalysisResponse {
  return {
    lotId: "lot-1",
    sellNow: {
      status: "AVAILABLE",
      crop: { id: "crop-1", name: "Potato", gradeName: "Grade A" },
      quantityKg: "250.5",
      marketPricePerQuintal: "1200.00",
      marketPricePerKg: "12.00000",
      currentGrossValue: "3000.00",
      marketQuote: {
        marketName: "Nashik Market",
        state: "Maharashtra",
        source: "Official daily prices",
        recordedAt: "2026-09-26T00:00:00.000Z",
        ageDays: 1,
        freshness: "FRESH",
      },
      currentNetRealization: "3000.00",
      sellingCostsApplied: [],
      sellingCostsTotal: null,
      sellingCostsStatus: "NOT_CONFIGURED",
      reasoning: ["Current price is from Nashik Market."],
    },
    storeOption: {
      status: recommendation === "INSUFFICIENT_DATA" ? "INSUFFICIENT_DATA" : "ESTIMATED",
      durationDays: 30,
      futurePriceRangePerKg:
        recommendation === "INSUFFICIENT_DATA" ? null : { low: "13.00000", high: "14.40000" },
      futureNetRealizationRange:
        recommendation === "INSUFFICIENT_DATA" ? null : { low: "3250.00", high: "3600.00" },
      priceForecast: {
        status: recommendation === "INSUFFICIENT_DATA" ? "UNAVAILABLE" : "ESTIMATED",
        lowPerQuintal: recommendation === "INSUFFICIENT_DATA" ? null : "1300.00",
        highPerQuintal: recommendation === "INSUFFICIENT_DATA" ? null : "1440.00",
        medianPerQuintal: recommendation === "INSUFFICIENT_DATA" ? null : "1370.00",
        trendPerDayPerQuintal: recommendation === "INSUFFICIENT_DATA" ? null : "2.00000",
        observations: recommendation === "INSUFFICIENT_DATA" ? 2 : 12,
        basis:
          recommendation === "INSUFFICIENT_DATA"
            ? "At least 5 days required."
            : "Historical trend estimate; not guaranteed.",
      },
      storageCost: { status: "AVAILABLE", value: "200.00", unit: "PER_KG_PER_MONTH", reason: null },
      transportCost: {
        status: "AVAILABLE",
        value: "100.00",
        distanceKm: "40.00",
        vehicleType: "Truck",
        reason: null,
      },
      selectedFacility: {
        id: "facility-1",
        name: "North Cold Store",
        address: "Nashik, Maharashtra",
        cropCompatibility: "COMPATIBLE",
      },
      capacityAvailability: {
        status: "AVAILABLE",
        availableCapacityKg: "10000",
        reason: null,
      },
      expectedLoss: {
        status: "ESTIMATED",
        category: "PERISHABLE",
        rate: "0.04",
        ratePer30Days: "0.04",
        lossFraction: "0.04",
        source: "RULE_BASED_ASSUMPTION",
        assumption: "Illustrative rule, not a scientific guarantee.",
        reason: null,
      },
      reasoning: ["Storage, transport, and loss are included in the estimate."],
    },
    comparison: {
      sellNowNet: "3000.00",
      storeNetDifferenceRange:
        recommendation === "INSUFFICIENT_DATA" ? null : { low: "250.00", high: "600.00" },
      breakEvenDuration: { status: "ESTIMATED", days: 22, reason: "Estimated crossover." },
    },
    decision: {
      recommendation,
      reasoning: ["The estimated store range clears the comparison threshold."],
    },
    generatedAt: "2026-09-27T08:00:00.000Z",
  };
}

function renderScreen(lotId = "lot-1") {
  return render(
    <SmartRateAnalysisScreen
      navigation={{} as never}
      route={{ params: lotId ? { lotId } : undefined } as never}
    />,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLotsQuery = {
    data: { items: [produceLot] },
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  };
  mockFacilitiesQuery = { data: { items: [facility] }, isLoading: false, isError: false };
  mockMutation = {
    mutate: mockMutate,
    reset: jest.fn(),
    data: undefined,
    error: null,
    isError: false,
    isPending: false,
  };
});

describe("Smart Rate mobile UI", () => {
  it("validates duration before enabling analysis", () => {
    const screen = renderScreen();
    const submit = screen.getByRole("button", { name: "Compare sell or store" });
    expect(submit.props.accessibilityState.disabled).toBe(true);

    fireEvent.changeText(screen.getByLabelText("Storage duration in days"), "0");
    expect(screen.getByText("Duration must be greater than zero.")).toBeTruthy();
    expect(submit.props.accessibilityState.disabled).toBe(true);

    fireEvent.changeText(screen.getByLabelText("Storage duration in days"), "30");
    expect(submit.props.accessibilityState.disabled).toBe(false);
  });

  it("submits the selected lot, duration, and facility to the analysis hook", () => {
    const screen = renderScreen();
    fireEvent.changeText(screen.getByLabelText("Storage duration in days"), "30");
    fireEvent.press(screen.getByTestId("facility-facility-1"));
    fireEvent.press(screen.getByRole("button", { name: "Compare sell or store" }));

    expect(mockMutate).toHaveBeenCalledWith({
      lotId: "lot-1",
      durationDays: 30,
      storageFacilityId: "facility-1",
    });
  });

  it("sends explicit null when the farmer excludes storage", () => {
    const screen = renderScreen();
    fireEvent.changeText(screen.getByLabelText("Storage duration in days"), "30");
    fireEvent.press(screen.getByTestId("skip-storage-facility"));
    fireEvent.press(screen.getByRole("button", { name: "Compare sell or store" }));

    expect(mockMutate).toHaveBeenCalledWith({
      lotId: "lot-1",
      durationDays: 30,
      storageFacilityId: null,
    });
  });

  it("renders sell versus estimated store values from the API response", () => {
    mockMutation = { ...mockMutation, data: analysisResult() };
    const screen = renderScreen();

    expect(screen.getByText("Storing may be better")).toBeTruthy();
    expect(screen.getAllByText("₹3000.00")).toHaveLength(3);
    expect(screen.getByText("₹13.00000–₹14.40000/kg")).toBeTruthy();
    expect(screen.getByText("₹3250.00–₹3600.00")).toBeTruthy();
    expect(screen.getByText("22 days · ESTIMATED")).toBeTruthy();
    expect(screen.getByText("₹200.00")).toBeTruthy();
    expect(screen.getByText("₹100.00")).toBeTruthy();
    expect(screen.getByText("10000 kg available")).toBeTruthy();
    expect(screen.getByText(/ESTIMATED · Historical trend estimate/)).toBeTruthy();
    expect(screen.getByText(/Official daily prices/)).toBeTruthy();
  });

  it("shows an analysis loading state while the API request is pending", () => {
    mockMutation = { ...mockMutation, isPending: true };
    const screen = renderScreen();

    expect(
      screen.getByText("Calculating using market, storage and transport data..."),
    ).toBeTruthy();
    expect(screen.getByRole("progressbar")).toBeTruthy();
  });

  it("shows a helpful message when the API returns insufficient data", () => {
    mockMutation = {
      ...mockMutation,
      data: analysisResult("INSUFFICIENT_DATA"),
    };
    const screen = renderScreen();

    expect(screen.getByText(/Not enough market\/history data/)).toBeTruthy();
    expect(screen.getByText("Not enough information yet")).toBeTruthy();
  });

  it("shows a retry action for API failures", () => {
    mockMutation = {
      ...mockMutation,
      isError: true,
      error: { status: 500 },
    };
    const screen = renderScreen();

    expect(screen.getByText("Something went wrong. Please try again.")).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText("Storage duration in days"), "30");
    fireEvent.press(screen.getByRole("button", { name: "Retry analysis" }));
    expect(mockMutate).toHaveBeenCalledWith({ lotId: "lot-1", durationDays: 30 });
  });

  it("shows a network-specific message and retry for connection failure", () => {
    mockMutation = {
      ...mockMutation,
      isError: true,
      error: { status: 0, type: "network" },
    };
    const screen = renderScreen();

    expect(
      screen.getByText("Unable to connect. Check your connection and try again."),
    ).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText("Storage duration in days"), "30");
    fireEvent.press(screen.getByRole("button", { name: "Retry analysis" }));
    expect(mockMutate).toHaveBeenCalledWith({ lotId: "lot-1", durationDays: 30 });
  });

  it("explains server-side request validation errors", () => {
    mockMutation = {
      ...mockMutation,
      isError: true,
      error: { status: 422, type: "validation" },
    };
    const screen = renderScreen();

    expect(
      screen.getByText(
        "The server could not validate this analysis. Check the selected lot and duration.",
      ),
    ).toBeTruthy();
  });

  it("renders the empty selection state when no owned lots are available", () => {
    mockLotsQuery = { data: { items: [] }, isLoading: false, isError: false, refetch: jest.fn() };
    const screen = renderScreen("");
    expect(
      screen.getByText("Select a produce lot to analyze. Add a lot first to continue."),
    ).toBeTruthy();
  });
});
