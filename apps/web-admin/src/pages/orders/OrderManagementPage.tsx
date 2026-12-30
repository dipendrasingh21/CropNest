import { useEffect, useState } from "react";
import type { OrderStatus } from "@scs/shared-types";
import {
  fetchAdminOrder,
  fetchAdminOrders,
  resolveAdminOrderReport,
  updateAdminOrderStatus,
} from "@/api/client";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { AdminChartLegend, AdminDonutChart, AdminMetricCard } from "@/components/AdminAnalytics";
import type { ChartSlice } from "@/components/AdminAnalytics";

const ORDER_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "COMPLETED",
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

function getOrderStatusClass(status: string): string {
  const statusColors: Record<string, string> = {
    PENDING: "status-badge--warning",
    CONFIRMED: "status-badge--info",
    PROCESSING: "status-badge--warning",
    COMPLETED: "status-badge--success",
    CANCELLED: "status-badge--danger",
  };
  return statusColors[status] || "status-badge--muted";
}

interface AdminOrderItem {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: string;
  buyer?: { id: string; name: string; email: string } | null;
  farmer?: { id: string; name: string; email: string } | null;
  items?: {
    id: string;
    lotNumber: string;
    quantityKg: string;
    pricePerKg: string;
    totalAmount: string;
  }[];
  payments?: { id: string; paymentNumber: string; amount: string; status: string; type: string }[];
  transports?: { id: string; status: string; quantityKg: string; price: string }[];
  disputes?: {
    id: string;
    status: string;
    reason: string;
    description: string | null;
    resolution: string | null;
    openedById: string;
    createdAt: string | Date;
  }[];
  createdAt: string | Date;
  updatedAt: string | Date;
}

interface OrderListResponse {
  items: AdminOrderItem[];
  page: number;
  pageSize: number;
  total: number;
}

const ADMIN_ORDER_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["COMPLETED", "CANCELLED"],
};

