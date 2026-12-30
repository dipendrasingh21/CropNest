import React from "react";
import { act, render } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RootNavigator } from "../src/navigation/RootNavigator";
import { useAuthStore } from "../src/stores/auth.store";

jest.mock("../src/navigation/FarmerNavigator", () => ({
  FarmerNavigator: () => null,
}));
jest.mock("../src/navigation/BuyerNavigator", () => ({
  BuyerNavigator: () => null,
}));
jest.mock("../src/navigation/StorageOwnerNavigator", () => ({
  StorageOwnerNavigator: () => null,
}));
jest.mock("../src/navigation/TransporterNavigator", () => ({
  TransporterNavigator: () => null,
}));

const farmerUser = {
  id: "farmer-1",
  phone: null,
  email: "farmer@example.com",
  username: null,
  loginId: "CN-000001",
  name: "Test Farmer",
  role: "FARMER" as const,
  status: "ACTIVE" as const,
  verificationStatus: "VERIFIED" as const,
  avatarUrl: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  lastLoginAt: null,
};

it("redirects the farmer to Login when a 401 clears their session", () => {
  useAuthStore.getState().setSession({
    accessToken: "test-access",
    refreshToken: "test-refresh",
    user: farmerUser,
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const screen = render(
    <QueryClientProvider client={client}>
      <RootNavigator />
    </QueryClientProvider>,
  );

  expect(screen.queryByText("CropNest")).toBeNull();
  act(() => useAuthStore.getState().clearSession());
  expect(screen.getByText("CropNest")).toBeTruthy();
  client.clear();
});
