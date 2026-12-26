import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OwnerFacilityFormScreen } from "../OwnerFacilityFormScreen";

const mockCreateMutateAsync = jest.fn();
const mockUpdateMutateAsync = jest.fn();
const mockUseOwnerFacilityQuery = jest.fn();
const mockGoBack = jest.fn();

const mockRouteName = { name: "CreateFacility" };

jest.mock("../../../hooks/storage", () => ({
  useCreateOwnerFacilityMutation: () => ({
    mutateAsync: mockCreateMutateAsync,
    isPending: false,
  }),
  useUpdateOwnerFacilityMutation: () => ({
    mutateAsync: mockUpdateMutateAsync,
    isPending: false,
  }),
  useOwnerFacilityQuery: () => mockUseOwnerFacilityQuery(),
}));

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ goBack: mockGoBack }),
  useRoute: () => ({
    ...mockRouteName,
    params: {},
  }),
}));

describe("OwnerFacilityFormScreen — Create mode", () => {
  function renderScreen(): ReturnType<typeof render> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <OwnerFacilityFormScreen />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteName.name = "CreateFacility";
    mockUseOwnerFacilityQuery.mockReturnValue({ data: undefined, isLoading: false });
    mockCreateMutateAsync.mockResolvedValue({ id: "fac-new" });
  });

  it("renders create mode title", () => {
    const screen = renderScreen();

    expect(screen.getByText("Add New Facility")).toBeTruthy();
  });

  it("shows Create Facility button", () => {
    const screen = renderScreen();

    expect(screen.getByText("Create Facility")).toBeTruthy();
  });

  it("shows validation error for missing required fields", () => {
    const screen = renderScreen();

    fireEvent.press(screen.getByText("Create Facility"));

    expect(screen.getByText("Name is required")).toBeTruthy();
    expect(screen.getByText("Address is required")).toBeTruthy();
    expect(screen.getByText("District is required")).toBeTruthy();
    expect(screen.getByText("State is required")).toBeTruthy();
  });

  it("shows validation error when capacity is invalid", () => {
    const screen = renderScreen();

    fireEvent.changeText(screen.getByPlaceholderText("Enter facility name"), "My Facility");
    fireEvent.changeText(screen.getByPlaceholderText("Enter address"), "123 Main St");
    fireEvent.changeText(screen.getByPlaceholderText("Enter district"), "Nashik");
    fireEvent.changeText(screen.getByPlaceholderText("Enter state"), "Maharashtra");
    fireEvent.changeText(screen.getByPlaceholderText("Enter storage type ID"), "type-1");
    // No capacity entered
    fireEvent.press(screen.getByText("Create Facility"));

    expect(screen.getByText("Valid capacity is required")).toBeTruthy();
  });

  it("renders all required form fields", () => {
    const screen = renderScreen();

    expect(screen.getByPlaceholderText("Enter facility name")).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter address")).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter district")).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter state")).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter total capacity in kg")).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter storage type ID")).toBeTruthy();
  });
});

describe("OwnerFacilityFormScreen — Edit mode", () => {
  function renderScreen(): ReturnType<typeof render> {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={queryClient}>
        <OwnerFacilityFormScreen />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteName.name = "EditFacility";
    mockUseOwnerFacilityQuery.mockReturnValue({ data: undefined, isLoading: false });
    mockUpdateMutateAsync.mockResolvedValue({ id: "fac-123" });
  });

  it("renders edit mode title", () => {
    const screen = renderScreen();

    expect(screen.getByText("Edit Facility")).toBeTruthy();
  });

  it("shows Update Facility button in edit mode", () => {
    const screen = renderScreen();

    expect(screen.getByText("Update Facility")).toBeTruthy();
  });
});
