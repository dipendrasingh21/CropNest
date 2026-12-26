import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OwnerChamberFormScreen } from "../OwnerChamberFormScreen";

const mockCreateMutateAsync = jest.fn();
const mockUpdateMutateAsync = jest.fn();
const mockUseOwnerFacilityChamberQuery = jest.fn();
const mockGoBack = jest.fn();

const mockRouteName = { name: "CreateChamber" };

jest.mock("../../../hooks/storage", () => ({
  useCreateOwnerFacilityChamberMutation: () => ({
    mutateAsync: mockCreateMutateAsync,
    isPending: false,
  }),
  useUpdateOwnerFacilityChamberMutation: () => ({
    mutateAsync: mockUpdateMutateAsync,
    isPending: false,
  }),
  useOwnerFacilityChamberQuery: () => mockUseOwnerFacilityChamberQuery(),
}));

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ goBack: mockGoBack }),
  useRoute: () => ({
    ...mockRouteName,
    params: { facilityId: "fac-123" },
  }),
}));

describe("OwnerChamberFormScreen — Create mode", () => {
  function renderScreen(): ReturnType<typeof render> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <OwnerChamberFormScreen />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteName.name = "CreateChamber";
    mockUseOwnerFacilityChamberQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
    });
    mockCreateMutateAsync.mockResolvedValue({ id: "ch-new" });
  });

  it("renders create mode title", () => {
    const screen = renderScreen();

    expect(screen.getByText("Add New Chamber")).toBeTruthy();
  });

  it("shows create button text", () => {
    const screen = renderScreen();

    expect(screen.getByText("Create Chamber")).toBeTruthy();
  });

  it("shows validation error when name is empty", () => {
    const screen = renderScreen();

    fireEvent.press(screen.getByText("Create Chamber"));

    expect(screen.getByText("Name is required")).toBeTruthy();
  });

  it("shows validation error when capacity is invalid", () => {
    const screen = renderScreen();

    fireEvent.changeText(screen.getByPlaceholderText("Enter chamber name"), "Test Chamber");
    fireEvent.press(screen.getByText("Create Chamber"));

    expect(screen.getByText("Valid capacity is required")).toBeTruthy();
  });

  it("renders all form fields", () => {
    const screen = renderScreen();

    expect(screen.getByPlaceholderText("Enter chamber name")).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter capacity in kg")).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter minimum temperature")).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter maximum temperature")).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter minimum humidity")).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter maximum humidity")).toBeTruthy();
  });
});

describe("OwnerChamberFormScreen — Edit mode", () => {
  function renderScreen(): ReturnType<typeof render> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <OwnerChamberFormScreen />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteName.name = "EditChamber";

    jest.mock("@react-navigation/native", () => ({
      useNavigation: () => ({ goBack: mockGoBack }),
      useRoute: () => ({
        name: "EditChamber",
        params: { facilityId: "fac-123", chamberId: "ch-456" },
      }),
    }));

    mockUseOwnerFacilityChamberQuery.mockReturnValue({
      data: {
        id: "ch-456",
        name: "Chamber A",
        capacityKg: "5000",
        occupiedKg: "1000",
        temperatureMin: "2",
        temperatureMax: "8",
        humidityMin: null,
        humidityMax: null,
        status: "AVAILABLE",
      },
      isLoading: false,
    });
    mockUpdateMutateAsync.mockResolvedValue({ id: "ch-456" });
  });

  it("renders edit mode title", () => {
    const screen = renderScreen();

    // In edit mode route.name = "EditChamber"
    expect(screen.getByText("Edit Chamber")).toBeTruthy();
  });

  it("shows update button text", () => {
    const screen = renderScreen();

    expect(screen.getByText("Update Chamber")).toBeTruthy();
  });
});
