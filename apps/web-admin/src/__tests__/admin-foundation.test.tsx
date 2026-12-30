import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppRoutes } from "../App";
import { AuditLogsPage } from "../pages/audit-logs/AuditLogsPage";
import { SettingsPage } from "../pages/settings/SettingsPage";
import { UserManagementPage } from "../pages/users/UserManagementPage";
import { ToastProvider } from "../components/Toast";
import { describe, it, expect, beforeEach, vi } from "vitest";

const mockLoginResponse = {
  success: true,
  data: {
    user: {
      id: "admin-1",
      name: "Platform Admin",
      email: "admin@example.com",
      phone: null,
      role: "ADMIN",
      status: "ACTIVE",
      verificationStatus: "VERIFIED",
      avatarUrl: null,
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-01-01T00:00:00.000Z",
      lastLoginAt: null,
    },
    accessToken: "admin-access-token",
    refreshToken: "admin-refresh-token",
    tokenType: "Bearer",
  },
};

const mockAnalyticsResponse = {
  success: true,
  data: {
    users: {
      totalUsers: 150,
      farmers: 80,
      buyers: 50,
      storageOwners: 12,
      transporters: 8,
    },
    storage: {
      totalFacilities: 10,
      totalCapacityKg: 5000,
      occupiedCapacityKg: 2800,
      globalUtilizationRate: 56,
    },
    marketplace: {
      activeListings: 22,
      completedOrders: 54,
      platformGmv: "123456.78",
      openDisputes: 3,
    },
    coldChain: {
      activeDevices: 41,
      activeAlerts: 5,
    },
  },
};

const mockUsersResponse = {
  success: true,
  data: {
    items: [
      {
        id: "user-1",
        name: "Alpha Farmer",
        email: "alpha@example.com",
        phone: "+919900000001",
        role: "FARMER",
        status: "ACTIVE",
        verificationStatus: "VERIFIED",
        avatarUrl: null,
        createdAt: "2024-01-11T12:00:00.000Z",
        updatedAt: "2024-01-14T15:00:00.000Z",
        lastLoginAt: "2024-01-15T10:00:00.000Z",
      },
      {
        id: "user-2",
        name: "Beta Buyer",
        email: "beta@example.com",
        phone: null,
        role: "BUYER",
        status: "PENDING",
        verificationStatus: "PENDING",
        avatarUrl: null,
        createdAt: "2024-01-12T12:00:00.000Z",
        updatedAt: "2024-01-13T15:00:00.000Z",
        lastLoginAt: null,
      },
    ],
    total: 2,
    page: 1,
    pageSize: 20,
    hasMore: false,
  },
};

const mockFacilitiesResponse = {
  success: true,
  data: {
    items: [
      {
        id: "facility-1",
        ownerId: "owner-1",
        name: "Green Valley Cold Storage",
        description: "Cold chain facility for horticulture",
        address: "17 Agro Park Road",
        village: "Nandivaram",
        district: "Chennai",
        state: "Tamil Nadu",
        pincode: "600001",
        latitude: "13.0827",
        longitude: "80.2707",
        phone: "+919999999999",
        verificationStatus: "VERIFIED",
        status: "ACTIVE",
        totalCapacityKg: "25000",
        availableCapacityKg: "18000",
        minimumBookingKg: "500",
        maximumBookingKg: "5000",
        temperatureMin: "2",
        temperatureMax: "8",
        humidityMin: "60",
        humidityMax: "90",
        powerBackup: true,
        solarPower: true,
        insurance: true,
        loadingFacility: true,
        unloadingFacility: true,
        preCooling: true,
        grading: true,
        packing: true,
        rating: "4.7",
        reviewCount: 9,
        createdAt: "2024-01-01T00:00:00.000Z",
        updatedAt: "2024-01-15T00:00:00.000Z",
        storageTypeId: "storage-type-1",
        storageType: {
          id: "storage-type-1",
          name: "Frozen Storage",
          slug: "frozen-storage",
          description: "Frozen warehousing",
          isActive: true,
          createdAt: "2024-01-01T00:00:00.000Z",
          updatedAt: "2024-01-01T00:00:00.000Z",
        },
        chambers: [],
        features: [],
        prices: [],
      },
      {
        id: "facility-2",
        ownerId: "owner-2",
        name: "Delta Rural Hub",
        description: "Multi-crop cold room",
        address: "88 Market Road",
        village: "Kaveripattinam",
        district: "Coimbatore",
        state: "Tamil Nadu",
        pincode: "641001",
        latitude: "11.0168",
        longitude: "76.9558",
        phone: null,
        verificationStatus: "PENDING",
        status: "MAINTENANCE",
        totalCapacityKg: "12000",
        availableCapacityKg: "4000",
        minimumBookingKg: "250",
        maximumBookingKg: "3000",
        temperatureMin: "1",
        temperatureMax: "10",
        humidityMin: "50",
        humidityMax: "85",
        powerBackup: false,
        solarPower: true,
        insurance: false,
        loadingFacility: true,
        unloadingFacility: false,
        preCooling: false,
        grading: true,
        packing: false,
        rating: null,
        reviewCount: 0,
        createdAt: "2024-01-05T00:00:00.000Z",
        updatedAt: "2024-01-10T00:00:00.000Z",
        storageTypeId: "storage-type-2",
        storageType: {
          id: "storage-type-2",
          name: "Cold Room",
          slug: "cold-room",
          description: "Controlled atmosphere chamber",
          isActive: true,
          createdAt: "2024-01-01T00:00:00.000Z",
          updatedAt: "2024-01-01T00:00:00.000Z",
        },
        chambers: [],
        features: [],
        prices: [],
      },
    ],
    total: 2,
    page: 1,
    pageSize: 20,
  },
};

const mockDisputesResponse = {
  success: true,
  data: {
    items: [
      {
        id: "dispute-1",
        orderId: "order-1",
        orderNumber: "ORD-1001",
        openedById: "user-1",
        claimantName: "Alpha Farmer",
        status: "OPEN",
        reason: "Delayed delivery",
        description: "The shipment arrived late and quality degraded.",
        resolution: null,
        resolvedAt: null,
        createdAt: "2024-01-11T12:00:00.000Z",
        updatedAt: "2024-01-12T12:00:00.000Z",
      },
      {
        id: "dispute-2",
        orderId: "order-2",
        orderNumber: "ORD-1002",
        openedById: "user-2",
        claimantName: "Beta Buyer",
        status: "UNDER_REVIEW",
        reason: "Incorrect quantity",
        description: "The delivered lot quantity was lower than the agreed amount.",
        resolution: "Reviewing stock records and delivery logs.",
        resolvedAt: null,
        createdAt: "2024-01-08T09:00:00.000Z",
        updatedAt: "2024-01-09T14:00:00.000Z",
      },
    ],
    total: 2,
    page: 1,
    pageSize: 20,
  },
};

const mockDisputeDetailResponse = {
  success: true,
  data: {
    id: "dispute-1",
    orderId: "order-1",
    orderNumber: "ORD-1001",
    openedById: "user-1",
    claimantName: "Alpha Farmer",
    status: "OPEN",
    reason: "Delayed delivery",
    description: "The shipment arrived late and quality degraded.",
    resolution: null,
    resolvedAt: null,
    createdAt: "2024-01-11T12:00:00.000Z",
    updatedAt: "2024-01-12T12:00:00.000Z",
    order: {
      id: "order-1",
      orderNumber: "ORD-1001",
      buyerId: "user-2",
      farmerId: "user-1",
      status: "DELIVERED",
      totalAmount: "3200.00",
      subtotal: "3000.00",
    },
    counterpartyId: "user-2",
  },
};

