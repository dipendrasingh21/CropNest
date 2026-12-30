import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  PublicUserDto,
  MarketPriceConfigDto,
  StorageHubConfigDto,
  CommissionUpdateRequest,
  CommissionType,
  SystemHealthSubsystemDto,
  NotificationCategory,
  NotificationChannel,
  NotificationPreferenceDto,
  NotificationPreferenceUpdateDto,
} from "@scs/shared-types";
import {
  getAdminProfile,
  updateAdminProfile,
  changeAdminPassword,
  revokeAllAdminSessions,
  getMarketPriceConfig,
  updateMarketPriceConfig,
  syncMarketPricesNow,
  getActiveMarketPriceSyncJob,
  getMarketPriceSyncJobs,
  getMarketPriceCoverage,
  getStorageHubConfig,
  updateStorageHubConfig,
  getCommissionConfig,
  updateCommissionConfig,
  getSystemHealth,
  getNotificationPreferences,
  updateNotificationPreferences,
  clearAppCacheAdmin,
  resetSettingsPreview,
  resetSettingsConfirm,
} from "@/api/client";
import { AdminCard } from "@/components/AdminCard";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DangerConfirmDialog } from "@/components/DangerConfirmDialog";
import { StatusBadge } from "@/components/StatusBadge";
import { Toggle } from "@/components/Toggle";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { ErrorState } from "@/components/ErrorState";
import { clearStoredSession } from "@/utils/session";

type AlertType = "success" | "error" | "warning" | "info";

interface AlertBannerState {
  type: AlertType;
  message: string;
}

const COMMISSION_KEYS = [
  "BUYER_PLATFORM_FEE",
  "FARMER_COMMISSION",
  "MARKETPLACE_COMMISSION",
  "TRANSPORT_PLATFORM_FEE",
  "STORAGE_SERVICE_FEE",
  "DEFAULT_TRANSACTION_FEE",
] as const;

const COMMISSION_LABELS: Record<string, string> = {
  BUYER_PLATFORM_FEE: "Buyer Platform Fee",
  FARMER_COMMISSION: "Farmer Commission",
  MARKETPLACE_COMMISSION: "Marketplace Commission",
  TRANSPORT_PLATFORM_FEE: "Transport Platform Fee",
  STORAGE_SERVICE_FEE: "Storage Service Fee",
  DEFAULT_TRANSACTION_FEE: "Default Transaction Fee",
};

const HEALTH_SUBSYSTEM_ORDER: Array<SystemHealthSubsystemDto["name"]> = [
  "API",
  "DATABASE",
  "REDIS",
  "NOTIFICATION",
  "ANALYTICS",
  "MARKET_PRICE",
  "IOT",
];

function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "Never";
  const d = typeof value === "string" ? new Date(value) : value;
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name: string): string {
  if (!name) return "AD";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? "";
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts[parts.length - 1] ?? "";
  return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
}

function AlertBanner({
  type,
  message,
  onClose,
}: {
  type: AlertType;
  message: string;
  onClose?: () => void;
}) {
  return (
    <div className={`alert-banner alert-banner--${type}`}>
      <div className="alert-banner-content">
        <div style={{ fontWeight: 600 }}>{message}</div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="modal-close-btn"
          aria-label="Dismiss"
          style={{ padding: 0 }}
        >
          ✕
        </button>
      )}
    </div>
  );
}

