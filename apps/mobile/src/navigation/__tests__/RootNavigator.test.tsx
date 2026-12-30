import React from "react";
import { render, act } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RootNavigator } from "../RootNavigator";
import { useAuthStore } from "../../stores/auth.store";

jest.mock("../../hooks/cart", () => ({
  useCartQuery: () => ({ data: { items: [] } }),
}));
jest.mock("../../hooks/storage", () => ({
  useOwnerFacilitiesQuery: () => ({ data: [], isLoading: false }),
  useOwnerBookingsQuery: () => ({ data: { items: [] }, isLoading: false }),
}));
jest.mock("../../hooks/transport", () => ({
  useTransporterTransportsQuery: () => ({ data: [] }),
}));

const baseUser = {
  id: "user-1",
  phone: null,
  email: "test@example.com",
  username: null,
  loginId: "CN-000001",
  name: "Test User",
  role: "FARMER" as const,
  status: "ACTIVE" as const,
  verificationStatus: "VERIFIED" as const,
  avatarUrl: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  lastLoginAt: null,
};

beforeEach(() => {
  useAuthStore.getState().clearSession();
});

describe("root navigation — unauthenticated", () => {
  function renderNavigator(): ReturnType<typeof render> {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <RootNavigator />
      </QueryClientProvider>,
    );
  }

  it("shows login screen when no session exists", () => {
    const screen = renderNavigator();

    expect(screen.getByText("CropNest")).toBeTruthy();
  });
});

describe("root navigation — FARMER role", () => {
  function renderNavigator(): ReturnType<typeof render> {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <RootNavigator />
      </QueryClientProvider>,
    );
  }

  it("routes FARMER users to the farmer workspace", () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: { ...baseUser, role: "FARMER", name: "Test Farmer" },
      });
    });

    const screen = renderNavigator();

    expect(screen.getByText(/Namaste, Test Farmer/)).toBeTruthy();
  });

  it("FARMER does not see Storage Owner home content", () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: { ...baseUser, role: "FARMER", name: "Test Farmer" },
      });
    });

    const screen = renderNavigator();

    expect(screen.queryByText("Manage your cold storage facilities")).toBeNull();
  });
});

describe("root navigation — BUYER and FPO roles", () => {
  function renderNavigator(): ReturnType<typeof render> {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <RootNavigator />
      </QueryClientProvider>,
    );
  }

  it("routes BUYER to buyer workspace", () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: { ...baseUser, role: "BUYER", name: "Test Buyer" },
      });
    });

    const screen = renderNavigator();

    expect(screen.getByText("Hello, Test Buyer")).toBeTruthy();
    expect(screen.getByText("Browse marketplace")).toBeTruthy();
  });

  it("routes FPO to the dedicated supply and marketplace workspace", () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: { ...baseUser, role: "FPO", name: "Test FPO" },
      });
    });

    const screen = renderNavigator();

    // FPO's supply tab uses the farmer home greeting.
    expect(screen.getByText(/Namaste, Test FPO/)).toBeTruthy();
    expect(screen.getByText("View farm summary")).toBeTruthy();
    expect(screen.getByText("Member supply")).toBeTruthy();
  });

  it("BUYER does not see Storage Owner home content", () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: { ...baseUser, role: "BUYER", name: "Test Buyer" },
      });
    });

    const screen = renderNavigator();

    expect(screen.queryByText("Manage your cold storage facilities")).toBeNull();
  });
});

describe("root navigation — STORAGE_OWNER role", () => {
  function renderNavigator(): ReturnType<typeof render> {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <RootNavigator />
      </QueryClientProvider>,
    );
  }

  it("routes STORAGE_OWNER to the storage owner workspace", () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: { ...baseUser, role: "STORAGE_OWNER", name: "Test Storage Owner" },
      });
    });

    const screen = renderNavigator();

    expect(screen.getByText("Welcome, Test Storage Owner")).toBeTruthy();
    expect(screen.getByText("Manage your cold storage facilities")).toBeTruthy();
  });

  it("STORAGE_OWNER sees the storage quick actions", () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: { ...baseUser, role: "STORAGE_OWNER", name: "Test Storage Owner" },
      });
    });

    const screen = renderNavigator();

    expect(screen.getByText("View My Facilities")).toBeTruthy();
    expect(screen.getByText("View Bookings")).toBeTruthy();
    expect(screen.getByText("Add New Facility")).toBeTruthy();
  });

  it("STORAGE_OWNER does not see farmer-specific content", () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: { ...baseUser, role: "STORAGE_OWNER", name: "Test Storage Owner" },
      });
    });

    const screen = renderNavigator();

    // Farmer home says "Hello, ..."
    expect(screen.queryByText("Hello, Test Storage Owner")).toBeNull();
    // Buyer home says "Browse marketplace"
    expect(screen.queryByText("Browse marketplace")).toBeNull();
  });
});

describe("root navigation — TRANSPORTER role", () => {
  function renderNavigator(): ReturnType<typeof render> {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <RootNavigator />
      </QueryClientProvider>,
    );
  }

  it("routes TRANSPORTER users to transporter workspace", () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: { ...baseUser, role: "TRANSPORTER", name: "Test Transporter" },
      });
    });

    const screen = renderNavigator();

    expect(screen.getByText("Welcome, Test Transporter")).toBeTruthy();
    expect(screen.getByText("Manage your transport assignments")).toBeTruthy();
  });

  it("TRANSPORTER does not see Storage Owner home content", () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: { ...baseUser, role: "TRANSPORTER", name: "Test Transporter" },
      });
    });

    const screen = renderNavigator();

    expect(screen.queryByText("Manage your cold storage facilities")).toBeNull();
  });
});

describe("root navigation — session lifecycle", () => {
  function renderNavigator(): ReturnType<typeof render> {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <RootNavigator />
      </QueryClientProvider>,
    );
  }

  it("shows login screen after session is cleared", () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: "access-token",
        refreshToken: "refresh-token",
        user: { ...baseUser, role: "STORAGE_OWNER", name: "Test Storage Owner" },
      });
    });

    act(() => {
      useAuthStore.getState().clearSession();
    });

    const screen = renderNavigator();

    expect(screen.getByText("CropNest")).toBeTruthy();
    expect(screen.queryByText("Manage your cold storage facilities")).toBeNull();
  });
});
