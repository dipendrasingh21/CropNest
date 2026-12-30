import { useEffect, useMemo, useState } from "react";
import type { StorageFacilityDto, StorageFacilityListResponse } from "@scs/shared-types";
import { fetchAdminFacilities, fetchAdminFacility, updateAdminFacility } from "@/api/client";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { Toggle } from "@/components/Toggle";
import { AdminChartLegend, AdminDonutChart, AdminMetricCard } from "@/components/AdminAnalytics";
import type { ChartSlice } from "@/components/AdminAnalytics";

const verificationLabels: Record<string, string> = {
  PENDING: "Pending",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
};

const statusLabels: Record<string, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  MAINTENANCE: "Maintenance",
  SUSPENDED: "Suspended",
};

const formatCapacity = (value: string | null | undefined) => {
  if (value === null || value === undefined || value === "") return "—";
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return value;
  return `${numeric.toLocaleString()} kg`;
};

function getStatusBadgeClass(status: string): string {
  const statusColors: Record<string, string> = {
    ACTIVE: "status-badge--success",
    INACTIVE: "status-badge--muted",
    MAINTENANCE: "status-badge--warning",
    SUSPENDED: "status-badge--danger",
  };
  return statusColors[status] || "status-badge--muted";
}

function getVerificationBadgeClass(status: string): string {
  const verificationColors: Record<string, string> = {
    PENDING: "status-badge--warning",
    VERIFIED: "status-badge--success",
    REJECTED: "status-badge--danger",
  };
  return verificationColors[status] || "status-badge--muted";
}

