import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotificationManagementPage } from "../pages/notifications/NotificationManagementPage";
import { IotManagementPage } from "../pages/iot/IotManagementPage";
import { FpoPayoutManagementPage } from "../pages/fpo/FpoPayoutManagementPage";

const api = vi.hoisted(() => ({
  fetchNotifications: vi.fn(),
  fetchUnreadCount: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
  fetchDevices: vi.fn(),
  fetchAlerts: vi.fn(),
  fetchTelemetry: vi.fn(),
  updateAlertStatus: vi.fn(),
  fetchAdminFpoPayouts: vi.fn(),
  fetchAdminFpoOrganizations: vi.fn(),
  reviewAdminFpoPayout: vi.fn(),
  recordAdminFpoPayout: vi.fn(),
  createAdminFpoOrganization: vi.fn(),
  updateAdminFpoVerification: vi.fn(),
}));

vi.mock("@/api/client", () => api);

describe("admin notification and IoT actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchNotifications.mockResolvedValue({
      notifications: [
        {
          id: "notification-1",
          type: "ORDER",
          title: "New order",
          message: "An order was placed.",
          isRead: false,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      total: 1,
      page: 1,
      limit: 50,
    });
    api.fetchUnreadCount.mockResolvedValue({ unreadCount: 1 });
    api.markNotificationRead.mockResolvedValue({ id: "notification-1", isRead: true });
    api.markAllNotificationsRead.mockResolvedValue({ markedCount: 1 });
    api.fetchDevices.mockResolvedValue({ items: [], total: 0 });
    api.fetchAlerts.mockResolvedValue({
      items: [
        {
          id: "alert-1",
          deviceId: "device-1",
          severity: "WARNING",
          status: "OPEN",
          title: "High temperature",
          message: "Temperature exceeded the configured limit.",
          triggeredValue: 9,
          thresholdValue: 8,
          resolvedAt: null,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      total: 1,
    });
    api.fetchTelemetry.mockResolvedValue({ items: [], total: 0 });
    api.updateAlertStatus.mockResolvedValue({
      id: "alert-1",
      deviceId: "device-1",
      severity: "WARNING",
      status: "ACKNOWLEDGED",
      title: "High temperature",
      message: "Temperature exceeded the configured limit.",
      triggeredValue: 9,
      thresholdValue: 8,
      resolvedAt: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    api.fetchAdminFpoOrganizations.mockResolvedValue([]);
    api.fetchAdminFpoPayouts.mockResolvedValue([]);
    api.reviewAdminFpoPayout.mockResolvedValue({});
    api.recordAdminFpoPayout.mockResolvedValue({});
  });

  it("marks a notification read through the API and updates the inbox", async () => {
    const user = userEvent.setup();
    render(<NotificationManagementPage />);

    await screen.findByText("New order");
    await user.click(screen.getByRole("button", { name: "Mark as read" }));

    await waitFor(() => {
      expect(api.markNotificationRead).toHaveBeenCalledWith("notification-1");
    });
    expect(screen.queryByRole("button", { name: "Mark as read" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "✓ Mark All as Read" })).toBeDisabled();
  });

  it("marks all notifications read through the API", async () => {
    const user = userEvent.setup();
    render(<NotificationManagementPage />);

    await screen.findByText("New order");
    await user.click(screen.getByRole("button", { name: "✓ Mark All as Read" }));

    await waitFor(() => {
      expect(api.markAllNotificationsRead).toHaveBeenCalledOnce();
    });
    expect(screen.queryByRole("button", { name: "Mark as read" })).not.toBeInTheDocument();
  });

  it("acknowledges an IoT alert through the API and updates its status", async () => {
    const user = userEvent.setup();
    render(<IotManagementPage />);

    await screen.findByRole("button", { name: /Active Alerts/ });
    await user.click(screen.getByRole("button", { name: /Active Alerts/ }));
    await screen.findByText("High temperature");
    await user.click(screen.getByRole("button", { name: "✓ Acknowledge Alert" }));

    await waitFor(() => {
      expect(api.updateAlertStatus).toHaveBeenCalledWith("alert-1", {
        status: "ACKNOWLEDGED",
      });
    });
    expect(screen.queryByRole("button", { name: "✓ Acknowledge Alert" })).not.toBeInTheDocument();
    expect(screen.getByText("ACKNOWLEDGED")).toBeInTheDocument();
  });

  it("reviews an FPO payout with a required note", async () => {
    api.fetchAdminFpoPayouts.mockResolvedValue([
      {
        id: "payout-1",
        amount: "250.00",
        currency: "INR",
        reason: "Produce settlement",
        status: "PENDING",
        reviewNote: null,
        paymentReference: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        fpo: { id: "fpo-1", name: "Farmers Union" },
        member: { id: "member-1", name: "Asha", phone: null, email: null },
        requestedBy: { id: "manager-1", name: "FPO Manager" },
      },
    ]);
    const user = userEvent.setup();
    render(<FpoPayoutManagementPage />);

    await screen.findByText("Farmers Union");
    await user.type(screen.getByLabelText("Review note for Asha"), "Verified produce records");
    await user.click(screen.getByRole("button", { name: "Approve" }));

    await waitFor(() => {
      expect(api.reviewAdminFpoPayout).toHaveBeenCalledWith("payout-1", {
        status: "APPROVED",
        reviewNote: "Verified produce records",
      });
    });
  });

  it("records an approved manual transfer only with an external reference", async () => {
    api.fetchAdminFpoPayouts.mockResolvedValue([
      {
        id: "payout-2",
        amount: "125.00",
        currency: "INR",
        reason: "Produce settlement",
        status: "APPROVED",
        reviewNote: "Reviewed",
        paymentReference: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        fpo: { id: "fpo-1", name: "Farmers Union" },
        member: { id: "member-2", name: "Ravi", phone: null, email: null },
        requestedBy: { id: "manager-1", name: "FPO Manager" },
      },
    ]);
    const user = userEvent.setup();
    render(<FpoPayoutManagementPage />);

    await screen.findByText("Farmers Union");
    await user.selectOptions(screen.getByLabelText("Payout status"), "APPROVED");
    await screen.findByRole("button", { name: "Record paid" });
    await user.type(screen.getByLabelText("Manual payment reference for Ravi"), "NEFT-123");
    await user.click(screen.getByRole("button", { name: "Record paid" }));

    await waitFor(() => {
      expect(api.recordAdminFpoPayout).toHaveBeenCalledWith("payout-2", {
        paymentReference: "NEFT-123",
      });
    });
  });
});