export function OrderManagementPage() {
  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "ALL">("ALL");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [mutationStatus, setMutationStatus] = useState("");
  const [mutationLoading, setMutationLoading] = useState(false);
  const [mutationNotice, setMutationNotice] = useState<string | null>(null);
  const [reportNotes, setReportNotes] = useState("");

  const loadOrders = async (targetPage = page) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page: targetPage,
        pageSize,
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
      };
      const result = await fetchAdminOrders<OrderListResponse>(params);
      setOrders(result.items ?? []);
      setTotal(result.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Orders could not be loaded.");
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders(1);
    setPage(1);
  }, [statusFilter]);

  const openDetail = async (orderId: string) => {
    setDetailLoading(true);
    setDetailError(null);
    setMutationNotice(null);
    try {
      const order = await fetchAdminOrder<AdminOrderItem>(orderId);
      setSelectedOrder(order);
      setMutationStatus("");
      setReportNotes("");
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Order could not be loaded.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedOrder || !mutationStatus) return;
    setMutationLoading(true);
    setMutationNotice(null);
    try {
      const updated = await updateAdminOrderStatus<AdminOrderItem>(selectedOrder.id, {
        status: mutationStatus,
      });
      setSelectedOrder(updated);
      setMutationNotice("Order status updated successfully.");
      void loadOrders(page);
    } catch (err) {
      setMutationNotice(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setMutationLoading(false);
    }
  };

  const handleReportResolution = async (decision: "ACCEPT" | "REJECT") => {
    if (!selectedOrder || reportNotes.trim().length < 5) return;
    setMutationLoading(true);
    setMutationNotice(null);
    try {
      const result = await resolveAdminOrderReport<{
        order: AdminOrderItem;
        report: unknown;
      }>(selectedOrder.id, { decision, notes: reportNotes.trim() });
      setSelectedOrder(result.order);
      setMutationNotice(`Report ${decision === "ACCEPT" ? "accepted" : "rejected"}.`);
      setReportNotes("");
      void loadOrders(page);
    } catch (err) {
      setMutationNotice(err instanceof Error ? err.message : "Report resolution failed.");
    } finally {
      setMutationLoading(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize);
  const allowedTransitions = selectedOrder
    ? (ADMIN_ORDER_TRANSITIONS[selectedOrder.status] ?? [])
    : [];
  const pendingReport = selectedOrder?.disputes?.find((dispute) =>
    ["OPEN", "UNDER_REVIEW", "ESCALATED"].includes(dispute.status),
  );

  // Calculate KPIs
  const cancelledOrders = orders.filter((o) => o.status === "CANCELLED").length;
  const totalValue = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const orderStatusData: ChartSlice[] = [
    {
      name: "Completed",
      value: orders.filter((order) => order.status === "COMPLETED").length,
      color: "#16A34A",
    },
    { name: "Cancelled", value: cancelledOrders, color: "#DC2626" },
    {
      name: "Pending",
      value: orders.filter((order) => ["PENDING", "PAYMENT_PENDING"].includes(order.status)).length,
      color: "#D97706",
    },
    {
      name: "Confirmed",
      value: orders.filter((order) => order.status === "CONFIRMED").length,
      color: "#2563EB",
    },
    {
      name: "Processing",
      value: orders.filter((order) =>
        [
          "PROCESSING",
          "PAID",
          "READY_FOR_DISPATCH",
          "DISPATCHED",
          "IN_TRANSIT",
          "DELIVERED",
        ].includes(order.status),
      ).length,
      color: "#7C3AED",
    },
  ];
  const categorizedOrders = orderStatusData.reduce((sum, slice) => sum + slice.value, 0);
  if (orders.length > categorizedOrders) {
    orderStatusData.push({
      name: "Other",
      value: orders.length - categorizedOrders,
      color: "#6B7280",
    });
  }

  if (isLoading) {
    return (
      <LoadingState
        title="Loading Order Management"
        message="Fetching orders from the admin API…"
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Orders could not be loaded"
        message={error}
        onRetry={() => void loadOrders()}
      />
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">Order Management</h2>
            <p className="page-header-subtitle">
              Platform-wide order visibility with status management and dispute resolution
            </p>
          </div>
        </div>
      </div>

      <div className="admin-kpi-chart-layout">
        <div className="admin-kpi-column">
          <AdminMetricCard label="Total Orders" value={total} detail="Matching current filter" />
          <AdminMetricCard
            label="Total Order Value"
            value={formatAmount(totalValue.toString())}
            detail="Current page value"
          />
        </div>
        <section className="admin-chart-panel" aria-label="Order status breakdown">
          <header className="admin-chart-panel-header">
            <div>
              <h3>Order Status Breakdown</h3>
              <p>Current page · {orders.length} orders</p>
            </div>
          </header>
          <div className="admin-status-chart-body">
            <AdminDonutChart
              data={orderStatusData}
              centerValue={orders.length}
              centerLabel="Orders"
              chartLabel="Order status breakdown"
            />
            <AdminChartLegend data={orderStatusData} />
          </div>
        </section>
      </div>

      <div className="filter-bar">
        <select
          className="form-select"
          aria-label="Order status filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | "ALL")}
          style={{ minWidth: "160px" }}
        >
          <option value="ALL">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {orders.length === 0 ? (
        <EmptyState title="No orders found" message="No orders match the current filter." />
      ) : (
        <>
          <div className="data-table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: "15%" }}>Order #</th>
                  <th style={{ width: "18%" }}>Buyer Name</th>
                  <th style={{ width: "18%" }}>Farmer Name</th>
                  <th style={{ width: "14%" }}>Total Amount</th>
                  <th style={{ width: "13%" }}>Status</th>
                  <th style={{ width: "14%" }}>Created</th>
                  <th style={{ width: "8%" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.9rem",
                          color: "var(--primary)",
                          fontFamily: "monospace",
                        }}
                      >
                        {order.orderNumber}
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
                        {order.buyer?.name ?? "—"}
                      </div>
                      {order.buyer?.email && (
                        <div
                          style={{
                            fontSize: "0.75rem",
                            color: "var(--text-secondary)",
                            marginTop: "2px",
                          }}
                        >
                          {order.buyer.email}
                        </div>
                      )}
                    </td>
                    <td>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.9rem",
                          color: "var(--text-primary)",
                        }}
                      >
                        {order.farmer?.name ?? "—"}
                      </div>
                    </td>
                    <td>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.95rem",
                          color: "var(--text-primary)",
                        }}
                      >
                        {formatAmount(order.totalAmount)}
                      </div>
                    </td>
                    <td>
                      <span className={`status-badge ${getOrderStatusClass(order.status)}`}>
                        <span className="status-badge-dot"></span>
                        {order.status}
                      </span>
                    </td>
                    <td style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      {formatDate(order.createdAt)}
                    </td>
                    <td>
                      <button
                        onClick={() => void openDetail(order.id)}
                        className="ghost-button"
                        style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                      >
                        View Details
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
                Page {page} of {totalPages} · {total} orders
              </div>
              <div className="pagination-btns">
                <button
                  className="page-btn"
                  disabled={page <= 1}
                  onClick={() => {
                    const next = page - 1;
                    setPage(next);
                    void loadOrders(next);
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
                    void loadOrders(next);
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {selectedOrder && (
        <div className="drawer-backdrop" onClick={() => setSelectedOrder(null)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3 className="drawer-title">Order Details — {selectedOrder.orderNumber}</h3>
              <button
                onClick={() => setSelectedOrder(null)}
                className="drawer-close-btn"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="drawer-body">
              {detailLoading ? (
                <p style={{ color: "var(--text-secondary)" }}>Loading order details…</p>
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
                        Order ID
                      </strong>
                      <p
                        style={{
                          margin: 0,
                          color: "var(--text-secondary)",
                          fontFamily: "monospace",
                          fontSize: "0.85rem",
                        }}
                      >
                        {selectedOrder.id}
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
                      <span className={`status-badge ${getOrderStatusClass(selectedOrder.status)}`}>
                        <span className="status-badge-dot"></span>
                        {selectedOrder.status}
                      </span>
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
                          Buyer
                        </strong>
                        <p
                          style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}
                        >
                          {selectedOrder.buyer ? `${selectedOrder.buyer.name}` : "—"}
                        </p>
                        {selectedOrder.buyer?.email && (
                          <p
                            style={{
                              margin: "2px 0 0",
                              color: "var(--muted)",
                              fontSize: "0.75rem",
                            }}
                          >
                            {selectedOrder.buyer.email}
                          </p>
                        )}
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
                          Farmer
                        </strong>
                        <p
                          style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}
                        >
                          {selectedOrder.farmer ? `${selectedOrder.farmer.name}` : "—"}
                        </p>
                        {selectedOrder.farmer?.email && (
                          <p
                            style={{
                              margin: "2px 0 0",
                              color: "var(--muted)",
                              fontSize: "0.75rem",
                            }}
                          >
                            {selectedOrder.farmer.email}
                          </p>
                        )}
                      </div>
                    </div>
                    <div
                      style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}
                    >
                      <div>
                        <strong
                          style={{
                            color: "var(--text-primary)",
                            display: "block",
                            marginBottom: "4px",
                            fontSize: "0.85rem",
                          }}
                        >
                          Total Amount
                        </strong>
                        <p
                          style={{
                            margin: 0,
                            color: "var(--text-secondary)",
                            fontSize: "1.1rem",
                            fontWeight: 600,
                          }}
                        >
                          {formatAmount(selectedOrder.totalAmount)}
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
                          Items
                        </strong>
                        <p
                          style={{
                            margin: 0,
                            color: "var(--text-secondary)",
                            fontSize: "1.1rem",
                            fontWeight: 600,
                          }}
                        >
                          {(selectedOrder.items ?? []).length}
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
                          Payments
                        </strong>
                        <p
                          style={{
                            margin: 0,
                            color: "var(--text-secondary)",
                            fontSize: "1.1rem",
                            fontWeight: 600,
                          }}
                        >
                          {(selectedOrder.payments ?? []).length}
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
                          {formatDate(selectedOrder.createdAt)}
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
                          {formatDate(selectedOrder.updatedAt)}
                        </p>
                      </div>
                    </div>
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
                        <label className="form-label" htmlFor="order-status-select">
                          Update Status
                        </label>
                        <select
                          id="order-status-select"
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
                    <div className="alert-banner alert-banner--info" role="status">
                      No further admin status transitions are available for this order.
                    </div>
                  )}

                  {pendingReport && (
                    <div style={{ marginTop: 24 }}>
                      <div className="section-divider" />
                      <h4
                        style={{
                          margin: "16px 0 8px",
                          fontSize: "1rem",
                          fontWeight: 600,
                          color: "var(--danger)",
                        }}
                      >
                        ⚠️ Pending Report — {pendingReport.status}
                      </h4>
                      <div
                        className="alert-banner alert-banner--warning"
                        style={{ marginBottom: 16 }}
                      >
                        <div className="alert-banner-content">
                          <p style={{ margin: 0, fontWeight: 600 }}>{pendingReport.reason}</p>
                          {pendingReport.description && (
                            <p style={{ margin: "4px 0 0", fontSize: "0.9rem" }}>
                              {pendingReport.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="form-field-2x">
                        <label className="form-label" htmlFor="report-resolution-notes">
                          Resolution Notes <span style={{ color: "var(--danger)" }}>*</span>
                        </label>
                        <p className="form-hint">Minimum 5 characters required</p>
                        <textarea
                          id="report-resolution-notes"
                          className="form-textarea"
                          minLength={5}
                          maxLength={2000}
                          value={reportNotes}
                          onChange={(event) => setReportNotes(event.target.value)}
                          rows={3}
                          placeholder="Explain the resolution decision..."
                        />
                      </div>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "12px",
                          marginTop: 12,
                        }}
                      >
                        <button
                          type="button"
                          className="danger-button"
                          disabled={mutationLoading || reportNotes.trim().length < 5}
                          onClick={() => void handleReportResolution("ACCEPT")}
                        >
                          Accept & Cancel Order
                        </button>
                        <button
                          type="button"
                          className="secondary-button"
                          disabled={mutationLoading || reportNotes.trim().length < 5}
                          onClick={() => void handleReportResolution("REJECT")}
                        >
                          Reject Report
                        </button>
                      </div>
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