export function FacilityManagementPage() {
  const [facilities, setFacilities] = useState<StorageFacilityDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [verificationFilter, setVerificationFilter] = useState("ALL");
  const [detail, setDetail] = useState<StorageFacilityDto | null>(null);
  const [editor, setEditor] = useState<StorageFacilityDto | null>(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const loadFacilities = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchAdminFacilities<StorageFacilityListResponse>({
        page,
        pageSize,
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
        ...(verificationFilter !== "ALL" ? { verificationStatus: verificationFilter } : {}),
      });
      setFacilities(result.items ?? []);
      setTotal(result.total ?? 0);
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : "Facility management data could not be loaded.";
      setError(message);
      setFacilities([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadFacilities();
  }, [page, statusFilter, verificationFilter]);

  const openDetails = async (facilityId: string) => {
    try {
      setDetail(await fetchAdminFacility<StorageFacilityDto>(facilityId));
    } catch (error) {
      toast.showError(
        "Facility details failed",
        error instanceof Error ? error.message : "Unable to load facility.",
      );
    }
  };

  const saveFacility = async () => {
    if (!editor) return;
    const nullableNumber = (value: string | null | undefined) =>
      value === null || value === undefined || value === "" ? null : Number(value);
    setSaving(true);
    try {
      await updateAdminFacility(editor.id, {
        name: editor.name,
        address: editor.address,
        village: editor.village,
        district: editor.district,
        state: editor.state,
        pincode: editor.pincode,
        totalCapacityKg: Number(editor.totalCapacityKg),
        availableCapacityKg: Number(editor.availableCapacityKg),
        status: editor.status,
        verificationStatus: editor.verificationStatus,
        temperatureMin: nullableNumber(editor.temperatureMin),
        temperatureMax: nullableNumber(editor.temperatureMax),
        humidityMin: nullableNumber(editor.humidityMin),
        humidityMax: nullableNumber(editor.humidityMax),
        powerBackup: editor.powerBackup,
        loadingFacility: editor.loadingFacility,
      });
      toast.showSuccess("Facility saved", "Facility details were updated.");
      setEditor(null);
      void loadFacilities();
    } catch (error) {
      toast.showError(
        "Facility update failed",
        error instanceof Error ? error.message : "Unable to update facility.",
      );
    } finally {
      setSaving(false);
    }
  };

  const verifyFacility = async (facility: StorageFacilityDto) => {
    setSaving(true);
    try {
      await updateAdminFacility(facility.id, { verificationStatus: "VERIFIED" });
      toast.showSuccess("Facility verified", `${facility.name} is now verified.`);
      void loadFacilities();
    } catch (error) {
      toast.showError(
        "Verification failed",
        error instanceof Error ? error.message : "Unable to verify facility.",
      );
    } finally {
      setSaving(false);
    }
  };

  const summary = useMemo(() => {
    const totalCapacity = facilities.reduce((sum, facility) => {
      const value = Number(facility.totalCapacityKg ?? 0);
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0);

    return {
      verified: facilities.filter((facility) => facility.verificationStatus === "VERIFIED").length,
      pending: facilities.filter((facility) => facility.verificationStatus === "PENDING").length,
      rejected: facilities.filter((facility) => facility.verificationStatus === "REJECTED").length,
      active: facilities.filter((facility) => facility.status === "ACTIVE").length,
      totalCapacity,
    };
  }, [facilities]);

  const verificationStatusData: ChartSlice[] = [
    { name: "Verified", value: summary.verified, color: "#16A34A" },
    { name: "Pending Review", value: summary.pending, color: "#D97706" },
    { name: "Rejected", value: summary.rejected, color: "#DC2626" },
  ];

  if (isLoading) {
    return (
      <LoadingState
        title="Loading Facility Management"
        message="Fetching storage facilities from the public catalog API…"
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Facility data could not be loaded"
        message={error}
        onRetry={loadFacilities}
      />
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">Facility Management</h2>
            <p className="page-header-subtitle">
              Storage facilities catalog with verification and capacity tracking
            </p>
          </div>
        </div>
      </div>

      <div className="admin-kpi-chart-layout">
        <div className="admin-kpi-column">
          <AdminMetricCard
            label="Active Facilities"
            value={summary.active}
            detail="Currently operational"
          />
          <AdminMetricCard
            label="Total Storage Capacity"
            value={`${(summary.totalCapacity / 1000).toFixed(1)}T`}
            detail={`${summary.totalCapacity.toLocaleString()} kg · current page`}
          />
        </div>
        <section className="admin-chart-panel" aria-label="Facility verification breakdown">
          <header className="admin-chart-panel-header">
            <div>
              <h3>Verification Status Breakdown</h3>
              <p>Current page · {facilities.length} facilities</p>
            </div>
          </header>
          <div className="admin-status-chart-body">
            <AdminDonutChart
              data={verificationStatusData}
              centerValue={facilities.length}
              centerLabel="Facilities"
              chartLabel="Facility verification status breakdown"
            />
            <AdminChartLegend data={verificationStatusData} />
          </div>
        </section>
      </div>

      <div className="filter-bar">
        <select
          className="form-select"
          aria-label="Facility status filter"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}
          style={{ minWidth: "140px" }}
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        <select
          className="form-select"
          aria-label="Facility verification filter"
          value={verificationFilter}
          onChange={(event) => {
            setVerificationFilter(event.target.value);
            setPage(1);
          }}
          style={{ minWidth: "160px" }}
        >
          <option value="ALL">All verification</option>
          <option value="PENDING">Pending</option>
          <option value="VERIFIED">Verified</option>
        </select>
        <div style={{ marginLeft: "auto", display: "flex", gap: "12px", alignItems: "center" }}>
          <span style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>View:</span>
          <button className="ghost-button" style={{ padding: "8px 14px" }}>
            <span>📋 Table</span>
          </button>
          <button className="ghost-button" style={{ padding: "8px 14px", opacity: 0.5 }}>
            <span>🎯 Grid</span>
          </button>
        </div>
      </div>

      <div className="data-table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: "22%" }}>Facility Name</th>
              <th style={{ width: "14%" }}>Storage Type</th>
              <th style={{ width: "16%" }}>City, State</th>
              <th style={{ width: "12%" }}>Capacity</th>
              <th style={{ width: "12%" }}>Status</th>
              <th style={{ width: "24%" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {facilities.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <EmptyState
                    title="No facilities found"
                    message="There are no facilities matching the current filters."
                  />
                </td>
              </tr>
            ) : (
              facilities.map((facility) => (
                <tr key={facility.id}>
                  <td>
                    <div>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.9rem",
                          color: "var(--text-primary)",
                        }}
                      >
                        {facility.name}
                      </div>
                      <div
                        style={{
                          color: "var(--text-secondary)",
                          fontSize: "0.75rem",
                          marginTop: "2px",
                        }}
                      >
                        {facility.phone ?? "Phone unavailable"}
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    {facility.storageType?.name ?? "Unassigned"}
                  </td>
                  <td style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    {facility.district}, {facility.state}
                  </td>
                  <td>
                    <div
                      style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-primary)" }}
                    >
                      {formatCapacity(facility.totalCapacityKg)}
                    </div>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--text-secondary)",
                        marginTop: "2px",
                      }}
                    >
                      Available: {formatCapacity(facility.availableCapacityKg)}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <span className={`status-badge ${getStatusBadgeClass(facility.status)}`}>
                        <span className="status-badge-dot"></span>
                        {statusLabels[facility.status] ?? facility.status}
                      </span>
                      <span
                        className={`status-badge ${getVerificationBadgeClass(facility.verificationStatus)}`}
                      >
                        {verificationLabels[facility.verificationStatus] ??
                          facility.verificationStatus}
                      </span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      <button
                        className="ghost-button"
                        style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                        onClick={() => void openDetails(facility.id)}
                      >
                        View Details
                      </button>
                      {facility.verificationStatus !== "VERIFIED" && (
                        <button
                          className="primary-button"
                          style={{
                            padding: "6px 12px",
                            fontSize: "0.85rem",
                            background: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
                          }}
                          disabled={saving}
                          onClick={() => void verifyFacility(facility)}
                        >
                          Verify
                        </button>
                      )}
                      <button
                        className="secondary-button"
                        style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                        onClick={() => setEditor(facility)}
                      >
                        Edit
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {total > pageSize && (
        <div className="pagination">
          <div className="pagination-info">
            Page {page} of {Math.ceil(total / pageSize)} · {total} facilities
          </div>
          <div className="pagination-btns">
            <button
              className="page-btn"
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
            >
              Previous
            </button>
            <button className="page-btn active">{page}</button>
            <button
              className="page-btn"
              disabled={page >= Math.ceil(total / pageSize)}
              onClick={() => setPage((value) => value + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(detail)}
        title={detail?.name ?? "Facility details"}
        confirmLabel="Close"
        onCancel={() => setDetail(null)}
        onConfirm={() => setDetail(null)}
      >
        {detail && (
          <div style={{ display: "grid", gap: "16px" }}>
            <div>
              <strong
                style={{ color: "var(--text-primary)", display: "block", marginBottom: "4px" }}
              >
                Address
              </strong>
              <p style={{ margin: 0, color: "var(--text-secondary)" }}>{detail.address}</p>
            </div>
            <div>
              <strong
                style={{ color: "var(--text-primary)", display: "block", marginBottom: "4px" }}
              >
                Location
              </strong>
              <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                {detail.district}, {detail.state}
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div>
                <strong
                  style={{ color: "var(--text-primary)", display: "block", marginBottom: "4px" }}
                >
                  Capacity
                </strong>
                <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                  {formatCapacity(detail.totalCapacityKg)}
                </p>
              </div>
              <div>
                <strong
                  style={{ color: "var(--text-primary)", display: "block", marginBottom: "4px" }}
                >
                  Available
                </strong>
                <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                  {formatCapacity(detail.availableCapacityKg)}
                </p>
              </div>
            </div>
            <div>
              <strong
                style={{ color: "var(--text-primary)", display: "block", marginBottom: "4px" }}
              >
                Verification
              </strong>
              <span
                className={`status-badge ${getVerificationBadgeClass(detail.verificationStatus)}`}
              >
                {detail.verificationStatus}
              </span>
            </div>
          </div>
        )}
      </ConfirmDialog>
      <ConfirmDialog
        open={Boolean(editor)}
        title="Edit facility"
        confirmLabel={saving ? "Saving…" : "Save Changes"}
        confirmDisabled={saving}
        onCancel={() => setEditor(null)}
        onConfirm={() => void saveFacility()}
      >
        {editor && (
          <div className="form-stack">
            <div className="form-field-2x">
              <label className="form-label" htmlFor="edit-facility-name">
                Facility Name
              </label>
              <input
                id="edit-facility-name"
                className="form-input"
                value={editor.name}
                onChange={(event) => setEditor({ ...editor, name: event.target.value })}
              />
            </div>
            <div className="form-field-2x">
              <label className="form-label" htmlFor="edit-facility-address">
                Address
              </label>
              <input
                id="edit-facility-address"
                className="form-input"
                value={editor.address}
                onChange={(event) => setEditor({ ...editor, address: event.target.value })}
              />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div className="form-field-2x">
                <label className="form-label" htmlFor="edit-facility-district">
                  District
                </label>
                <input
                  id="edit-facility-district"
                  className="form-input"
                  value={editor.district ?? ""}
                  onChange={(event) => setEditor({ ...editor, district: event.target.value })}
                />
              </div>
              <div className="form-field-2x">
                <label className="form-label" htmlFor="edit-facility-state">
                  State
                </label>
                <input
                  id="edit-facility-state"
                  className="form-input"
                  value={editor.state ?? ""}
                  onChange={(event) => setEditor({ ...editor, state: event.target.value })}
                />
              </div>
            </div>
            <div className="form-field-2x">
              <label className="form-label" htmlFor="edit-facility-capacity">
                Total Capacity (kg)
              </label>
              <input
                id="edit-facility-capacity"
                className="form-input"
                type="number"
                min={0}
                value={editor.totalCapacityKg ?? ""}
                onChange={(event) => setEditor({ ...editor, totalCapacityKg: event.target.value })}
              />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div className="form-field-2x">
                <label className="form-label" htmlFor="edit-temp-min">
                  Min Temperature (°C)
                </label>
                <input
                  id="edit-temp-min"
                  className="form-input"
                  type="number"
                  step="0.1"
                  value={editor.temperatureMin ?? ""}
                  onChange={(event) => setEditor({ ...editor, temperatureMin: event.target.value })}
                />
              </div>
              <div className="form-field-2x">
                <label className="form-label" htmlFor="edit-temp-max">
                  Max Temperature (°C)
                </label>
                <input
                  id="edit-temp-max"
                  className="form-input"
                  type="number"
                  step="0.1"
                  value={editor.temperatureMax ?? ""}
                  onChange={(event) => setEditor({ ...editor, temperatureMax: event.target.value })}
                />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div className="form-field-2x">
                <label className="form-label" htmlFor="edit-humidity-min">
                  Min Humidity (%)
                </label>
                <input
                  id="edit-humidity-min"
                  className="form-input"
                  type="number"
                  step="0.1"
                  value={editor.humidityMin ?? ""}
                  onChange={(event) => setEditor({ ...editor, humidityMin: event.target.value })}
                />
              </div>
              <div className="form-field-2x">
                <label className="form-label" htmlFor="edit-humidity-max">
                  Max Humidity (%)
                </label>
                <input
                  id="edit-humidity-max"
                  className="form-input"
                  type="number"
                  step="0.1"
                  value={editor.humidityMax ?? ""}
                  onChange={(event) => setEditor({ ...editor, humidityMax: event.target.value })}
                />
              </div>
            </div>
            <Toggle
              checked={Boolean(editor.powerBackup)}
              onChange={(checked) => setEditor({ ...editor, powerBackup: checked })}
              label="Power Backup Available"
            />
            <Toggle
              checked={Boolean(editor.loadingFacility)}
              onChange={(checked) => setEditor({ ...editor, loadingFacility: checked })}
              label="Loading Facility Available"
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