export function SettingsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<string>("market");

  const [profileAlert, setProfileAlert] = useState<AlertBannerState | null>(null);
  const [passwordAlert, setPasswordAlert] = useState<AlertBannerState | null>(null);
  const [marketAlert, setMarketAlert] = useState<AlertBannerState | null>(null);
  const [feesAlert, setFeesAlert] = useState<AlertBannerState | null>(null);
  const [storageAlert, setStorageAlert] = useState<AlertBannerState | null>(null);
  const [advancedAlert, setAdvancedAlert] = useState<AlertBannerState | null>(null);

  const tabs = [
    { key: "market", label: "Market Prices" },
    { key: "profile", label: "Profile & Account" },
    { key: "fees", label: "Commission & Fees" },
    { key: "storage", label: "Storage & Hub" },
    { key: "notifications", label: "Notifications" },
    { key: "advanced", label: "Advanced" },
  ];

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">Settings & Configuration</h2>
            <p className="page-header-subtitle">
              Platform settings, account management, and system configuration
            </p>
          </div>
        </div>
      </div>

      <div className="tab-bar" style={{ marginBottom: 24 }}>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            className={`tab-button ${activeTab === tab.key ? "tab-button--active" : ""}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "profile" && (
        <ProfileTab
          profileAlert={profileAlert}
          setProfileAlert={setProfileAlert}
          passwordAlert={passwordAlert}
          setPasswordAlert={setPasswordAlert}
          queryClient={queryClient}
        />
      )}
      {activeTab === "market" && (
        <MarketTab alert={marketAlert} setAlert={setMarketAlert} queryClient={queryClient} />
      )}
      {activeTab === "fees" && (
        <FeesTab alert={feesAlert} setAlert={setFeesAlert} queryClient={queryClient} />
      )}
      {activeTab === "storage" && (
        <StorageTab alert={storageAlert} setAlert={setStorageAlert} queryClient={queryClient} />
      )}
      {activeTab === "notifications" && <NotificationPreferencesTab />}
      {activeTab === "advanced" && (
        <AdvancedTab alert={advancedAlert} setAlert={setAdvancedAlert} queryClient={queryClient} />
      )}
    </div>
  );
}

const NOTIFICATION_CATEGORIES: Array<{ value: NotificationCategory; label: string }> = [
  { value: "NEW_ORDERS", label: "New orders" },
  { value: "NEW_BOOKINGS", label: "New bookings" },
  { value: "PAYMENTS", label: "Payments" },
  { value: "DISPUTES", label: "Disputes" },
  { value: "TRANSPORT", label: "Transport" },
  { value: "IOT_ALERTS", label: "IoT alerts" },
  { value: "SYSTEM_ALERTS", label: "System alerts" },
  { value: "SECURITY_ALERTS", label: "Security alerts" },
];

const NOTIFICATION_CHANNELS: NotificationChannel[] = ["EMAIL", "SMS", "PUSH"];

function NotificationPreferencesTab() {
  const queryClient = useQueryClient();
  const queryKey = ["notification-preferences"];
  const preferencesQuery = useQuery({
    queryKey,
    queryFn: getNotificationPreferences,
  });
  const updateMutation = useMutation<
    NotificationPreferenceDto[],
    Error,
    NotificationPreferenceUpdateDto
  >({
    mutationFn: (preference) => updateNotificationPreferences([preference]),
    onSuccess: (updated, input) => {
      const saved = updated[0];
      if (!saved) return;
      queryClient.setQueryData<NotificationPreferenceDto[]>(queryKey, (current = []) => [
        ...current.filter(
          (item) => item.category !== input.category || item.channel !== input.channel,
        ),
        saved,
      ]);
    },
  });

  if (preferencesQuery.isLoading) {
    return <LoadingSkeleton lines={5} />;
  }
  if (preferencesQuery.error) {
    return (
      <ErrorState
        title="Notification preferences could not be loaded"
        message={preferencesQuery.error.message}
        onRetry={() => void preferencesQuery.refetch()}
      />
    );
  }

  const preferences = preferencesQuery.data ?? [];
  return (
    <AdminCard title="Notification Preferences">
      <p className="page-subtitle">
        Configure which event categories send email notifications. SMS and push delivery are not
        configured for this deployment.
      </p>
      {updateMutation.error && (
        <div role="alert" className="alert-banner alert-banner--error">
          {updateMutation.error.message}
        </div>
      )}
      <div className="data-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Event</th>
              {NOTIFICATION_CHANNELS.map((channel) => (
                <th key={channel}>{channel}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {NOTIFICATION_CATEGORIES.map((category) => (
              <tr key={category.value}>
                <th scope="row">{category.label}</th>
                {NOTIFICATION_CHANNELS.map((channel) => {
                  const preference = preferences.find(
                    (item) => item.category === category.value && item.channel === channel,
                  );
                  const configured = preference?.configured ?? channel === "EMAIL";
                  return (
                    <td key={channel}>
                      {configured ? (
                        <Toggle
                          checked={preference?.enabled ?? false}
                          disabled={updateMutation.isPending}
                          label={preference?.enabled ? "On" : "Off"}
                          onChange={(enabled) =>
                            updateMutation.mutate({
                              category: category.value,
                              channel,
                              enabled,
                            })
                          }
                        />
                      ) : (
                        <span className="status-badge status-badge--muted">Not configured</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminCard>
  );
}

function AdvancedTab({
  alert,
  setAlert,
  queryClient,
}: {
  alert: AlertBannerState | null;
  setAlert: (alert: AlertBannerState | null) => void;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const [resetOpen, setResetOpen] = useState(false);
  const healthQuery = useQuery({
    queryKey: ["admin-system-health"],
    queryFn: getSystemHealth,
  });
  const resetPreviewQuery = useQuery({
    queryKey: ["admin-settings-reset-preview"],
    queryFn: resetSettingsPreview,
    enabled: resetOpen,
  });

  const clearCacheMutation = useMutation({
    mutationFn: clearAppCacheAdmin,
    onSuccess: (result) => {
      setAlert({
        type: result.performed ? "success" : "warning",
        message: result.performed
          ? `Application cache cleared${result.keysCleared === undefined ? "." : ` (${result.keysCleared} keys).`}`
          : result.reason || "Cache clearing was not performed.",
      });
    },
    onError: (error: Error) => {
      setAlert({ type: "error", message: error.message || "Failed to clear application cache." });
    },
  });

  const resetMutation = useMutation({
    mutationFn: () => resetSettingsConfirm({ confirmed: true }),
    onSuccess: (result) => {
      setResetOpen(false);
      setAlert({
        type: "success",
        message: `Platform settings reset. ${result.changed} setting(s) changed and ${result.commissionsReset} commission(s) restored.`,
      });
      queryClient.invalidateQueries({ queryKey: ["market-price-config"] });
      queryClient.invalidateQueries({ queryKey: ["storage-hub-config"] });
      queryClient.invalidateQueries({ queryKey: ["commission-config"] });
      queryClient.invalidateQueries({ queryKey: ["admin-settings-reset-preview"] });
    },
    onError: (error: Error) => {
      setAlert({ type: "error", message: error.message || "Failed to reset platform settings." });
    },
  });

  const subsystems = healthQuery.data
    ? [...healthQuery.data.subsystems].sort(
        (a, b) => HEALTH_SUBSYSTEM_ORDER.indexOf(a.name) - HEALTH_SUBSYSTEM_ORDER.indexOf(b.name),
      )
    : [];

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {alert && (
        <AlertBanner type={alert.type} message={alert.message} onClose={() => setAlert(null)} />
      )}

      <AdminCard
        title="System health"
        subtitle="Live status of the services used by the admin portal."
        actions={
          <button
            type="button"
            className="ghost-button"
            onClick={() => void healthQuery.refetch()}
            disabled={healthQuery.isFetching}
          >
            {healthQuery.isFetching ? "Checking..." : "Refresh"}
          </button>
        }
      >
        {healthQuery.isLoading ? (
          <p role="status">Checking system health...</p>
        ) : healthQuery.error ? (
          <AlertBanner
            type="error"
            message={healthQuery.error.message || "Failed to load system health."}
          />
        ) : healthQuery.data ? (
          <div style={{ display: "grid", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <strong>Overall status</strong>
              <StatusBadge status={healthQuery.data.overall} />
              <span style={{ color: "var(--muted)", fontSize: "0.875rem" }}>
                Checked {formatDate(healthQuery.data.checkedAt)}
              </span>
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              {subsystems.map((subsystem) => (
                <div
                  key={subsystem.name}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 16,
                    flexWrap: "wrap",
                    padding: "12px 0",
                    borderTop: "1px solid var(--border-subtle)",
                  }}
                >
                  <div>
                    <strong>{subsystem.name.split("_").join(" ")}</strong>
                    {subsystem.message && (
                      <div style={{ color: "var(--muted)", fontSize: "0.875rem", marginTop: 4 }}>
                        {subsystem.message}
                      </div>
                    )}
                  </div>
                  <StatusBadge status={subsystem.status} />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </AdminCard>

      <AdminCard
        title="Application cache"
        subtitle="Clear cached application data if the admin portal is showing stale information."
        actions={
          <button
            type="button"
            className="secondary-button"
            onClick={() => clearCacheMutation.mutate()}
            disabled={clearCacheMutation.isPending}
          >
            {clearCacheMutation.isPending ? "Clearing..." : "Clear cache"}
          </button>
        }
      >
        <p style={{ color: "var(--muted)", margin: 0 }}>
          This does not delete platform data. The action is recorded in the admin audit log.
        </p>
      </AdminCard>

      <AdminCard
        title="Reset platform settings"
        subtitle="Preview and restore market-price, storage-hub, and commission defaults."
        actions={
          <button
            type="button"
            className="danger-button"
            onClick={() => {
              setAlert(null);
              setResetOpen(true);
            }}
          >
            Review reset
          </button>
        }
      >
        <p style={{ color: "var(--muted)", margin: 0 }}>
          Admin profile, notification preferences, and user data are not affected.
        </p>
      </AdminCard>

      <DangerConfirmDialog
        open={resetOpen}
        title="Reset platform settings?"
        description="The listed settings and commissions will be restored to their defaults. This change cannot be undone."
        confirmLabel={resetMutation.isPending ? "Resetting..." : "Reset settings"}
        onConfirm={() => resetMutation.mutate()}
        onCancel={() => setResetOpen(false)}
        confirmDisabled={
          resetMutation.isPending || resetPreviewQuery.isLoading || !!resetPreviewQuery.error
        }
      >
        {resetPreviewQuery.isLoading ? (
          <p role="status">Loading reset preview...</p>
        ) : resetPreviewQuery.error ? (
          <div>
            <AlertBanner
              type="error"
              message={resetPreviewQuery.error.message || "Failed to load reset preview."}
            />
            <button
              type="button"
              className="ghost-button"
              onClick={() => void resetPreviewQuery.refetch()}
              style={{ marginTop: 12 }}
            >
              Retry preview
            </button>
          </div>
        ) : (
          <div style={{ marginBottom: 16 }}>
            <strong>
              Settings that will change: {resetPreviewQuery.data?.changed.length ?? 0}
            </strong>
            {resetPreviewQuery.data?.changed.length ? (
              <ul style={{ paddingLeft: 20, margin: "8px 0 16px" }}>
                {resetPreviewQuery.data.changed.map((item) => (
                  <li key={item.key} style={{ marginBottom: 8 }}>
                    <strong>{item.key}</strong>
                    <div style={{ color: "var(--muted)", fontSize: "0.875rem" }}>
                      {JSON.stringify(item.before ?? null)} → {JSON.stringify(item.after)}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ color: "var(--muted)", margin: "8px 0 16px" }}>
                All platform settings already match their defaults.
              </p>
            )}
            {resetPreviewQuery.data?.unchanged.length ? (
              <p style={{ color: "var(--muted)", margin: 0 }}>
                Already at defaults: {resetPreviewQuery.data.unchanged.join(", ")}
              </p>
            ) : null}
          </div>
        )}
      </DangerConfirmDialog>
    </div>
  );
}

function ProfileTab({
  profileAlert,
  setProfileAlert,
  passwordAlert,
  setPasswordAlert,
  queryClient,
}: {
  profileAlert: AlertBannerState | null;
  setProfileAlert: (a: AlertBannerState | null) => void;
  passwordAlert: AlertBannerState | null;
  setPasswordAlert: (a: AlertBannerState | null) => void;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState<string>("");
  const [editPhone, setEditPhone] = useState<string>("");

  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdErrors, setPwdErrors] = useState<{
    current?: string;
    newPwd?: string;
    confirm?: string;
  }>({});

  const [revokeOpen, setRevokeOpen] = useState(false);

  const profileQuery = useQuery({
    queryKey: ["admin-profile"],
    queryFn: getAdminProfile,
  });

  const updateProfileMutation = useMutation({
    mutationFn: updateAdminProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-profile"] });
      setProfileAlert({ type: "success", message: "Profile updated successfully." });
      setEditingProfile(false);
    },
    onError: (err: Error) => {
      setProfileAlert({ type: "error", message: err.message || "Failed to update profile." });
    },
  });

  const changePwdMutation = useMutation({
    mutationFn: changeAdminPassword,
    onSuccess: () => {
      setPasswordAlert({ type: "success", message: "Password changed successfully." });
      setCurrentPwd("");
      setNewPwd("");
      setConfirmPwd("");
      setPwdErrors({});
    },
    onError: (err: Error) => {
      setPasswordAlert({ type: "error", message: err.message || "Failed to change password." });
    },
  });

  const revokeSessionsMutation = useMutation({
    mutationFn: () => revokeAllAdminSessions({ logoutCurrent: true }),
    onSuccess: (data) => {
      setProfileAlert({
        type: "success",
        message: `Revoked ${data.revoked} session(s).`,
      });
      setRevokeOpen(false);
      if (data.requireLogout) {
        clearStoredSession();
        window.location.href = "/login";
      }
    },
    onError: (err: Error) => {
      setProfileAlert({ type: "error", message: err.message || "Failed to revoke sessions." });
      setRevokeOpen(false);
    },
  });

  const handleStartEdit = (profile: PublicUserDto) => {
    setEditName(profile.name);
    setEditEmail(profile.email ?? "");
    setEditPhone(profile.phone ?? "");
    setEditingProfile(true);
    setProfileAlert(null);
  };

  const handleSaveProfile = () => {
    updateProfileMutation.mutate({
      name: editName.trim(),
      email: editEmail.trim() || null,
      phone: editPhone.trim() || null,
    });
  };

  const validateAndSubmitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: typeof pwdErrors = {};
    if (!currentPwd) errors.current = "Current password is required.";
    if (!newPwd) errors.newPwd = "New password is required.";
    else if (newPwd.length < 8) errors.newPwd = "Password must be at least 8 characters.";
    if (!confirmPwd) errors.confirm = "Please confirm the new password.";
    else if (newPwd !== confirmPwd) errors.confirm = "Passwords do not match.";
    setPwdErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setPasswordAlert(null);
    changePwdMutation.mutate({
      currentPassword: currentPwd,
      newPassword: newPwd,
      confirmPassword: confirmPwd,
    });
  };

  if (profileQuery.isLoading) {
    return <LoadingSkeleton lines={5} variant="card" />;
  }

  if (profileQuery.error || !profileQuery.data) {
    return (
      <AdminCard title="Error loading profile">
        <AlertBanner
          type="error"
          message={profileQuery.error?.message || "Unable to load profile data."}
        />
      </AdminCard>
    );
  }

  const profile = profileQuery.data;

  return (
    <div style={{ display: "grid", gap: 24 }}>
      {profileAlert && (
        <AlertBanner
          type={profileAlert.type}
          message={profileAlert.message}
          onClose={() => setProfileAlert(null)}
        />
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
          gap: "24px",
        }}
      >
        <AdminCard
          title="Account Overview"
          style={{
            background: "var(--surface)",
            borderRadius: "16px",
            padding: "24px",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <div style={{ display: "flex", gap: "16px", alignItems: "flex-start", marginBottom: 20 }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #A33B08 0%, #802300 100%)",
                color: "white",
                display: "grid",
                placeItems: "center",
                fontSize: "1.6rem",
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {getInitials(profile.name)}
            </div>
            <div>
              <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--text-primary)" }}>
                {profile.name}
              </div>
              <div style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                {profile.email ?? "No email"}
              </div>
              <div style={{ marginTop: 8 }}>
                <StatusBadge status={profile.status as any} />
                <span style={{ margin: "0 8px", color: "var(--muted)" }}>·</span>
                <StatusBadge variant="info" label={profile.role} />
              </div>
            </div>
          </div>

          {!editingProfile ? (
            <>
              <div className="section-divider" />
              <div className="data-table-wrap" style={{ marginBottom: 16 }}>
                <table>
                  <tbody>
                    <tr>
                      <th style={{ width: 140, fontSize: "0.85rem" }}>Name</th>
                      <td style={{ fontSize: "0.9rem" }}>{profile.name}</td>
                    </tr>
                    <tr>
                      <th style={{ fontSize: "0.85rem" }}>Email</th>
                      <td style={{ fontSize: "0.9rem" }}>{profile.email ?? "—"}</td>
                    </tr>
                    <tr>
                      <th style={{ fontSize: "0.85rem" }}>Phone</th>
                      <td style={{ fontSize: "0.9rem" }}>{profile.phone ?? "—"}</td>
                    </tr>
                    <tr>
                      <th style={{ fontSize: "0.85rem" }}>Last login</th>
                      <td style={{ fontSize: "0.9rem" }}>{formatDate(profile.lastLoginAt)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                className="secondary-button"
                onClick={() => handleStartEdit(profile)}
                style={{ width: "100%" }}
              >
                Edit Profile
              </button>
            </>
          ) : (
            <div className="form-stack">
              <div className="section-divider" />
              <div className="form-field-2x">
                <label className="form-label" htmlFor="edit-name">
                  Name <span style={{ color: "var(--danger)" }}>*</span>
                </label>
                <input
                  id="edit-name"
                  className="form-input"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  disabled={updateProfileMutation.isPending}
                />
              </div>
              <div className="form-field-2x">
                <label className="form-label" htmlFor="edit-email">
                  Email
                </label>
                <input
                  id="edit-email"
                  className="form-input"
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  disabled={updateProfileMutation.isPending}
                />
              </div>
              <div className="form-field-2x">
                <label className="form-label" htmlFor="edit-phone">
                  Phone
                </label>
                <input
                  id="edit-phone"
                  className="form-input"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  disabled={updateProfileMutation.isPending}
                />
              </div>
              <div style={{ display: "flex", gap: "12px" }}>
                <button
                  type="button"
                  className="primary-button"
                  onClick={handleSaveProfile}
                  disabled={updateProfileMutation.isPending}
                  style={{ flex: 1 }}
                >
                  {updateProfileMutation.isPending ? "Saving…" : "Save Changes"}
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => {
                    setEditingProfile(false);
                    setProfileAlert(null);
                  }}
                  disabled={updateProfileMutation.isPending}
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </AdminCard>

        <div style={{ display: "grid", gap: 24 }}>
          <AdminCard
            title="Change Password"
            style={{
              background: "var(--surface)",
              borderRadius: "16px",
              padding: "24px",
              border: "1px solid var(--border-subtle)",
            }}
          >
            {passwordAlert && (
              <AlertBanner
                type={passwordAlert.type}
                message={passwordAlert.message}
                onClose={() => setPasswordAlert(null)}
              />
            )}
            <form className="form-stack" onSubmit={validateAndSubmitPassword}>
              <div className="form-field-2x">
                <label className="form-label" htmlFor="current-pwd">
                  Current Password <span style={{ color: "var(--danger)" }}>*</span>
                </label>
                {pwdErrors.current && (
                  <p className="form-hint" style={{ color: "var(--danger)" }}>
                    {pwdErrors.current}
                  </p>
                )}
                <input
                  id="current-pwd"
                  className="form-input"
                  type="password"
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  disabled={changePwdMutation.isPending}
                />
              </div>
              <div className="form-field-2x">
                <label className="form-label" htmlFor="new-pwd">
                  New Password <span style={{ color: "var(--danger)" }}>*</span>
                </label>
                {pwdErrors.newPwd && (
                  <p className="form-hint" style={{ color: "var(--danger)" }}>
                    {pwdErrors.newPwd}
                  </p>
                )}
                <input
                  id="new-pwd"
                  className="form-input"
                  type="password"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  disabled={changePwdMutation.isPending}
                />
              </div>
              <div className="form-field-2x">
                <label className="form-label" htmlFor="confirm-pwd">
                  Confirm New Password <span style={{ color: "var(--danger)" }}>*</span>
                </label>
                {pwdErrors.confirm && (
                  <p className="form-hint" style={{ color: "var(--danger)" }}>
                    {pwdErrors.confirm}
                  </p>
                )}
                <input
                  id="confirm-pwd"
                  className="form-input"
                  type="password"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  disabled={changePwdMutation.isPending}
                />
              </div>
              <button
                type="submit"
                className="primary-button"
                disabled={changePwdMutation.isPending}
                style={{ width: "100%" }}
              >
                {changePwdMutation.isPending ? "Updating…" : "Update Password"}
              </button>
            </form>
          </AdminCard>

          <AdminCard
            title="Danger Zone"
            style={{
              background: "var(--danger-soft)",
              borderRadius: "16px",
              padding: "24px",
              border: "2px solid var(--danger)",
            }}
          >
            <p style={{ color: "var(--text-secondary)", margin: "0 0 16px", fontSize: "0.9rem" }}>
              Revoking all sessions will log out every active admin account (including this one) and
              require a fresh login.
            </p>
            <button
              type="button"
              className="danger-button"
              onClick={() => setRevokeOpen(true)}
              disabled={revokeSessionsMutation.isPending}
              style={{ width: "100%" }}
            >
              {revokeSessionsMutation.isPending ? "Revoking…" : "🔐 Revoke All Sessions"}
            </button>
          </AdminCard>
        </div>
      </div>

      <DangerConfirmDialog
        open={revokeOpen}
        title="Revoke all admin sessions?"
        description="This action will invalidate every active admin session on the platform. You will be logged out immediately and must sign in again."
        confirmLabel="Revoke All Sessions"
        onConfirm={() => revokeSessionsMutation.mutate()}
        onCancel={() => setRevokeOpen(false)}
        confirmDisabled={revokeSessionsMutation.isPending}
      />
    </div>
  );
}

function MarketTab({
  alert,
  setAlert,
  queryClient,
}: {
  alert: AlertBannerState | null;
  setAlert: (a: AlertBannerState | null) => void;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const query = useQuery({
    queryKey: ["market-price-config"],
    queryFn: getMarketPriceConfig,
    refetchInterval: 60_000,
  });
  const coverageQuery = useQuery({
    queryKey: ["admin-market-price-coverage"],
    queryFn: getMarketPriceCoverage,
    refetchInterval: 60_000,
  });
  const syncStatusQuery = useQuery({
    queryKey: ["market-price-sync-status"],
    queryFn: async () => {
      const activeJob = await getActiveMarketPriceSyncJob();
      if (activeJob) return activeJob;
      const history = await getMarketPriceSyncJobs(1, 1);
      return history?.items?.[0] ?? null;
    },
    refetchInterval: (query) =>
      query.state.data?.status === "QUEUED" || query.state.data?.status === "RUNNING"
        ? 2_000
        : false,
  });
  const observedSyncJobId = useRef<string | null>(null);

  const [enabled, setEnabled] = useState(false);
  const [source, setSource] = useState<MarketPriceConfigDto["source"]>("LOCAL_DATASTORE");
  const [customProviderUrl, setCustomProviderUrl] = useState("");
  const [initialized, setInitialized] = useState(false);

  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false);
  const [syncConfirmOpen, setSyncConfirmOpen] = useState(false);

  if (query.data && !initialized) {
    setEnabled(query.data.enabled);
    setSource(query.data.source ?? "LOCAL_DATASTORE");
    setCustomProviderUrl(query.data.customProviderUrl ?? query.data.baseUrl ?? "");
    setInitialized(true);
  }

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<MarketPriceConfigDto>) => updateMarketPriceConfig(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["market-price-config"] });
      setAlert({ type: "success", message: "Market price configuration saved." });
      setSaveConfirmOpen(false);
    },
    onError: (err: Error) => {
      setAlert({ type: "error", message: err.message || "Failed to save configuration." });
      setSaveConfirmOpen(false);
    },
  });

  const syncMutation = useMutation({
    mutationFn: syncMarketPricesNow,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["market-price-config"] });
      if (data.job) {
        observedSyncJobId.current = data.job.id;
        queryClient.invalidateQueries({ queryKey: ["market-price-sync-status"] });
      }
      setAlert({
        type: data.performed ? "success" : "info",
        message: data.performed
          ? `Market price sync queued as job ${data.job?.id ?? "pending"}. ${data.message}`
          : data.message,
      });
      setSyncConfirmOpen(false);
    },
    onError: (err: Error) => {
      setAlert({ type: "error", message: err.message || "Market price sync failed." });
      setSyncConfirmOpen(false);
    },
  });

  useEffect(() => {
    const job = syncStatusQuery.data;
    if (!job) return;

    if (job.status === "QUEUED" || job.status === "RUNNING") {
      observedSyncJobId.current = job.id;
      return;
    }

    if (observedSyncJobId.current !== job.id) return;
    observedSyncJobId.current = null;
    queryClient.invalidateQueries({ queryKey: ["market-price-config"] });
    queryClient.invalidateQueries({ queryKey: ["admin-market-price-coverage"] });

    if (job.status === "SUCCEEDED") {
      setAlert({
        type: "success",
        message: `Market price sync completed: ${job.recordsPersisted} record(s) saved, ${job.recordsUnmatched} unmatched, ${job.recordsRejected} rejected.`,
      });
    } else if (job.status === "FAILED") {
      setAlert({
        type: "error",
        message: job.errorMessage || "Market price sync failed. Check the sync job details.",
      });
    } else {
      setAlert({ type: "info", message: "Market price sync was cancelled." });
    }
  }, [queryClient, setAlert, syncStatusQuery.data]);

  if (query.isLoading) {
    return (
      <div style={{ display: "grid", gap: 18 }}>
        <AdminCard title="Market Price Source">
          <LoadingSkeleton lines={5} variant="card" />
        </AdminCard>
      </div>
    );
  }

  if (query.error || !query.data) {
    return (
      <div style={{ display: "grid", gap: 18 }}>
        <AdminCard title="Market Price Source">
          <AlertBanner
            type="error"
            message={query.error?.message || "Failed to load market price config."}
          />
        </AdminCard>
      </div>
    );
  }

  const data = query.data;
  const syncStatusClass = data.lastSyncStatus
    ? data.lastSyncStatus === "SUCCESS"
      ? "status-badge--success"
      : data.lastSyncStatus === "FAILED"
        ? "status-badge--danger"
        : data.lastSyncStatus === "PENDING"
          ? "status-badge--warning"
          : "status-badge--muted"
    : "status-badge--muted";

  return (
    <div style={{ display: "grid", gap: 24 }}>
      {alert && (
        <AlertBanner type={alert.type} message={alert.message} onClose={() => setAlert(null)} />
      )}
      <AdminCard
        title="Market Price Configuration"
        style={{
          background: "var(--surface)",
          borderRadius: "16px",
          padding: "24px",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div className="form-stack">
          <div className="form-field-2x">
            <label className="form-label" htmlFor="market-price-source">
              Market Price Source
            </label>
            <select
              id="market-price-source"
              className="form-select"
              value={source}
              onChange={(event) => setSource(event.target.value as MarketPriceConfigDto["source"])}
              disabled={saveMutation.isPending}
            >
              <option value="LOCAL_DATASTORE" disabled>
                Legacy local archive (sync disabled)
              </option>
              <option value="AGMARKNET">AGMARKNET Integration</option>
              <option value="ENAM">e-NAM Integration</option>
            </select>
            <p className="form-hint">
              Archived manual records remain preserved for audit and are excluded from government
              price explorer and Smart Rate. Choose an external government feed to fetch
              observations.
            </p>
          </div>

          <div className="form-field-2x">
            <label className="form-label">Enable Automated Refresh</label>
            <p className="form-hint">External sources sync every six hours when enabled</p>
            <Toggle
              checked={enabled}
              onChange={setEnabled}
              label={enabled ? "Enabled" : "Disabled"}
              disabled={saveMutation.isPending}
            />
          </div>

          <div className="form-field-2x">
            <label className="form-label" htmlFor="custom-url">
              Custom Provider Base URL
            </label>
            <p className="form-hint">
              Override default endpoint (e.g., for proxies or mirrors). Must use HTTPS.
            </p>
            <input
              id="custom-url"
              className="form-input"
              value={customProviderUrl}
              onChange={(e) => setCustomProviderUrl(e.target.value)}
              disabled={source === "LOCAL_DATASTORE" || saveMutation.isPending}
              placeholder="https://proxy.example/api/market-prices"
            />
          </div>

          <div className="section-divider" />

          <div
            style={{
              padding: "16px",
              background: "var(--cream)",
              borderRadius: "12px",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <h4
              style={{
                margin: "0 0 12px",
                fontSize: "0.95rem",
                fontWeight: 600,
                color: "var(--text-primary)",
              }}
            >
              Last Sync Status
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--muted)" }}>
                  Last Sync Time
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                  }}
                >
                  {formatDate(data.lastSyncAt)}
                </p>
              </div>
              <div>
                <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--muted)" }}>
                  Status
                </p>
                <span className={`status-badge ${syncStatusClass}`}>
                  <span className="status-badge-dot"></span>
                  {data.lastSyncStatus || "NEVER"}
                </span>
              </div>
            </div>
            {syncStatusQuery.error ? (
              <p role="alert" style={{ margin: "12px 0 0", color: "var(--danger)" }}>
                Could not load sync job status: {syncStatusQuery.error.message}
              </p>
            ) : syncStatusQuery.data ? (
              <p
                role="status"
                style={{ margin: "12px 0 0", fontSize: "0.85rem", color: "var(--text-secondary)" }}
              >
                Latest job: {syncStatusQuery.data.status}
                {syncStatusQuery.data.status === "QUEUED" ||
                syncStatusQuery.data.status === "RUNNING"
                  ? ` — ${syncStatusQuery.data.recordsReceived} received, ${syncStatusQuery.data.recordsValidated} validated, ${syncStatusQuery.data.recordsPersisted} matched, ${syncStatusQuery.data.recordsUnmatched} unmatched, ${syncStatusQuery.data.recordsRejected} rejected`
                  : ` — ${syncStatusQuery.data.recordsReceived} received, ${syncStatusQuery.data.recordsValidated} validated, ${syncStatusQuery.data.recordsPersisted} matched (${syncStatusQuery.data.recordsInserted} inserted, ${syncStatusQuery.data.recordsUpdated} updated), ${syncStatusQuery.data.recordsUnmatched} unmatched, ${syncStatusQuery.data.recordsRejected} failed`}
              </p>
            ) : null}
            {syncStatusQuery.data?.status === "FAILED" && syncStatusQuery.data.errorMessage && (
              <p role="alert" style={{ margin: "8px 0 0", color: "var(--danger)" }}>
                {syncStatusQuery.data.errorMessage}
              </p>
            )}
          </div>

          <div className="section-divider" />

          <h4
            style={{
              margin: "0 0 12px",
              fontSize: "0.95rem",
              fontWeight: 600,
              color: "var(--text-primary)",
            }}
          >
            Verified Government Data Coverage
          </h4>
          {coverageQuery.error ? (
            <AlertBanner
              type="error"
              message={`Could not load coverage statistics: ${coverageQuery.error.message}`}
            />
          ) : coverageQuery.isLoading ? (
            <LoadingSkeleton lines={3} variant="card" />
          ) : coverageQuery.data ? (
            <>
              <div
                className="kpi-grid"
                style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))" }}
              >
                {[
                  ["States", coverageQuery.data.states],
                  ["Districts", coverageQuery.data.districts],
                  ["Mandis", coverageQuery.data.mandis],
                  ["Crops", coverageQuery.data.crops],
                  ["Observations", coverageQuery.data.observations],
                  ["Unmatched (all sync attempts)", coverageQuery.data.unmatchedRecords],
                ].map(([label, value]) => (
                  <div key={label} className="metric-card">
                    <span>{label}</span>
                    <strong>{Number(value).toLocaleString("en-IN")}</strong>
                  </div>
                ))}
              </div>
              <p className="form-hint">
                Latest observation: {formatDate(coverageQuery.data.latestObservationDate)} · Last
                successful sync: {formatDate(coverageQuery.data.lastSuccessfulSyncAt)}
              </p>
              <p className="form-hint">
                Unmatched rows are cumulative across sync attempts, not unique observations.
              </p>
            </>
          ) : (
            <p className="form-hint">
              No government market-price coverage statistics are available.
            </p>
          )}

          <div style={{ display: "flex", gap: "12px", marginTop: 16 }}>
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                setAlert(null);
                setSaveConfirmOpen(true);
              }}
              disabled={saveMutation.isPending}
              style={{ flex: 1 }}
            >
              {saveMutation.isPending ? "Saving…" : "💾 Save Configuration"}
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setAlert(null);
                setSyncConfirmOpen(true);
              }}
              disabled={syncMutation.isPending || !enabled || source === "LOCAL_DATASTORE"}
              style={{ flex: 1 }}
            >
              {syncMutation.isPending ? "Syncing…" : "🔄 Force Sync Now"}
            </button>
          </div>
        </div>
      </AdminCard>

      <ConfirmDialog
        open={saveConfirmOpen}
        title="Save production configuration?"
        description="This will update the active market price settings. Automated refresh jobs will use the new values on their next run."
        onConfirm={() =>
          saveMutation.mutate({
            source,
            enabled,
            customProviderUrl: source === "LOCAL_DATASTORE" ? null : customProviderUrl || null,
          })
        }
        onCancel={() => setSaveConfirmOpen(false)}
        confirmDisabled={saveMutation.isPending}
      />

      <ConfirmDialog
        open={syncConfirmOpen}
        title="Run market price sync now?"
        description={`Fetches and validates current daily prices from ${source === "AGMARKNET" ? "AGMARKNET" : "e-NAM"}. Existing manual and other-source records are preserved.`}
        onConfirm={() => syncMutation.mutate()}
        onCancel={() => setSyncConfirmOpen(false)}
        confirmDisabled={syncMutation.isPending || !enabled || source === "LOCAL_DATASTORE"}
      />
    </div>
  );
}

function FeesTab({
  alert,
  setAlert,
  queryClient,
}: {
  alert: AlertBannerState | null;
  setAlert: (a: AlertBannerState | null) => void;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const query = useQuery({
    queryKey: ["commission-config"],
    queryFn: getCommissionConfig,
  });

  const [localCommissions, setLocalCommissions] = useState<CommissionUpdateRequest[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (query.data && !initialized) {
    const normalized: CommissionUpdateRequest[] = COMMISSION_KEYS.map((key) => {
      const existing = query.data.find((d) => d.name === key);
      if (existing) {
        return {
          name: existing.name,
          type: existing.type,
          percentage: existing.percentage ?? 0,
          fixedAmount: existing.fixedAmount ?? 0,
          isActive: existing.isActive,
        };
      }
      return {
        name: key,
        type: "HYBRID" as CommissionType,
        percentage: 0,
        fixedAmount: 0,
        isActive: false,
      };
    });
    setLocalCommissions(normalized);
    setInitialized(true);
  }

  const saveMutation = useMutation({
    mutationFn: (payload: CommissionUpdateRequest[]) => updateCommissionConfig(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-config"] });
      setAlert({ type: "success", message: "Commission configuration saved successfully." });
      setConfirmOpen(false);
    },
    onError: (err: Error) => {
      setAlert({ type: "error", message: err.message || "Failed to save commission config." });
      setConfirmOpen(false);
    },
  });

  const handleSave = () => {
    const payload: CommissionUpdateRequest[] = localCommissions.map((c) => ({
      name: c.name,
      type: c.type,
      percentage: c.percentage,
      fixedAmount: c.fixedAmount,
      isActive: c.isActive,
    }));
    saveMutation.mutate(payload);
  };

  const updateCommission = (
    name: string,
    field: "isActive" | "percentage" | "fixedAmount",
    value: boolean | number,
  ) => {
    setLocalCommissions((prev) =>
      prev.map((commission) => {
        if (commission.name !== name) return commission;
        if (field === "isActive") return { ...commission, isActive: Boolean(value) };
        if (field === "percentage") return { ...commission, percentage: Number(value) };
        return { ...commission, fixedAmount: Number(value) };
      }),
    );
  };

  if (query.isLoading) {
    return (
      <div style={{ display: "grid", gap: 18 }}>
        <AdminCard title="Commission & Fees">
          <LoadingSkeleton lines={5} variant="card" />
        </AdminCard>
      </div>
    );
  }

  if (query.error || !query.data) {
    return (
      <div style={{ display: "grid", gap: 18 }}>
        <AdminCard title="Commission & Fees">
          <AlertBanner
            type="error"
            message={query.error?.message || "Failed to load commission config."}
          />
        </AdminCard>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 24 }}>
      {alert && (
        <AlertBanner type={alert.type} message={alert.message} onClose={() => setAlert(null)} />
      )}

      <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <div className="stat-card stat-card--green">
          <p className="stat-label">Active Fee Rules</p>
          <p className="stat-value">{localCommissions.filter((c) => c.isActive).length}</p>
          <p className="stat-footnote">Enabled configurations</p>
        </div>
        <div className="stat-card stat-card--blue">
          <p className="stat-label">Total Fee Types</p>
          <p className="stat-value">{localCommissions.length}</p>
          <p className="stat-footnote">Available configurations</p>
        </div>
        <div className="stat-card stat-card--amber">
          <p className="stat-label">Avg Rate</p>
          <p className="stat-value">
            {(
              localCommissions
                .filter((c) => c.isActive)
                .reduce((sum, c) => sum + (c.percentage ?? 0), 0) /
              Math.max(1, localCommissions.filter((c) => c.isActive).length)
            ).toFixed(1)}
            %
          </p>
          <p className="stat-footnote">Across active fees</p>
        </div>
      </div>

      <AdminCard
        title="Commission & Fee Configuration"
        subtitle="Platform transaction fees and commission rates"
        style={{
          background: "var(--surface)",
          borderRadius: "16px",
          padding: "24px",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div style={{ display: "grid", gap: "20px" }}>
          {localCommissions.map((commission) => (
            <div
              key={commission.name}
              style={{
                padding: "20px",
                background: commission.isActive ? "var(--cream)" : "var(--panel-alt)",
                borderRadius: "12px",
                border: `2px solid ${commission.isActive ? "var(--primary)" : "var(--border)"}`,
                transition: "all 0.2s ease",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <h4
                    style={{
                      margin: "0 0 4px",
                      fontSize: "1rem",
                      fontWeight: 600,
                      color: "var(--text-primary)",
                    }}
                  >
                    {COMMISSION_LABELS[commission.name] || commission.name}
                  </h4>
                  <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    {commission.name}
                  </p>
                </div>
                <Toggle
                  checked={commission.isActive}
                  onChange={(checked) => updateCommission(commission.name, "isActive", checked)}
                  label={commission.isActive ? "Active" : "Inactive"}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div className="form-field-2x">
                  <label className="form-label">Rate Percentage (%)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    max="100"
                    step="0.1"
                    value={commission.percentage ?? 0}
                    onChange={(e) =>
                      updateCommission(
                        commission.name,
                        "percentage",
                        parseFloat(e.target.value) || 0,
                      )
                    }
                    disabled={!commission.isActive}
                  />
                </div>
                <div className="form-field-2x">
                  <label className="form-label">Flat Fee Amount (₹)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="1"
                    value={commission.fixedAmount ?? 0}
                    onChange={(e) =>
                      updateCommission(
                        commission.name,
                        "fixedAmount",
                        parseFloat(e.target.value) || 0,
                      )
                    }
                    disabled={!commission.isActive}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="section-divider" style={{ marginTop: "24px" }} />

        <button
          type="button"
          className="primary-button"
          onClick={() => {
            setAlert(null);
            setConfirmOpen(true);
          }}
          disabled={saveMutation.isPending}
          style={{ marginTop: "16px", width: "100%" }}
        >
          {saveMutation.isPending ? "Saving…" : "💾 Save Commission Configuration"}
        </button>
      </AdminCard>

      <ConfirmDialog
        open={confirmOpen}
        title="Save commission configuration?"
        description="This will update the platform-wide fee structure. All future transactions will use these rates."
        onConfirm={handleSave}
        onCancel={() => setConfirmOpen(false)}
        confirmDisabled={saveMutation.isPending}
      />
    </div>
  );
}

function StorageTab({
  alert,
  setAlert,
  queryClient,
}: {
  alert: AlertBannerState | null;
  setAlert: (a: AlertBannerState | null) => void;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const query = useQuery({
    queryKey: ["storage-hub-config"],
    queryFn: getStorageHubConfig,
  });

  const [defaultDiscoveryMode, setDefaultDiscoveryMode] =
    useState<StorageHubConfigDto["defaultDiscoveryMode"]>("GEO");
  const [defaultHubSelectionRule, setDefaultHubSelectionRule] =
    useState<StorageHubConfigDto["defaultHubSelectionRule"]>("CLOSEST");
  const [requireVerifiedFacilities, setRequireVerifiedFacilities] = useState(false);
  const [defaultOperationalStatus, setDefaultOperationalStatus] = useState("");
  const [initialized, setInitialized] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (query.data && !initialized) {
    setDefaultDiscoveryMode(query.data.defaultDiscoveryMode);
    setDefaultHubSelectionRule(query.data.defaultHubSelectionRule);
    setRequireVerifiedFacilities(query.data.requireVerifiedFacilities);
    setDefaultOperationalStatus(query.data.defaultOperationalStatus);
    setInitialized(true);
  }

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<StorageHubConfigDto>) => updateStorageHubConfig(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["storage-hub-config"] });
      setAlert({ type: "success", message: "Storage hub configuration saved successfully." });
      setConfirmOpen(false);
    },
    onError: (err: Error) => {
      setAlert({ type: "error", message: err.message || "Failed to save storage config." });
      setConfirmOpen(false);
    },
  });

  const handleSave = () => {
    saveMutation.mutate({
      defaultDiscoveryMode,
      defaultHubSelectionRule,
      requireVerifiedFacilities,
      defaultOperationalStatus,
    });
  };

  if (query.isLoading) {
    return (
      <div style={{ display: "grid", gap: 18 }}>
        <AdminCard title="Storage & Hub Configuration">
          <LoadingSkeleton lines={5} variant="card" />
        </AdminCard>
      </div>
    );
  }

  if (query.error || !query.data) {
    return (
      <div style={{ display: "grid", gap: 18 }}>
        <AdminCard title="Storage & Hub Configuration">
          <AlertBanner
            type="error"
            message={query.error?.message || "Failed to load storage config."}
          />
        </AdminCard>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 24 }}>
      {alert && (
        <AlertBanner type={alert.type} message={alert.message} onClose={() => setAlert(null)} />
      )}

      <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <div className="stat-card stat-card--blue">
          <p className="stat-label">Discovery Mode</p>
          <p className="stat-value">{defaultDiscoveryMode}</p>
          <p className="stat-footnote">Default facility search</p>
        </div>
        <div className="stat-card stat-card--amber">
          <p className="stat-label">Selection Rule</p>
          <p className="stat-value">{defaultHubSelectionRule.replace(/_/g, " ")}</p>
          <p className="stat-footnote">Default hub ranking</p>
        </div>
        <div className="stat-card stat-card--green">
          <p className="stat-label">Verification</p>
          <p className="stat-value">{requireVerifiedFacilities ? "Required" : "Not required"}</p>
          <p className="stat-footnote">Eligible facilities</p>
        </div>
      </div>

      <AdminCard
        title="Storage Hub Configuration"
        subtitle="Default settings for cold storage facilities"
        style={{
          background: "var(--surface)",
          borderRadius: "16px",
          padding: "24px",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div className="form-stack">
          <div className="form-field-2x">
            <label className="form-label" htmlFor="discovery-mode">
              Default Discovery Mode
            </label>
            <p className="form-hint">How the platform discovers eligible storage hubs</p>
            <select
              id="discovery-mode"
              className="form-select"
              value={defaultDiscoveryMode}
              onChange={(event) =>
                setDefaultDiscoveryMode(
                  event.target.value as StorageHubConfigDto["defaultDiscoveryMode"],
                )
              }
              disabled={saveMutation.isPending}
            >
              <option value="GEO">Geographic proximity</option>
              <option value="DISTRICT">District</option>
              <option value="STATE">State</option>
              <option value="MANUAL">Manual</option>
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div className="form-field-2x">
              <label className="form-label" htmlFor="selection-rule">
                Default Hub Selection Rule
              </label>
              <p className="form-hint">How eligible hubs are ranked</p>
              <select
                id="selection-rule"
                className="form-select"
                value={defaultHubSelectionRule}
                onChange={(event) =>
                  setDefaultHubSelectionRule(
                    event.target.value as StorageHubConfigDto["defaultHubSelectionRule"],
                  )
                }
                disabled={saveMutation.isPending}
              >
                <option value="CLOSEST">Closest</option>
                <option value="CHEAPEST">Cheapest</option>
                <option value="BEST_RATED">Best rated</option>
                <option value="HIGHEST_CAPACITY">Highest capacity</option>
              </select>
            </div>
            <div className="form-field-2x">
              <label className="form-label" htmlFor="operational-status">
                Default Operational Status
              </label>
              <p className="form-hint">Status assigned to new facilities</p>
              <input
                id="operational-status"
                type="text"
                className="form-input"
                value={defaultOperationalStatus}
                onChange={(event) => setDefaultOperationalStatus(event.target.value)}
                disabled={saveMutation.isPending}
              />
            </div>
          </div>

          <div className="section-divider" />

          <div
            style={{
              padding: "20px",
              background: "var(--cream)",
              borderRadius: "12px",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <h4
              style={{
                margin: "0 0 16px",
                fontSize: "0.95rem",
                fontWeight: 600,
                color: "var(--text-primary)",
              }}
            >
              Facility Approval Settings
            </h4>

            <div style={{ display: "grid", gap: "16px" }}>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
              >
                <div>
                  <p
                    style={{
                      margin: "0 0 4px",
                      fontWeight: 600,
                      fontSize: "0.9rem",
                      color: "var(--text-primary)",
                    }}
                  >
                    Require Verified Facilities
                  </p>
                  <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    Only include facilities that have completed verification
                  </p>
                </div>
                <Toggle
                  checked={requireVerifiedFacilities}
                  onChange={setRequireVerifiedFacilities}
                  label={requireVerifiedFacilities ? "Required" : "Not required"}
                  disabled={saveMutation.isPending}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            className="primary-button"
            onClick={() => {
              setAlert(null);
              setConfirmOpen(true);
            }}
            disabled={saveMutation.isPending}
            style={{ marginTop: "16px", width: "100%" }}
          >
            {saveMutation.isPending ? "Saving…" : "💾 Save Storage Configuration"}
          </button>
        </div>
      </AdminCard>

      <ConfirmDialog
        open={confirmOpen}
        title="Save storage configuration?"
        description="This will update the default settings for all new storage facilities. Existing facilities will retain their current settings."
        onConfirm={handleSave}
        onCancel={() => setConfirmOpen(false)}
        confirmDisabled={saveMutation.isPending}
      />
    </div>
  );
}

export default SettingsPage;