const mocked = vi.hoisted(() => ({
  request: vi.fn(),
  get: vi.fn(),
  post: vi.fn(),
  authMe: vi.fn(),
}));

function CurrentRoute() {
  const location = useLocation();
  return <output data-testid="current-route">{location.pathname}</output>;
}

vi.mock("axios", () => ({
  default: {
    post: mocked.post,
    create: () => ({
      request: (config: { method?: string; url?: string }) => {
        if (config.method === "get" && config.url === "/auth/me") {
          return mocked.authMe(config);
        }
        return mocked.request(config);
      },
      get: mocked.get,
      post: mocked.post,
      interceptors: { response: { use: vi.fn() }, request: { use: vi.fn() } },
    }),
  },
}));

describe("admin foundation", () => {
  beforeEach(() => {
    localStorage.clear();
    mocked.request.mockReset();
    mocked.get.mockReset();
    mocked.post.mockReset();
    mocked.authMe.mockReset();
    mocked.authMe.mockImplementation(() => {
      const session = JSON.parse(localStorage.getItem("scs-admin-session") ?? "null");
      return Promise.resolve({
        data: {
          data: {
            userId: session?.user?.id ?? "admin-1",
            role: session?.user?.role ?? "ADMIN",
            permissions: [],
          },
        },
      });
    });
  });

  it("renders the login screen for unauthenticated users", () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: /admin sign in/i })).toBeInTheDocument();
    expect(screen.queryByText(/powered by precision technology/i)).not.toBeInTheDocument();
  });

  it("does not render protected pages until /auth/me verifies the stored session", async () => {
    localStorage.setItem(
      "scs-admin-session",
      JSON.stringify({
        user: { ...mockLoginResponse.data.user },
        accessToken: "admin-access-token",
        refreshToken: "admin-refresh-token",
      }),
    );
    let resolveMe!: (response: unknown) => void;
    mocked.authMe.mockReturnValue(
      new Promise((resolve) => {
        resolveMe = resolve;
      }),
    );

    render(
      <MemoryRouter initialEntries={["/admin/dashboard"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(screen.getByRole("status")).toHaveTextContent(/verifying administrator session/i);
    expect(screen.queryByRole("complementary", { name: /sidebar navigation/i })).toBeNull();

    await act(async () => {
      resolveMe({
        data: {
          data: {
            userId: "admin-1",
            role: "ADMIN",
            permissions: [],
          },
        },
      });
    });

    expect(
      await screen.findByRole("complementary", { name: /sidebar navigation/i }),
    ).toBeInTheDocument();
  });

  it("shows unframed audit summaries without KPI cards", async () => {
    localStorage.setItem(
      "scs-admin-session",
      JSON.stringify({
        user: { ...mockLoginResponse.data.user },
        accessToken: "admin-access-token",
        refreshToken: "admin-refresh-token",
      }),
    );
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/audit-logs") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "audit-critical",
                  actorName: "Platform Admin",
                  actorEmail: "admin@example.com",
                  action: "USER_BANNED",
                  entity: "USER",
                  entityId: "user-1",
                  createdAt: "2026-10-16T10:00:00.000Z",
                },
                {
                  id: "audit-warning",
                  actorName: "Platform Admin",
                  actorEmail: "admin@example.com",
                  action: "USER_ROLE_CHANGED",
                  entity: "USER",
                  entityId: "user-2",
                  createdAt: "2026-10-16T10:05:00.000Z",
                },
              ],
              total: 2,
              page: 1,
              pageSize: 20,
              hasMore: false,
            },
          },
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    const { container } = render(
      <MemoryRouter initialEntries={["/admin/audit-logs"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: /system & audit logs/i }),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Total Events")).toBeInTheDocument());
    expect(screen.getByText("Total Events")).toBeInTheDocument();
    expect(screen.getByText("Critical Actions")).toBeInTheDocument();
    expect(screen.getByText("Warning Actions")).toBeInTheDocument();
    expect(container.querySelectorAll(".stat-card")).toHaveLength(0);
    expect(screen.getByText(/user banned/i)).toBeInTheDocument();
  });

  it("navigates through every admin sidebar destination", async () => {
    const adminSession = {
      user: { ...mockLoginResponse.data.user },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };
    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/analytics/platform") {
        return Promise.resolve({ data: mockAnalyticsResponse });
      }
      if (config.method === "get" && config.url === "/admin/settings/market-price/sync/active") {
        return Promise.resolve({ data: { success: true, data: null } });
      }
      if (config.method === "get" && config.url === "/admin/settings/market-price/sync/jobs") {
        return Promise.resolve({
          data: {
            success: true,
            data: { items: [], total: 0, page: 1, pageSize: 10 },
          },
        });
      }
      return Promise.resolve({
        data: { data: { items: [], total: 0, page: 1, pageSize: 20, hasMore: false } },
      });
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/admin/dashboard"]}>
        <AppRoutes />
        <CurrentRoute />
      </MemoryRouter>,
    );

    const sidebar = await screen.findByRole("complementary", { name: /sidebar navigation/i });
    expect(within(sidebar).getByText("CropNext")).toBeInTheDocument();
    expect(within(sidebar).queryByText(/admin vault/i)).not.toBeInTheDocument();
    await user.click(within(sidebar).getByRole("button", { name: /collapse sidebar/i }));
    expect(within(sidebar).getByRole("button", { name: /expand sidebar/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole("button", { name: /sign out/i })).toBeInTheDocument();
    await user.click(within(sidebar).getByRole("button", { name: /expand sidebar/i }));

    const destinations: [string, string][] = [
      ["Dashboard", "/admin/dashboard"],
      ["Users", "/admin/users"],
      ["Facilities", "/admin/facilities"],
      ["Disputes", "/admin/disputes"],
      ["Orders", "/admin/orders"],
      ["Payments", "/admin/payments"],
      ["Transport", "/admin/transport"],
      ["IoT Sensors", "/admin/iot"],
      ["Market Prices", "/admin/market-prices"],
      ["Notifications", "/admin/notifications"],
      ["Analytics", "/admin/analytics"],
      ["Audit Logs", "/admin/audit-logs"],
      ["Settings", "/admin/settings"],
    ];
    const navigation = within(sidebar).getByRole("navigation", { name: /admin navigation/i });

    for (const [label, path] of destinations) {
      const link = within(navigation).getByRole("link", { name: label });
      await user.click(link);
      await waitFor(() => {
        expect(screen.getByTestId("current-route")).toHaveTextContent(path);
        expect(link).toHaveAttribute("aria-current", "page");
      });
    }
  });

  it("allows admin login and shows dashboard content", async () => {
    mocked.request.mockImplementation((config) => {
      if (config.method === "post" && config.url === "/auth/login") {
        return Promise.resolve({ data: mockLoginResponse });
      }

      if (config.method === "get" && config.url === "/analytics/platform") {
        return Promise.resolve({ data: mockAnalyticsResponse });
      }

      return Promise.resolve({ data: { data: null } });
    });

    const user = userEvent.setup();
    const { container } = render(
      <MemoryRouter initialEntries={["/login"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await user.type(
      screen.getByLabelText(/email, phone, username, or login id/i),
      "admin@example.com",
    );
    await user.type(screen.getByLabelText(/password/i), "Password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /platform snapshot/i })).toBeInTheDocument();
    });
    expect(screen.getByRole("heading", { name: /user engagement/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /users by role/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /gmv trend/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /order lifecycle/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /facility status/i })).toBeInTheDocument();
    expect(container.querySelectorAll(".dashboard-area-point")).toHaveLength(7);
    expect(container.querySelector(".dashboard-chart-segment")).toHaveAttribute("tabindex", "0");
    expect(container.querySelector(".dashboard-area-point title")?.textContent).toMatch(
      /₹3,000|₹27,000/,
    );

    mocked.post.mockResolvedValue({ data: { data: { loggedOut: true } } });
    await user.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /admin sign in/i })).toBeInTheDocument();
      expect(mocked.post).toHaveBeenCalledWith(
        "http://localhost:3000/api/v1/auth/logout",
        { refreshToken: "admin-refresh-token" },
        expect.objectContaining({
          headers: expect.objectContaining({ "Content-Type": "application/json" }),
        }),
      );
    });
  });

  it("allows Super Admin login and opens the Admin Panel", async () => {
    mocked.request.mockImplementation((config) => {
      if (config.method === "post" && config.url === "/auth/login") {
        return Promise.resolve({
          data: {
            ...mockLoginResponse,
            data: {
              ...mockLoginResponse.data,
              user: { ...mockLoginResponse.data.user, role: "SUPER_ADMIN" },
            },
          },
        });
      }
      if (config.method === "get" && config.url === "/analytics/platform") {
        return Promise.resolve({ data: mockAnalyticsResponse });
      }
      return Promise.resolve({ data: { data: null } });
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AppRoutes />
      </MemoryRouter>,
    );
    await user.type(
      screen.getByLabelText(/email, phone, username, or login id/i),
      "super@example.com",
    );
    await user.type(screen.getByLabelText(/password/i), "Password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("heading", { name: /platform snapshot/i })).toBeInTheDocument();
  });

  it("blocks non-admin users from the dashboard", async () => {
    localStorage.setItem(
      "scs-admin-session",
      JSON.stringify({
        user: {
          id: "buyer-1",
          name: "Buyer User",
          email: "buyer@example.com",
          phone: null,
          role: "BUYER",
          status: "ACTIVE",
          verificationStatus: "VERIFIED",
          avatarUrl: null,
          createdAt: "2024-01-01T00:00:00.000Z",
          updatedAt: "2024-01-01T00:00:00.000Z",
          lastLoginAt: null,
        },
        accessToken: "buyer-token",
        refreshToken: "buyer-refresh",
      }),
    );

    render(
      <MemoryRouter initialEntries={["/admin/dashboard"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/access denied|forbidden/i)).toBeInTheDocument();
  });

  it("shows the dashboard analytics loading and error states", async () => {
    mocked.request.mockImplementation((config) => {
      if (config.method === "post" && config.url === "/auth/login") {
        return Promise.resolve({ data: mockLoginResponse });
      }

      if (config.method === "get" && config.url === "/analytics/platform") {
        return Promise.reject({
          response: {
            status: 500,
            data: {
              success: false,
              error: { code: "INTERNAL_SERVER_ERROR", message: "Unexpected error" },
            },
          },
        });
      }

      return Promise.resolve({ data: { data: null } });
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await user.type(
      screen.getByLabelText(/email, phone, username, or login id/i),
      "admin@example.com",
    );
    await user.type(screen.getByLabelText(/password/i), "Password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(
      () => {
        expect(
          screen.getByRole("heading", { name: /dashboard data could not be loaded/i }),
        ).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
  });

  it("loads the admin settings control center from the real settings endpoints", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/settings/profile") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              id: "admin-1",
              name: "Platform Admin",
              email: "admin@example.com",
              phone: null,
              role: "ADMIN",
              status: "ACTIVE",
              verificationStatus: "VERIFIED",
              avatarUrl: null,
              createdAt: "2024-01-01T00:00:00.000Z",
              updatedAt: "2024-01-01T00:00:00.000Z",
              lastLoginAt: "2024-01-10T00:00:00.000Z",
            },
          },
        });
      }

      if (config.method === "get" && config.url === "/admin/settings/market-price") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              enabled: true,
              refreshIntervalMin: 15,
              baseUrl: null,
              lastSyncAt: null,
              lastSyncStatus: "SUCCESS",
            },
          },
        });
      }

      if (config.method === "get" && config.url === "/admin/settings/market-price/coverage") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              states: 8,
              districts: 24,
              mandis: 35,
              crops: 12,
              observations: 420,
              latestObservationDate: "2026-10-05T00:00:00.000Z",
              lastSuccessfulSyncAt: "2026-10-06T12:00:00.000Z",
              unmatchedRecords: 3,
            },
          },
        });
      }

      if (config.method === "get" && config.url === "/admin/settings/market-price/sync/active") {
        return Promise.resolve({ data: { success: true, data: null } });
      }

      if (config.method === "get" && config.url === "/admin/settings/market-price/sync/jobs") {
        return Promise.resolve({
          data: { success: true, data: { items: [], total: 0, page: 1, pageSize: 1 } },
        });
      }

      if (config.method === "get" && config.url === "/admin/settings/commissions") {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                name: "BUYER_PLATFORM_FEE",
                type: "PERCENTAGE",
                percentage: 1.5,
                fixedAmount: null,
                isActive: true,
                updatedAt: null,
              },
              {
                name: "FARMER_COMMISSION",
                type: "PERCENTAGE",
                percentage: 2,
                fixedAmount: null,
                isActive: true,
                updatedAt: null,
              },
            ],
          },
        });
      }

      if (config.method === "get" && config.url === "/admin/settings/storage-hub") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              defaultDiscoveryMode: "GEO",
              defaultSelectionRule: "NEAREST",
              allowAutoSelection: true,
              fallbackToNearest: true,
              defaultInventoryBufferPct: 10,
              updatedAt: null,
            },
          },
        });
      }

      if (config.method === "get" && config.url === "/admin/settings/notification-preferences") {
        return Promise.resolve({
          data: {
            success: true,
            data: [],
          },
        });
      }

      if (config.method === "get" && config.url === "/admin/system/health") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              overall: "OPERATIONAL",
              generatedAt: "2024-01-10T00:00:00.000Z",
              subsystems: [
                { name: "API", status: "OPERATIONAL", message: "Healthy" },
                { name: "DATABASE", status: "OPERATIONAL", message: "Healthy" },
                { name: "REDIS", status: "OPERATIONAL", message: "Healthy" },
              ],
            },
          },
        });
      }

      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/settings"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /settings & configuration/i }),
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/profile & account/i)).toBeInTheDocument();
    expect(screen.getByText(/market price source/i)).toBeInTheDocument();
    expect(await screen.findByText("States")).toBeInTheDocument();
    expect(screen.getByText("420")).toBeInTheDocument();
    expect(screen.getByText(/latest observation:/i)).toBeInTheDocument();
    expect(screen.queryByText("Agra Mandi, Agra, Uttar Pradesh")).not.toBeInTheDocument();
  });

  it("loads the selected audit log page when a page number is clicked", async () => {
    const user = userEvent.setup();
    mocked.request.mockImplementation((config) => {
      const page = Number(config.params?.page ?? 1);
      const record = {
        id: `audit-${page}`,
        userId: null,
        actorName: null,
        actorEmail: null,
        action: "PROFILE_UPDATED",
        entity: page === 1 ? "PAGE_ONE_RECORD" : "PAGE_TWO_RECORD",
        entityId: null,
        ipAddress: null,
        userAgent: null,
        oldData: null,
        newData: null,
        reason: null,
        createdAt: "2026-01-10T00:00:00.000Z",
      };
      return Promise.resolve({
        data: {
          success: true,
          data: {
            items: [record],
            total: 60,
            page,
            pageSize: 25,
            hasMore: page < 3,
          },
        },
      });
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <AuditLogsPage />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("PAGE_ONE_RECORD")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Go to page 2" }));
    expect(await screen.findByText("PAGE_TWO_RECORD")).toBeInTheDocument();
    expect(mocked.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "/admin/audit-logs",
        params: expect.objectContaining({ page: 2 }),
      }),
    );
  });

  it("loads user pages with Next and Previous controls", async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      "scs-admin-session",
      JSON.stringify({
        user: { ...mockLoginResponse.data.user, phone: null },
        accessToken: "admin-access-token",
        refreshToken: "admin-refresh-token",
      }),
    );
    mocked.request.mockImplementation((config) => {
      const page = Number(config.params?.page ?? 1);
      const account = {
        id: `user-page-${page}`,
        name: page === 1 ? "Page One User" : "Page Two User",
        email: `page${page}@example.com`,
        phone: null,
        role: "FARMER",
        status: "ACTIVE",
        verificationStatus: "VERIFIED",
        avatarUrl: null,
        createdAt: "2026-01-10T00:00:00.000Z",
        updatedAt: "2026-01-10T00:00:00.000Z",
        lastLoginAt: null,
      };
      return Promise.resolve({
        data: {
          success: true,
          data: {
            items: [account],
            total: 41,
            page,
            pageSize: 20,
            hasMore: page < 3,
          },
        },
      });
    });

    render(
      <ToastProvider>
        <UserManagementPage />
      </ToastProvider>,
    );

    expect(await screen.findByText("Page One User")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Page Two User")).toBeInTheDocument();
    expect(mocked.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "/admin/users",
        params: expect.objectContaining({ page: 2 }),
      }),
    );
    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(await screen.findByText("Page One User")).toBeInTheDocument();
  });

  it("shows system health and clears cache from Advanced Settings", async () => {
    const user = userEvent.setup();
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/system/health") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              overall: "DEGRADED",
              checkedAt: "2026-01-10T00:00:00.000Z",
              subsystems: [
                {
                  name: "DATABASE",
                  status: "OPERATIONAL",
                  message: "connected",
                  checkedAt: "2026-01-10T00:00:00.000Z",
                },
              ],
            },
          },
        });
      }
      if (config.method === "post" && config.url === "/admin/system/cache/clear") {
        return Promise.resolve({
          data: { success: true, data: { performed: true, keysCleared: 3 } },
        });
      }
      if (config.method === "get" && config.url === "/admin/settings/reset/preview") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              changed: [
                {
                  key: "platform:market-price:config",
                  before: { enabled: false },
                  after: { enabled: true },
                },
              ],
              unchanged: ["platform:storage-hub:config"],
            },
          },
        });
      }
      if (config.method === "post" && config.url === "/admin/settings/reset/confirm") {
        return Promise.resolve({
          data: {
            success: true,
            data: { reset: true, changed: 1, deleted: 0, commissionsReset: 6 },
          },
        });
      }
      if (config.method === "get" && config.url === "/admin/settings/market-price") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              source: "LOCAL_DATASTORE",
              enabled: true,
              refreshIntervalMin: 60,
            },
          },
        });
      }
      if (config.method === "get" && config.url === "/market-prices") {
        return Promise.resolve({
          data: { success: true, data: { items: [], total: 0, page: 1, pageSize: 10 } },
        });
      }
      return Promise.resolve({ data: { success: true, data: null } });
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <SettingsPage />
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Advanced" }));

    expect(await screen.findByText("DATABASE")).toBeInTheDocument();
    expect(screen.getByText("Degraded")).toBeInTheDocument();
    expect(screen.getByText("connected")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear cache" }));
    expect(await screen.findByText("Application cache cleared (3 keys).")).toBeInTheDocument();
    expect(mocked.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "post",
        url: "/admin/system/cache/clear",
      }),
    );

    await user.click(screen.getByRole("button", { name: "Review reset" }));
    expect(await screen.findByText("Settings that will change: 1")).toBeInTheDocument();
    expect(screen.getByText("platform:market-price:config")).toBeInTheDocument();
    await user.click(screen.getByLabelText("I understand this action cannot be undone"));
    await user.click(screen.getByRole("button", { name: "Reset settings" }));
    expect(await screen.findByText(/Platform settings reset/)).toBeInTheDocument();
    expect(mocked.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "post",
        url: "/admin/settings/reset/confirm",
        data: { confirmed: true },
      }),
    );
  });

  it("loads the admin user management console from the filtered admin users endpoint", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/users") {
        return Promise.resolve({ data: mockUsersResponse });
      }

      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/users"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /user management/i })).toBeInTheDocument();
    });

    expect(screen.getByText(/alpha farmer/i)).toBeInTheDocument();
    expect(screen.getByText(/beta buyer/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/search name or email/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Role")).toBeInTheDocument();
    expect(screen.getByLabelText("Status")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /add new admin/i })).not.toBeInTheDocument();
  });

  it("shows Add New Admin only to a Super Admin", async () => {
    const user = userEvent.setup();
    const superAdminSession = {
      user: { ...mockLoginResponse.data.user, role: "SUPER_ADMIN" as const, phone: null },
      accessToken: "super-admin-access-token",
      refreshToken: "super-admin-refresh-token",
    };
    localStorage.setItem("scs-admin-session", JSON.stringify(superAdminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "post" && config.url === "/admin/auth/verify-password") {
        return Promise.resolve({ data: { success: true, data: { verified: true } } });
      }
      if (config.method === "get" && config.url === "/admin/users") {
        return Promise.resolve({ data: mockUsersResponse });
      }
      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/users"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole("button", { name: /add new admin/i }));
    expect(
      screen.getByRole("heading", { name: /confirm super admin password/i }),
    ).toBeInTheDocument();
    const passwordInput = screen.getByLabelText(/super admin password/i);
    expect(passwordInput).toHaveAttribute("type", "password");
    await user.type(passwordInput, "correct-password");
    await user.click(screen.getByRole("button", { name: /verify & continue/i }));
    expect(
      await screen.findByRole("heading", { name: /create administrator/i }),
    ).toBeInTheDocument();
    expect(document.getElementById("new-admin-name")).toBeInTheDocument();
    expect(document.getElementById("new-admin-email")).toBeInTheDocument();
  });

  it("shows management actions for standard Admins only to a Super Admin", async () => {
    const superAdminSession = {
      user: { ...mockLoginResponse.data.user, role: "SUPER_ADMIN" as const, phone: null },
      accessToken: "super-admin-access-token",
      refreshToken: "super-admin-refresh-token",
    };
    const managedUsersResponse = {
      success: true,
      data: {
        items: [
          {
            ...mockUsersResponse.data.items[0],
            id: "managed-admin",
            name: "Managed Admin",
            role: "ADMIN",
            email: "managed@example.com",
            phone: null,
          },
          {
            ...mockUsersResponse.data.items[0],
            id: "protected-super",
            name: "Other Super Admin",
            role: "SUPER_ADMIN",
            email: "other-super@example.com",
            phone: null,
          },
        ],
        total: 2,
        page: 1,
        pageSize: 20,
        hasMore: false,
      },
    };
    localStorage.setItem("scs-admin-session", JSON.stringify(superAdminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/users") {
        return Promise.resolve({ data: managedUsersResponse });
      }
      return Promise.resolve({ data: { data: null } });
    });
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={["/admin/users"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Managed Admin")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revoke Sessions" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Block" })).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByRole("heading", { name: "Edit Admin" })).toBeInTheDocument();
    expect(screen.getByDisplayValue("Managed Admin")).toBeInTheDocument();
    expect(screen.getByText("Protected")).toBeInTheDocument();
  });

  it("loads the admin facility management console from the real storage endpoint", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/facilities") {
        return Promise.resolve({ data: mockFacilitiesResponse });
      }

      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/facilities"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /facility management/i })).toBeInTheDocument();
    });

    expect(
      screen.getByRole("heading", { name: /verification status breakdown/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /facility verification status breakdown/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/total storage capacity/i)).toBeInTheDocument();
    expect(screen.getByText(/green valley cold storage/i)).toBeInTheDocument();
    expect(screen.getByText(/delta rural hub/i)).toBeInTheDocument();
    expect(screen.getAllByText(/verification/i).length).toBeGreaterThan(0);
  });

  it("loads the admin dispute management console from the real disputes endpoint", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/disputes") {
        return Promise.resolve({ data: mockDisputesResponse });
      }

      if (config.method === "get" && config.url === "/disputes/dispute-1") {
        return Promise.resolve({ data: mockDisputeDetailResponse });
      }

      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/disputes"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /dispute management/i })).toBeInTheDocument();
    });

    expect(screen.getByRole("img", { name: /dispute status distribution/i })).toBeInTheDocument();
    expect(screen.getByText(/delayed delivery/i)).toBeInTheDocument();
    expect(screen.getByText(/incorrect quantity/i)).toBeInTheDocument();
  });

  it("updates the admin dispute status through the real backend mutation contract", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    const updatedDispute = {
      ...mockDisputeDetailResponse.data,
      status: "UNDER_REVIEW",
      resolution: "Reviewed by support team.",
    };

    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/disputes/dispute-1") {
        return Promise.resolve({ data: mockDisputeDetailResponse });
      }

      if (config.method === "patch" && config.url === "/disputes/dispute-1/status") {
        return Promise.resolve({ data: { data: updatedDispute } });
      }

      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/disputes/dispute-1"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /dispute details/i })).toBeInTheDocument();
    });

    const select = screen.getByLabelText(/status/i);
    await userEvent.selectOptions(select, "UNDER_REVIEW");
    await userEvent.type(screen.getByLabelText(/resolution notes/i), "Reviewed by support team.");
    await userEvent.click(screen.getByRole("button", { name: /update status/i }));

    await waitFor(() => {
      expect(screen.getByText(/dispute status updated successfully/i)).toBeInTheDocument();
    });
  });

  it("loads the admin order management console from the real admin orders endpoint", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/orders") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "order-1",
                  orderNumber: "ORD-2026-001",
                  status: "PENDING",
                  totalAmount: "12500.00",
                  buyer: { id: "buyer-1", name: "Ravi Kumar", email: "ravi@example.com" },
                  farmer: { id: "farmer-1", name: "Sunita Devi", email: "sunita@example.com" },
                  items: [],
                  payments: [],
                  transports: [],
                  createdAt: "2026-01-15T10:00:00.000Z",
                  updatedAt: "2026-01-15T10:00:00.000Z",
                },
              ],
              page: 1,
              pageSize: 20,
              total: 1,
            },
          },
        });
      }

      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/orders"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /order management/i })).toBeInTheDocument();
    });

    expect(screen.getByRole("img", { name: /order status breakdown/i })).toBeInTheDocument();
    expect(screen.getByText(/ORD-2026-001/i)).toBeInTheDocument();
    expect(screen.getByText(/Ravi Kumar/i)).toBeInTheDocument();
  });

  it("loads the admin payment management console from the real admin payments endpoint", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/payments") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "payment-1",
                  paymentNumber: "PAY-2026-001",
                  orderId: "order-1",
                  type: "MARKETPLACE_ORDER",
                  amount: "12500.00",
                  status: "PENDING",
                  currency: "INR",
                  order: {
                    id: "order-1",
                    orderNumber: "ORD-2026-001",
                    status: "PENDING",
                    buyer: { id: "buyer-1", name: "Ravi Kumar" },
                  },
                  createdAt: "2026-01-15T10:00:00.000Z",
                  updatedAt: "2026-01-15T10:00:00.000Z",
                },
              ],
              page: 1,
              pageSize: 20,
              total: 1,
            },
          },
        });
      }

      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/payments"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /payment management/i })).toBeInTheDocument();
    });

    expect(screen.getByRole("img", { name: /payment status distribution/i })).toBeInTheDocument();
    expect(screen.getByText(/PAY-2026-001/i)).toBeInTheDocument();
    expect(screen.getByText(/MARKETPLACE_ORDER/i)).toBeInTheDocument();
  });

  it("loads the admin transport management console from the real admin transports endpoint", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/transports") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "transport-abc-123",
                  orderId: "order-1",
                  transporterId: null,
                  status: "PENDING",
                  quantityKg: "500.00",
                  price: "2500.00",
                  pickupAddress: "Farm Lane, Punjab",
                  deliveryAddress: "Market Road, Delhi",
                  pickupAt: null,
                  deliveredAt: null,
                  order: {
                    id: "order-1",
                    orderNumber: "ORD-2026-001",
                    status: "PENDING",
                    buyer: { id: "buyer-1", name: "Ravi Kumar" },
                    farmer: { id: "farmer-1", name: "Sunita Devi" },
                  },
                  transporter: null,
                  vehicle: null,
                  createdAt: "2026-01-15T10:00:00.000Z",
                  updatedAt: "2026-01-15T10:00:00.000Z",
                },
              ],
              page: 1,
              pageSize: 20,
              total: 1,
            },
          },
        });
      }

      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/transport"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /transport management/i })).toBeInTheDocument();
    });

    expect(screen.getByRole("img", { name: /transport status breakdown/i })).toBeInTheDocument();
    expect(screen.getByText(/ORD-2026-001/i)).toBeInTheDocument();
    expect(screen.getByText(/Ravi Kumar/i)).toBeInTheDocument();
  });

  it("loads the admin IoT monitoring console from the real device and alert endpoints", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/iot/devices") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "device-1",
                  facilityId: "facility-1",
                  facilityName: "Green Valley Cold Storage",
                  chamberId: "chamber-1",
                  chamberName: "Chamber A",
                  deviceId: "DEV-1001",
                  name: "Temp Sensor A",
                  deviceType: "TEMPERATURE",
                  isActive: true,
                  lastSeenAt: "2024-01-20T08:15:00.000Z",
                  createdAt: "2024-01-01T00:00:00.000Z",
                  updatedAt: "2024-01-20T08:15:00.000Z",
                },
              ],
              total: 1,
              page: 1,
              pageSize: 20,
            },
          },
        });
      }

      if (config.method === "get" && config.url === "/iot/alerts") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "alert-1",
                  deviceId: "device-1",
                  deviceName: "Temp Sensor A",
                  facilityId: "facility-1",
                  facilityName: "Green Valley Cold Storage",
                  chamberId: "chamber-1",
                  chamberName: "Chamber A",
                  severity: "CRITICAL",
                  status: "OPEN",
                  title: "High Temperature Alert",
                  message: "Temperature exceeded threshold.",
                  triggeredValue: 12,
                  thresholdValue: 8,
                  resolvedAt: null,
                  createdAt: "2024-01-20T08:10:00.000Z",
                  updatedAt: "2024-01-20T08:10:00.000Z",
                },
              ],
              total: 1,
              page: 1,
              pageSize: 20,
            },
          },
        });
      }

      if (config.method === "get" && config.url === "/iot/telemetry") {
        return Promise.resolve({
          data: { success: true, data: { items: [], total: 0, page: 1, pageSize: 100 } },
        });
      }

      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/iot"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /^iot sensor monitoring$/i, level: 2 }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByRole("heading", { name: /sensor status distribution/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/temp sensor a/i).length).toBeGreaterThan(0);
    await userEvent.setup().click(screen.getByRole("button", { name: /active alerts/i }));
    expect(screen.getAllByText(/high temperature alert/i).length).toBeGreaterThan(0);
  });

  it("loads the admin market price console from the real market-price endpoints", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/market-prices") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "price-1",
                  cropId: "crop-1",
                  cropName: "Tomato",
                  cropSlug: "tomato",
                  varietyId: null,
                  varietyName: null,
                  marketName: "Coimbatore",
                  district: "Coimbatore",
                  state: "Tamil Nadu",
                  minimumPrice: 1800,
                  maximumPrice: 2200,
                  modalPrice: 2050,
                  priceDate: "2024-01-20T00:00:00.000Z",
                  source: "AGMARKNET",
                  isGovernmentData: true,
                  createdAt: "2024-01-20T00:00:00.000Z",
                },
              ],
              total: 1,
              page: 1,
              pageSize: 20,
            },
          },
        });
      }

      if (config.method === "get" && config.url === "/admin/settings/market-price/sync/active") {
        return Promise.resolve({ data: { success: true, data: null } });
      }

      if (config.method === "get" && config.url === "/admin/settings/market-price/sync/jobs") {
        return Promise.resolve({
          data: { success: true, data: { items: [], total: 0, page: 1, pageSize: 10 } },
        });
      }

      if (config.method === "post" && config.url === "/admin/settings/market-price/sync") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              performed: true,
              message: "Market price sync queued",
            },
          },
        });
      }

      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/market-prices"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /^market prices$/i, level: 2 }),
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/tomato/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /agmarknet observation explorer/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("State")).toBeInTheDocument();
    expect(screen.getByLabelText("District")).toBeInTheDocument();
    expect(screen.getByLabelText("City or mandi")).toBeInTheDocument();
    expect(screen.getByLabelText("Crop ID")).toBeInTheDocument();
    expect(screen.getByLabelText("Variety name")).toBeInTheDocument();
    expect(screen.getByLabelText("Observation date")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /add market price|edit price|delete price/i }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText(/coimbatore/i).length).toBeGreaterThan(0);
    expect(screen.getByText("AGMARKNET")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText("State"), "Tamil Nadu");
    await user.type(screen.getByLabelText("District"), "Coimbatore");
    await user.type(screen.getByLabelText("City or mandi"), "Coimbatore");
    await user.type(screen.getByLabelText("Crop name"), "Tomato");
    await user.type(screen.getByLabelText("Crop ID"), "crop-1");
    await user.type(screen.getByLabelText("Variety name"), "Ooty-1");
    await user.type(screen.getByLabelText("Variety ID"), "variety-1");
    await user.type(screen.getByLabelText("Observation date"), "2024-01-20");
    await user.type(screen.getByLabelText("Start date"), "2024-01-01");
    await user.type(screen.getByLabelText("End date"), "2024-01-31");
    await user.type(screen.getByLabelText("Minimum modal price"), "1800");
    await user.type(screen.getByLabelText("Maximum modal price"), "2200");
    await user.selectOptions(screen.getByLabelText("Sort observations"), "modalPrice:asc");
    await user.click(screen.getByRole("button", { name: /search observations/i }));

    await waitFor(() => {
      expect(mocked.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: "get",
          url: "/market-prices",
          params: expect.objectContaining({
            state: "Tamil Nadu",
            district: "Coimbatore",
            marketName: "Coimbatore",
            cropName: "Tomato",
            cropId: "crop-1",
            varietyName: "Ooty-1",
            varietyId: "variety-1",
            observationDate: "2024-01-20",
            startDate: "2024-01-01",
            endDate: "2024-01-31",
            minPrice: 1800,
            maxPrice: 2200,
            sortBy: "modalPrice",
            sortOrder: "asc",
          }),
        }),
      );
    });

    await user.click(screen.getByRole("button", { name: /force sync now/i }));
    await waitFor(() => {
      expect(mocked.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: "post",
          url: "/admin/settings/market-price/sync",
        }),
      );
    });
  });

  it("loads the admin notification monitoring console from the real notification endpoints", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/notifications") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              notifications: [
                {
                  id: "notification-1",
                  type: "IOT",
                  title: "Cold-chain alert",
                  message: "Temperature exceeded threshold in Chamber A.",
                  data: { severity: "CRITICAL" },
                  isRead: false,
                  createdAt: "2024-01-20T08:11:00.000Z",
                },
              ],
              total: 1,
              page: 1,
              limit: 20,
              hasMore: false,
            },
          },
        });
      }

      if (config.method === "get" && config.url === "/notifications/unread/count") {
        return Promise.resolve({
          data: {
            success: true,
            data: { unreadCount: 1 },
          },
        });
      }

      return Promise.resolve({ data: { data: null } });
    });

    const { container } = render(
      <MemoryRouter initialEntries={["/admin/notifications"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /^notifications center$/i, level: 2 }),
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/unread notifications/i)).toBeInTheDocument();
    expect(screen.getByText(/total notifications/i)).toBeInTheDocument();
    expect(container.querySelectorAll(".stat-card")).toHaveLength(0);
    expect(screen.queryByRole("img", { name: /distribution/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^All\b/ })).toBeInTheDocument();
    expect(screen.getByText(/cold-chain alert/i)).toBeInTheDocument();
  });

  it("loads the real admin platform analytics dashboard from the analytics endpoint", async () => {
    const adminSession = {
      user: {
        ...mockLoginResponse.data.user,
        phone: null,
      },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };

    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/analytics/platform") {
        return Promise.resolve({ data: mockAnalyticsResponse });
      }

      return Promise.resolve({ data: { data: null } });
    });

    const { container } = render(
      <MemoryRouter initialEntries={["/admin/analytics"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /^platform analytics$/i, level: 2 }),
      ).toBeInTheDocument();
    });

    expect(screen.getByRole("heading", { name: /users by role/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /platform gmv/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /storage capacity/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /platform activity/i })).toBeInTheDocument();
    expect(container.querySelectorAll(".analytics-area-point")).toHaveLength(7);
    expect(
      container.querySelectorAll(".analytics-chart-panel--users .analytics-donut-segment"),
    ).toHaveLength(5);
    expect(container.querySelectorAll(".analytics-activity-bar")).toHaveLength(6);
    expect(container.querySelector(".analytics-donut-segment title")?.textContent).toContain(
      "Farmers: 80 users (53.3%)",
    );
    expect(container.querySelector(".analytics-area-point")).toHaveAttribute("tabindex", "0");
    expect(container.querySelector(".analytics-activity-bar")).toHaveAttribute("tabindex", "0");
  });

  it("shows order status update form for orders with allowed transitions", async () => {
    const adminSession = {
      user: { ...mockLoginResponse.data.user, phone: null },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };
    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/orders") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "order-1",
                  orderNumber: "ORD-2026-001",
                  status: "PENDING",
                  totalAmount: "12500.00",
                  buyer: { id: "buyer-1", name: "Ravi Kumar", email: "ravi@example.com" },
                  farmer: { id: "farmer-1", name: "Sunita Devi", email: "sunita@example.com" },
                  items: [],
                  payments: [],
                  transports: [],
                  createdAt: "2026-01-15T10:00:00.000Z",
                  updatedAt: "2026-01-15T10:00:00.000Z",
                },
              ],
              page: 1,
              pageSize: 20,
              total: 1,
            },
          },
        });
      }
      if (config.method === "get" && config.url === "/admin/orders/order-1") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              id: "order-1",
              orderNumber: "ORD-2026-001",
              status: "PENDING",
              totalAmount: "12500.00",
              buyer: { id: "buyer-1", name: "Ravi Kumar", email: "ravi@example.com" },
              farmer: { id: "farmer-1", name: "Sunita Devi", email: "sunita@example.com" },
              items: [],
              payments: [],
              transports: [],
              createdAt: "2026-01-15T10:00:00.000Z",
              updatedAt: "2026-01-15T10:00:00.000Z",
            },
          },
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/orders"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /order management/i })).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole("button", { name: /view/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/update status/i)).toBeInTheDocument();
    });
  });

  it("shows payment status update form for payments with allowed transitions", async () => {
    const user = userEvent.setup();
    const adminSession = {
      user: { ...mockLoginResponse.data.user, phone: null },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };
    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    const paymentRecord = {
      id: "payment-1",
      paymentNumber: "PAY-2026-001",
      orderId: "order-1",
      type: "MARKETPLACE_ORDER",
      amount: "12500.00",
      refundedAmount: "250.00",
      status: "PENDING",
      currency: "INR",
      order: {
        id: "order-1",
        orderNumber: "ORD-2026-001",
        status: "PENDING",
        buyer: { id: "buyer-1", name: "Ravi Kumar" },
        escrowAccount: {
          status: "FROZEN",
          totalAmount: "12500.00",
          heldAmount: "10000.00",
          releasedAmount: "2000.00",
          refundedAmount: "500.00",
          holdReceiptNumber: "HOLD-001",
          fullyReleasedAt: null,
          frozenAt: "2026-01-15T10:00:00.000Z",
          freezeReason: "Weight variance under review",
          disputeReason: null,
        },
      },
      createdAt: "2026-01-15T10:00:00.000Z",
      updatedAt: "2026-01-15T10:00:00.000Z",
    };
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/payments") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [paymentRecord],
              page: 1,
              pageSize: 20,
              total: 1,
            },
          },
        });
      }
      if (config.method === "get" && config.url === "/admin/payments/payment-1") {
        return Promise.resolve({
          data: {
            success: true,
            data: paymentRecord,
          },
        });
      }
      if (config.method === "patch" && config.url === "/admin/payments/payment-1/status") {
        return Promise.resolve({
          data: { success: true, data: { ...paymentRecord, status: config.data.status } },
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/payments"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /payment management/i })).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole("button", { name: /view/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/update status/i)).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText("Update Status");
    expect(
      within(statusSelect).queryByRole("option", { name: "REFUNDED" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Escrow ledger" })).toHaveTextContent("HOLD-001");
    expect(screen.getByRole("region", { name: "Escrow ledger" })).toHaveTextContent(
      "Weight variance under review",
    );
    expect(screen.getByText("Refunded: ₹250")).toBeInTheDocument();

    await user.selectOptions(statusSelect, "PROCESSING");
    await user.type(screen.getByLabelText(/audit reason/i), "Provider reconciliation confirmed");
    await user.type(screen.getByLabelText(/authenticator code/i), "123456");
    await user.click(screen.getByRole("button", { name: "Update Status" }));

    await waitFor(() => {
      expect(mocked.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: "patch",
          url: "/admin/payments/payment-1/status",
          data: { status: "PROCESSING" },
          headers: expect.objectContaining({
            "x-audit-reason": "Provider reconciliation confirmed",
            "x-mfa-code": "123456",
          }),
        }),
      );
    });
  });

  it("shows transport status update form for transports with allowed transitions", async () => {
    const adminSession = {
      user: { ...mockLoginResponse.data.user, phone: null },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };
    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/transports") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "transport-abc-123",
                  orderId: "order-1",
                  transporterId: null,
                  status: "PENDING",
                  quantityKg: "500.00",
                  price: "2500.00",
                  pickupAddress: "Farm Lane, Punjab",
                  deliveryAddress: "Market Road, Delhi",
                  pickupAt: null,
                  deliveredAt: null,
                  order: {
                    id: "order-1",
                    orderNumber: "ORD-2026-001",
                    status: "PENDING",
                    buyer: { id: "buyer-1", name: "Ravi Kumar" },
                    farmer: { id: "farmer-1", name: "Sunita Devi" },
                  },
                  transporter: null,
                  vehicle: null,
                  createdAt: "2026-01-15T10:00:00.000Z",
                  updatedAt: "2026-01-15T10:00:00.000Z",
                },
              ],
              page: 1,
              pageSize: 20,
              total: 1,
            },
          },
        });
      }
      if (config.method === "get" && config.url === "/admin/transports/transport-abc-123") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              id: "transport-abc-123",
              orderId: "order-1",
              transporterId: null,
              status: "PENDING",
              quantityKg: "500.00",
              price: "2500.00",
              pickupAddress: "Farm Lane, Punjab",
              deliveryAddress: "Market Road, Delhi",
              pickupAt: null,
              deliveredAt: null,
              order: {
                id: "order-1",
                orderNumber: "ORD-2026-001",
                status: "PENDING",
                buyer: { id: "buyer-1", name: "Ravi Kumar" },
                farmer: { id: "farmer-1", name: "Sunita Devi" },
              },
              transporter: null,
              vehicle: null,
              createdAt: "2026-01-15T10:00:00.000Z",
              updatedAt: "2026-01-15T10:00:00.000Z",
            },
          },
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/transport"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /transport management/i })).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole("button", { name: /view/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/update status/i)).toBeInTheDocument();
    });
  });

  it("handles order API errors with retry functionality", async () => {
    const adminSession = {
      user: { ...mockLoginResponse.data.user, phone: null },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };
    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));

    let callCount = 0;
    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/orders") {
        callCount++;
        if (callCount === 1) {
          return Promise.reject({
            response: {
              status: 500,
              data: {
                success: false,
                error: { code: "INTERNAL_SERVER_ERROR", message: "Service unavailable" },
              },
            },
          });
        }
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [],
              page: 1,
              pageSize: 20,
              total: 0,
            },
          },
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/orders"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /orders could not be loaded/i }),
      ).toBeInTheDocument();
    });

    const retryButton = screen.getByRole("button", { name: /retry/i });
    await userEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText(/no orders found/i)).toBeInTheDocument();
    });
  });

  it("displays empty state for orders with no results", async () => {
    const adminSession = {
      user: { ...mockLoginResponse.data.user, phone: null },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };
    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));

    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/orders") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [],
              page: 1,
              pageSize: 20,
              total: 0,
            },
          },
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/orders"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/no orders found/i)).toBeInTheDocument();
    });
  });

  it("handles backend rejection of invalid order status transition", async () => {
    const adminSession = {
      user: { ...mockLoginResponse.data.user, phone: null },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };
    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));

    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/orders") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "order-1",
                  orderNumber: "ORD-2026-001",
                  status: "COMPLETED",
                  totalAmount: "12500.00",
                  buyer: { id: "buyer-1", name: "Ravi Kumar", email: "ravi@example.com" },
                  farmer: { id: "farmer-1", name: "Sunita Devi", email: "sunita@example.com" },
                  items: [],
                  payments: [],
                  transports: [],
                  createdAt: "2026-01-15T10:00:00.000Z",
                  updatedAt: "2026-01-15T10:00:00.000Z",
                },
              ],
              page: 1,
              pageSize: 20,
              total: 1,
            },
          },
        });
      }
      if (config.method === "get" && config.url === "/admin/orders/order-1") {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              id: "order-1",
              orderNumber: "ORD-2026-001",
              status: "COMPLETED",
              totalAmount: "12500.00",
              buyer: { id: "buyer-1", name: "Ravi Kumar", email: "ravi@example.com" },
              farmer: { id: "farmer-1", name: "Sunita Devi", email: "sunita@example.com" },
              items: [],
              payments: [],
              transports: [],
              createdAt: "2026-01-15T10:00:00.000Z",
              updatedAt: "2026-01-15T10:00:00.000Z",
            },
          },
        });
      }
      if (config.method === "patch" && config.url === "/admin/orders/order-1/status") {
        return Promise.reject({
          response: {
            status: 400,
            data: {
              success: false,
              error: {
                code: "INVALID_STATE_TRANSITION",
                message: "Cannot transition from COMPLETED to PENDING",
              },
            },
          },
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/orders"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /order management/i })).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole("button", { name: /view/i }));

    await waitFor(() => {
      expect(screen.getByText(/no further admin status transitions/i)).toBeInTheDocument();
    });
  });

  it("filters payments by status", async () => {
    const adminSession = {
      user: { ...mockLoginResponse.data.user, phone: null },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };
    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));

    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/payments") {
        if (config.params?.status === "SUCCESS") {
          return Promise.resolve({
            data: {
              success: true,
              data: {
                items: [
                  {
                    id: "payment-2",
                    paymentNumber: "PAY-2026-002",
                    orderId: "order-2",
                    type: "MARKETPLACE_ORDER",
                    amount: "5000.00",
                    status: "SUCCESS",
                    currency: "INR",
                    order: {
                      id: "order-2",
                      orderNumber: "ORD-2026-002",
                      status: "SUCCESS",
                      buyer: { id: "buyer-2", name: "Priya Singh" },
                    },
                    createdAt: "2026-01-16T10:00:00.000Z",
                    updatedAt: "2026-01-16T10:00:00.000Z",
                  },
                ],
                page: 1,
                pageSize: 20,
                total: 1,
              },
            },
          });
        }
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "payment-1",
                  paymentNumber: "PAY-2026-001",
                  orderId: "order-1",
                  type: "MARKETPLACE_ORDER",
                  amount: "12500.00",
                  status: "PENDING",
                  currency: "INR",
                  order: {
                    id: "order-1",
                    orderNumber: "ORD-2026-001",
                    status: "PENDING",
                    buyer: { id: "buyer-1", name: "Ravi Kumar" },
                  },
                  createdAt: "2026-01-15T10:00:00.000Z",
                  updatedAt: "2026-01-15T10:00:00.000Z",
                },
              ],
              page: 1,
              pageSize: 20,
              total: 1,
            },
          },
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/payments"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /payment management/i })).toBeInTheDocument();
    });

    expect(screen.getByText(/PAY-2026-001/i)).toBeInTheDocument();

    const statusFilter = screen.getByLabelText(/payment status filter/i);
    await userEvent.selectOptions(statusFilter, "SUCCESS");

    await waitFor(() => {
      expect(screen.getByText(/PAY-2026-002/i)).toBeInTheDocument();
      expect(screen.queryByText(/PAY-2026-001/i)).not.toBeInTheDocument();
    });
  });

  it("filters transports by status", async () => {
    const adminSession = {
      user: { ...mockLoginResponse.data.user, phone: null },
      accessToken: "admin-access-token",
      refreshToken: "admin-refresh-token",
    };
    localStorage.setItem("scs-admin-session", JSON.stringify(adminSession));

    mocked.request.mockImplementation((config) => {
      if (config.method === "get" && config.url === "/admin/transports") {
        if (config.params?.status === "DELIVERED") {
          return Promise.resolve({
            data: {
              success: true,
              data: {
                items: [
                  {
                    id: "transport-xyz-789",
                    orderId: "order-2",
                    transporterId: "transporter-1",
                    status: "DELIVERED",
                    quantityKg: "300.00",
                    price: "1500.00",
                    pickupAddress: "Farm B, Karnataka",
                    deliveryAddress: "Market B, Bangalore",
                    pickupAt: "2026-01-16T08:00:00.000Z",
                    deliveredAt: "2026-01-16T14:00:00.000Z",
                    order: {
                      id: "order-2",
                      orderNumber: "ORD-2026-002",
                      status: "DELIVERED",
                      buyer: { id: "buyer-2", name: "Priya Singh" },
                      farmer: { id: "farmer-2", name: "Kumar Reddy" },
                    },
                    transporter: { id: "transporter-1", companyName: "Fast Logistics" },
                    vehicle: {
                      id: "vehicle-1",
                      vehicleNumber: "KA-01-AB-1234",
                      vehicleType: "TRUCK",
                    },
                    createdAt: "2026-01-16T07:00:00.000Z",
                    updatedAt: "2026-01-16T14:00:00.000Z",
                  },
                ],
                page: 1,
                pageSize: 20,
                total: 1,
              },
            },
          });
        }
        return Promise.resolve({
          data: {
            success: true,
            data: {
              items: [
                {
                  id: "transport-abc-123",
                  orderId: "order-1",
                  transporterId: null,
                  status: "PENDING",
                  quantityKg: "500.00",
                  price: "2500.00",
                  pickupAddress: "Farm Lane, Punjab",
                  deliveryAddress: "Market Road, Delhi",
                  pickupAt: null,
                  deliveredAt: null,
                  order: {
                    id: "order-1",
                    orderNumber: "ORD-2026-001",
                    status: "PENDING",
                    buyer: { id: "buyer-1", name: "Ravi Kumar" },
                    farmer: { id: "farmer-1", name: "Sunita Devi" },
                  },
                  transporter: null,
                  vehicle: null,
                  createdAt: "2026-01-15T10:00:00.000Z",
                  updatedAt: "2026-01-15T10:00:00.000Z",
                },
              ],
              page: 1,
              pageSize: 20,
              total: 1,
            },
          },
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter initialEntries={["/admin/transport"]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /transport management/i })).toBeInTheDocument();
    });

    expect(screen.getByText(/ORD-2026-001/i)).toBeInTheDocument();

    const statusFilter = screen.getByLabelText(/transport status filter/i);
    await userEvent.selectOptions(statusFilter, "DELIVERED");

    await waitFor(() => {
      expect(screen.getByText(/ORD-2026-002/i)).toBeInTheDocument();
      expect(screen.queryByText(/ORD-2026-001/i)).not.toBeInTheDocument();
    });
  });
});
