import { useEffect, useState } from "react";
import type { TransportStatus } from "@scs/shared-types";
import {
  fetchAdminTransport,
  fetchAdminTransports,
  updateAdminTransportStatus,
} from "@/api/client";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { AdminChartLegend, AdminDonutChart, AdminMetricCard } from "@/components/AdminAnalytics";
import type { ChartSlice } from "@/components/AdminAnalytics";

const TRANSPORT_STATUSES: TransportStatus[] = [
  "PENDING",
  "ASSIGNED",
  "ACCEPTED",
  "PICKUP_STARTED",
  "PICKED_UP",
  "IN_TRANSIT",
  "DELIVERED",
  "CANCELLED",
];

function formatDate(value?: string | Date | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatAmount(amount: string): string {
  const num = Number(amount);
  if (Number.isNaN(num)) return amount;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

function getTransportStatusClass(status: string): string {
  const statusColors: Record<string, string> = {
    PENDING: "status-badge--warning",
    ASSIGNED: "status-badge--info",
    ACCEPTED: "status-badge--info",
    PICKUP_STARTED: "status-badge--warning",
    PICKED_UP: "status-badge--info",
    IN_TRANSIT: "status-badge--info",
    DELIVERED: "status-badge--success",
    CANCELLED: "status-badge--danger",
  };
  return statusColors[status] || "status-badge--muted";
}

interface AdminTransportItem {
  id: string;
  orderId: string | null;
  transporterId: string | null;
  status: string;
  quantityKg: string;
  price: string;
  pickupAddress: string;
  deliveryAddress: string;
  pickupAt: string | Date | null;
  deliveredAt: string | Date | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  order?: {
    id: string;
    orderNumber: string;
    buyer?: { id: string; name: string } | null;
    farmer?: { id: string; name: string } | null;
  } | null;
  transporter?: { id: string; companyName: string } | null;
  vehicle?: { id: string; vehicleNumber: string; vehicleType: string } | null;
}

interface TransportListResponse {
  items: AdminTransportItem[];
  page: number;
  pageSize: number;
  total: number;
}

const ADMIN_TRANSPORT_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["ASSIGNED", "CANCELLED"],
  ASSIGNED: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["PICKUP_STARTED", "CANCELLED"],
  PICKUP_STARTED: ["PICKED_UP", "CANCELLED"],
  PICKED_UP: ["IN_TRANSIT"],
  IN_TRANSIT: ["DELIVERED"],
};

export function TransportManagementPage() {
  const [transports, setTransports] = useState<AdminTransportItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<TransportStatus | "ALL">("ALL");
  const [selectedTransport, setSelectedTransport] = useState<AdminTransportItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [mutationStatus, setMutationStatus] = useState("");
  const [mutationLoading, setMutationLoading] = useState(false);
  const [mutationNotice, setMutationNotice] = useState<string | null>(null);

  const loadTransports = async (targetPage = page) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page: targetPage,
        pageSize,
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
      };
      const result = await fetchAdminTransports<TransportListResponse>(params);
      setTransports(result.items ?? []);
      setTotal(result.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transports could not be loaded.");
      setTransports([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadTransports(1);
    setPage(1);
  }, [statusFilter]);

  const openDetail = async (transportId: string) => {
    setDetailLoading(true);
    setDetailError(null);
    setMutationNotice(null);
    try {
      const transport = await fetchAdminTransport<AdminTransportItem>(transportId);
      setSelectedTransport(transport);
      setMutationStatus("");
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Transport could not be loaded.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedTransport || !mutationStatus) return;
    setMutationLoading(true);
    setMutationNotice(null);
    try {
      const updated = await updateAdminTransportStatus<AdminTransportItem>(selectedTransport.id, {
        status: mutationStatus,
      });
      setSelectedTransport(updated);
      setMutationNotice("Transport status updated successfully.");
      void loadTransports(page);
    } catch (err) {
      setMutationNotice(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setMutationLoading(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize);
  const allowedTransitions = selectedTransport
    ? (ADMIN_TRANSPORT_TRANSITIONS[selectedTransport.status] ?? [])
    : [];

  // Calculate KPIs
  const inTransit = transports.filter((t) =>
    ["PICKUP_STARTED", "PICKED_UP", "IN_TRANSIT"].includes(t.status),
  ).length;
  const delivered = transports.filter((t) => t.status === "DELIVERED").length;
  const transportStatusData: ChartSlice[] = [
    {
      name: "Pending",
      value: transports.filter((item) => item.status === "PENDING").length,
      color: "#D97706",
    },
    {
      name: "Assigned",
      value: transports.filter((item) => item.status === "ASSIGNED").length,
      color: "#2563EB",
    },
    {
      name: "Accepted",
      value: transports.filter((item) => item.status === "ACCEPTED").length,
      color: "#7C3AED",
    },
    { name: "In Transit", value: inTransit, color: "#EA580C" },
    { name: "Delivered", value: delivered, color: "#16A34A" },
    {
      name: "Cancelled",
      value: transports.filter((item) => item.status === "CANCELLED").length,
      color: "#DC2626",
    },
  ];

  if (isLoading) {
    return (
      <LoadingState
        title="Loading Transport Management"
        message="Fetching transports from the admin API…"
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Transports could not be loaded"
        message={error}
        onRetry={() => void loadTransports()}
      />
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">Transport Management</h2>
            <p className="page-header-subtitle">
              Real-time logistics tracking with GPS monitoring and route optimization
            </p>
          </div>
        </div>
      </div>

      <div className="admin-kpi-chart-layout">
        <div className="admin-kpi-column">
          <AdminMetricCard
            label="Total Transports"
            value={total}
            detail="Matching current filter"
          />
          <AdminMetricCard label="In Transit" value={inTransit} detail="Active shipments" />
        </div>
        <section className="admin-chart-panel" aria-label="Transport status breakdown">
          <header className="admin-chart-panel-header">
            <div>
              <h3>Transport Status Breakdown</h3>
              <p>Current page · {transports.length} shipments</p>
            </div>
          </header>
          <div className="admin-status-chart-body">
            <AdminDonutChart
              data={transportStatusData}
              centerValue={transports.length}
              centerLabel="Shipments"
              chartLabel="Transport status breakdown"
            />
            <AdminChartLegend data={transportStatusData} />
          </div>
        </section>
      </div>

      <div className="filter-bar">
        <select
          className="form-select"
          aria-label="Transport status filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as TransportStatus | "ALL")}
          style={{ minWidth: "180px" }}
        >
          <option value="ALL">All statuses</option>
          {TRANSPORT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {transports.length === 0 ? (
        <EmptyState
          title="No transports found"
          message="No transport bookings match the current filter."
        />
      ) : (
        <>
          <div className="data-table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: "12%" }}>Transport ID</th>
                  <th style={{ width: "14%" }}>Order #</th>
                  <th style={{ width: "15%" }}>Status</th>
                  <th style={{ width: "14%" }}>Buyer</th>
                  <th style={{ width: "10%" }}>Qty (kg)</th>
                  <th style={{ width: "12%" }}>Price</th>
                  <th style={{ width: "13%" }}>Created</th>
                  <th style={{ width: "10%" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {transports.map((transport) => (
                  <tr key={transport.id}>
                    <td>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.8rem",
                          color: "var(--muted)",
                          fontFamily: "monospace",
                        }}
                      >
                        {transport.id.slice(0, 8)}...
                      </div>
                    </td>
                    <td>
                      {transport.order?.orderNumber ? (
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: "0.85rem",
                            color: "var(--primary)",
                            fontFamily: "monospace",
                          }}
                        >
                          {transport.order.orderNumber}
                        </div>
                      ) : (
                        <span style={{ color: "var(--muted)" }}>—</span>
                      )}
                    </td>
                    <td>
                      <span className={`status-badge ${getTransportStatusClass(transport.status)}`}>
                        <span className="status-badge-dot"></span>
                        {transport.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                        {transport.order?.buyer?.name ?? "—"}
                      </div>
                    </td>
                    <td>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.9rem",
                          color: "var(--text-primary)",
                        }}
                      >
                        {transport.quantityKg}
                      </div>
                    </td>
                    <td>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.9rem",
                          color: "var(--text-primary)",
                        }}
                      >
                        {formatAmount(transport.price)}
                      </div>
                    </td>
                    <td style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      {formatDate(transport.createdAt)}
                    </td>
                    <td>
                      <button
                        onClick={() => void openDetail(transport.id)}
                        className="ghost-button"
                        style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">
                Page {page} of {totalPages} · {total} transports
              </div>
              <div className="pagination-btns">
                <button
                  className="page-btn"
                  disabled={page <= 1}
                  onClick={() => {
                    const next = page - 1;
                    setPage(next);
                    void loadTransports(next);
                  }}
                >
                  Previous
                </button>
                <button className="page-btn active">{page}</button>
                <button
                  className="page-btn"
                  disabled={page >= totalPages}
                  onClick={() => {
                    const next = page + 1;
                    setPage(next);
                    void loadTransports(next);
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {selectedTransport && (
        <div className="drawer-backdrop" onClick={() => setSelectedTransport(null)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3 className="drawer-title">Transport Details</h3>
              <button
                onClick={() => setSelectedTransport(null)}
                className="drawer-close-btn"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="drawer-body">
              {detailLoading ? (
                <p style={{ color: "var(--text-secondary)" }}>Loading transport details…</p>
              ) : detailError ? (
                <p style={{ color: "var(--danger)" }}>{detailError}</p>
              ) : (
                <>
                  <div style={{ display: "grid", gap: "16px", marginBottom: "24px" }}>
                    <div>
                      <strong
                        style={{
                          color: "var(--text-primary)",
                          display: "block",
                          marginBottom: "4px",
                          fontSize: "0.85rem",
                        }}
                      >
                        Transport ID
                      </strong>
                      <p
                        style={{
                          margin: 0,
                          color: "var(--text-secondary)",
                          fontFamily: "monospace",
                          fontSize: "0.8rem",
                        }}
                      >
                        {selectedTransport.id}
                      </p>
                    </div>
                    <div>
                      <strong
                        style={{
                          color: "var(--text-primary)",
                          display: "block",
                          marginBottom: "4px",
                          fontSize: "0.85rem",
                        }}
                      >
                        Status
                      </strong>
                      <span
                        className={`status-badge ${getTransportStatusClass(selectedTransport.status)}`}
                      >
                        <span className="status-badge-dot"></span>
                        {selectedTransport.status}
                      </span>
                    </div>
                    <div>
                      <strong
                        style={{
                          color: "var(--text-primary)",
                          display: "block",
                          marginBottom: "4px",
                          fontSize: "0.85rem",
                        }}
                      >
                        Order Details
                      </strong>
                      {selectedTransport.order ? (
                        <>
                          <p
                            style={{
                              margin: 0,
                              color: "var(--text-secondary)",
                              fontSize: "0.9rem",
                              fontFamily: "monospace",
                            }}
                          >
                            {selectedTransport.order.orderNumber}
                          </p>
                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns: "1fr 1fr",
                              gap: "8px",
                              marginTop: "8px",
                            }}
                          >
                            <div>
                              <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--muted)" }}>
                                Buyer
                              </p>
                              <p
                                style={{
                                  margin: "2px 0 0",
                                  fontSize: "0.85rem",
                                  color: "var(--text-secondary)",
                                }}
                              >
                                {selectedTransport.order.buyer?.name ?? "—"}
                              </p>
                            </div>
                            <div>
                              <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--muted)" }}>
                                Farmer
                              </p>
                              <p
                                style={{
                                  margin: "2px 0 0",
                                  fontSize: "0.85rem",
                                  color: "var(--text-secondary)",
                                }}
                              >
                                {selectedTransport.order.farmer?.name ?? "—"}
                              </p>
                            </div>
                          </div>
                        </>
                      ) : (
                        <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.9rem" }}>
                          No associated order
                        </p>
                      )}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                      <div>
                        <strong
                          style={{
                            color: "var(--text-primary)",
                            display: "block",
                            marginBottom: "4px",
                            fontSize: "0.85rem",
                          }}
                        >
                          Quantity
                        </strong>
                        <p
                          style={{
                            margin: 0,
                            color: "var(--text-secondary)",
                            fontSize: "1.1rem",
                            fontWeight: 600,
                          }}
                        >
                          {selectedTransport.quantityKg} kg
                        </p>
                      </div>
                      <div>
                        <strong
                          style={{
                            color: "var(--text-primary)",
                            display: "block",
                            marginBottom: "4px",
                            fontSize: "0.85rem",
                          }}
                        >
                          Price
                        </strong>
                        <p
                          style={{
                            margin: 0,
                            color: "var(--text-secondary)",
                            fontSize: "1.1rem",
                            fontWeight: 600,
                          }}
                        >
                          {formatAmount(selectedTransport.price)}
                        </p>
                      </div>
                    </div>
                    <div>
                      <strong
                        style={{
                          color: "var(--text-primary)",
                          display: "block",
                          marginBottom: "4px",
                          fontSize: "0.85rem",
                        }}
                      >
                        📍 Pickup Address
                      </strong>
                      <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                        {selectedTransport.pickupAddress}
                      </p>
                    </div>
                    <div>
                      <strong
                        style={{
                          color: "var(--text-primary)",
                          display: "block",
                          marginBottom: "4px",
                          fontSize: "0.85rem",
                        }}
                      >
                        📍 Delivery Address
                      </strong>
                      <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                        {selectedTransport.deliveryAddress}
                      </p>
                    </div>
                    <div>
                      <strong
                        style={{
                          color: "var(--text-primary)",
                          display: "block",
                          marginBottom: "4px",
                          fontSize: "0.85rem",
                        }}
                      >
                        Transporter
                      </strong>
                      <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                        {selectedTransport.transporter?.companyName ?? "Not assigned"}
                      </p>
                    </div>
                    <div>
                      <strong
                        style={{
                          color: "var(--text-primary)",
                          display: "block",
                          marginBottom: "4px",
                          fontSize: "0.85rem",
                        }}
                      >
                        🚛 Vehicle
                      </strong>
                      <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                        {selectedTransport.vehicle
                          ? `${selectedTransport.vehicle.vehicleNumber} (${selectedTransport.vehicle.vehicleType})`
                          : "Not assigned"}
                      </p>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                      <div>
                        <strong
                          style={{
                            color: "var(--text-primary)",
                            display: "block",
                            marginBottom: "4px",
                            fontSize: "0.85rem",
                          }}
                        >
                          Picked Up
                        </strong>
                        <p
                          style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.85rem" }}
                        >
                          {formatDate(selectedTransport.pickupAt)}
                        </p>
                      </div>
                      <div>
                        <strong
                          style={{
                            color: "var(--text-primary)",
                            display: "block",
                            marginBottom: "4px",
                            fontSize: "0.85rem",
                          }}
                        >
                          Delivered
                        </strong>
                        <p
                          style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.85rem" }}
                        >
                          {formatDate(selectedTransport.deliveredAt)}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                      <div>
                        <strong
                          style={{
                            color: "var(--text-primary)",
                            display: "block",
                            marginBottom: "4px",
                            fontSize: "0.85rem",
                          }}
                        >
                          Created
                        </strong>
                        <p
                          style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.85rem" }}
                        >
                          {formatDate(selectedTransport.createdAt)}
                        </p>
                      </div>
                      <div>
                        <strong
                          style={{
                            color: "var(--text-primary)",
                            display: "block",
                            marginBottom: "4px",
                            fontSize: "0.85rem",
                          }}
                        >
                          Updated
                        </strong>
                        <p
                          style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.85rem" }}
                        >
                          {formatDate(selectedTransport.updatedAt)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="section-divider" />

                  <div
                    style={{
                      marginTop: 16,
                      padding: "16px",
                      background: "var(--cream)",
                      borderRadius: "12px",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <h4
                      style={{
                        margin: "0 0 8px",
                        fontSize: "0.9rem",
                        fontWeight: 600,
                        color: "var(--text-primary)",
                      }}
                    >
                      Route Details
                    </h4>
                    <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                      {selectedTransport.pickupAddress} → {selectedTransport.deliveryAddress}
                    </p>
                    <p
                      style={{ margin: "8px 0 0", fontSize: "0.8rem", color: "var(--muted)" }}
                      role="note"
                    >
                      Live GPS updates are unavailable because no location feed is connected.
                    </p>
                  </div>

                  {allowedTransitions.length > 0 && (
                    <form onSubmit={(e) => void handleStatusUpdate(e)} style={{ marginTop: 24 }}>
                      <div className="section-divider" />
                      <h4
                        style={{
                          margin: "16px 0 12px",
                          fontSize: "1rem",
                          fontWeight: 600,
                          color: "var(--text-primary)",
                        }}
                      >
                        Update Status
                      </h4>
                      <div className="form-field-2x">
                        <label className="form-label" htmlFor="transport-status-select">
                          Update Status
                        </label>
                        <select
                          id="transport-status-select"
                          className="form-select"
                          value={mutationStatus}
                          onChange={(e) => setMutationStatus(e.target.value)}
                        >
                          <option value="">— Select transition —</option>
                          {allowedTransitions.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      {mutationNotice && (
                        <p
                          style={{
                            margin: "12px 0 0",
                            padding: "8px 12px",
                            borderRadius: "8px",
                            background: mutationNotice.includes("successfully")
                              ? "var(--success-soft)"
                              : "var(--danger-soft)",
                            color: mutationNotice.includes("successfully")
                              ? "#047857"
                              : "var(--danger)",
                            fontSize: "0.9rem",
                          }}
                        >
                          {mutationNotice}
                        </p>
                      )}
                      <button
                        type="submit"
                        className="primary-button"
                        disabled={mutationLoading || !mutationStatus}
                        style={{ marginTop: 12, width: "100%" }}
                      >
                        {mutationLoading ? "Updating…" : "Update Status"}
                      </button>
                    </form>
                  )}
                  {allowedTransitions.length === 0 && (
                    <div
                      style={{
                        marginTop: 16,
                        padding: "12px",
                        background: "var(--info-soft)",
                        borderRadius: "8px",
                        border: "1px solid var(--info)",
                      }}
                    >
                      <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--info)" }}>
                        No further admin status transitions are available for this transport.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
