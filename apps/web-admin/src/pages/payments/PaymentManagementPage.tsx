import { useEffect, useState } from "react";
import type { PaymentStatus } from "@scs/shared-types";
import { fetchAdminPayment, fetchAdminPayments, updateAdminPaymentStatus } from "@/api/client";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { AdminChartLegend, AdminDonutChart, AdminMetricCard } from "@/components/AdminAnalytics";
import type { ChartSlice } from "@/components/AdminAnalytics";

const PAYMENT_STATUSES: PaymentStatus[] = [
  "PENDING",
  "PROCESSING",
  "SUCCESS",
  "FAILED",
  "REFUNDED",
  "PARTIALLY_REFUNDED",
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

function formatAmount(amount: string, currency: string = "INR"): string {
  const num = Number(amount);
  if (Number.isNaN(num)) return amount;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency,
    maximumFractionDigits: 0,
  }).format(num);
}

function getPaymentStatusClass(status: string): string {
  const statusColors: Record<string, string> = {
    PENDING: "status-badge--warning",
    PROCESSING: "status-badge--info",
    SUCCESS: "status-badge--success",
    FAILED: "status-badge--danger",
    REFUNDED: "status-badge--muted",
    PARTIALLY_REFUNDED: "status-badge--warning",
    HELD: "status-badge--warning",
    RELEASED: "status-badge--success",
    FROZEN: "status-badge--danger",
    DISPUTED: "status-badge--danger",
  };
  return statusColors[status] || "status-badge--muted";
}

interface AdminPaymentItem {
  id: string;
  paymentNumber: string;
  orderId: string | null;
  type: string;
  amount: string;
  status: string;
  currency: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  order?: {
    id: string;
    orderNumber: string;
    status: string;
    buyer?: { id: string; name: string } | null;
    escrowAccount?: {
      status: string;
      totalAmount: string;
      heldAmount: string;
      releasedAmount: string;
      refundedAmount: string;
      holdReceiptNumber: string | null;
      fullyReleasedAt: string | Date | null;
      frozenAt: string | Date | null;
      freezeReason: string | null;
      disputeReason: string | null;
    } | null;
  } | null;
  refundedAmount?: string;
}

interface PaymentListResponse {
  items: AdminPaymentItem[];
  page: number;
  pageSize: number;
  total: number;
}

const ADMIN_PAYMENT_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["PROCESSING", "FAILED"],
  PROCESSING: ["SUCCESS", "FAILED"],
};

export function PaymentManagementPage() {
  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | "ALL">("ALL");
  const [selectedPayment, setSelectedPayment] = useState<AdminPaymentItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [mutationStatus, setMutationStatus] = useState("");
  const [auditReason, setAuditReason] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mutationLoading, setMutationLoading] = useState(false);
  const [mutationNotice, setMutationNotice] = useState<string | null>(null);

  const loadPayments = async (targetPage = page) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page: targetPage,
        pageSize,
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
      };
      const result = await fetchAdminPayments<PaymentListResponse>(params);
      setPayments(result.items ?? []);
      setTotal(result.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payments could not be loaded.");
      setPayments([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadPayments(1);
    setPage(1);
  }, [statusFilter]);

  const openDetail = async (paymentId: string) => {
    setDetailLoading(true);
    setDetailError(null);
    setMutationNotice(null);
    try {
      const payment = await fetchAdminPayment<AdminPaymentItem>(paymentId);
      setSelectedPayment(payment);
      setMutationStatus("");
      setAuditReason("");
      setMfaCode("");
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Payment could not be loaded.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedPayment || !mutationStatus) return;
    if (auditReason.trim().length < 10 || !/^\d{6}$/.test(mfaCode)) {
      setMutationNotice(
        "Enter an audit reason (at least 10 characters) and a valid 6-digit MFA code.",
      );
      return;
    }
    setMutationLoading(true);
    setMutationNotice(null);
    try {
      const updated = await updateAdminPaymentStatus<AdminPaymentItem>(selectedPayment.id, {
        status: mutationStatus,
        auditReason: auditReason.trim(),
        mfaCode,
      });
      setSelectedPayment(updated);
      setMutationNotice("Payment status updated successfully.");
      setMutationStatus("");
      setAuditReason("");
      setMfaCode("");
      void loadPayments(page);
    } catch (err) {
      setMutationNotice(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setMutationLoading(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize);
  const allowedTransitions = selectedPayment
    ? (ADMIN_PAYMENT_TRANSITIONS[selectedPayment.status] ?? [])
    : [];

  // Calculate KPIs
  const totalGMV = payments
    .filter((p) => p.status === "SUCCESS")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const paymentStatusData: ChartSlice[] = [
    {
      name: "Success",
      value: payments.filter((payment) => payment.status === "SUCCESS").length,
      color: "#16A34A",
    },
    {
      name: "Failed",
      value: payments.filter((payment) => payment.status === "FAILED").length,
      color: "#DC2626",
    },
    {
      name: "Pending",
      value: payments.filter((payment) => payment.status === "PENDING").length,
      color: "#D97706",
    },
    {
      name: "Processing",
      value: payments.filter((payment) => payment.status === "PROCESSING").length,
      color: "#2563EB",
    },
    {
      name: "Refunded",
      value: payments.filter((payment) =>
        ["REFUNDED", "PARTIALLY_REFUNDED"].includes(payment.status),
      ).length,
      color: "#7C3AED",
    },
  ];

  if (isLoading) {
    return (
      <LoadingState
        title="Loading Payment Management"
        message="Fetching payments from the admin API…"
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Payments could not be loaded"
        message={error}
        onRetry={() => void loadPayments()}
      />
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">Payment Management</h2>
            <p className="page-header-subtitle">
              Platform-wide payment visibility with reconciliation and transaction monitoring
            </p>
          </div>
        </div>
      </div>

      <div className="admin-kpi-chart-layout">
        <div className="admin-kpi-column">
          <AdminMetricCard
            label="Total Transactions"
            value={total}
            detail="Matching current filter"
          />
          <AdminMetricCard
            label="Total GMV"
            value={formatAmount(totalGMV.toString())}
            detail="Current page successful"
          />
        </div>
        <section className="admin-chart-panel" aria-label="Payment status distribution">
          <header className="admin-chart-panel-header">
            <div>
              <h3>Payment Status Distribution</h3>
              <p>Current page · {payments.length} transactions</p>
            </div>
          </header>
          <div className="admin-status-chart-body">
            <AdminDonutChart
              data={paymentStatusData}
              centerValue={payments.length}
              centerLabel="Payments"
              chartLabel="Payment status distribution"
            />
            <AdminChartLegend data={paymentStatusData} />
          </div>
        </section>
      </div>

      <div className="filter-bar">
        <select
          className="form-select"
          aria-label="Payment status filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as PaymentStatus | "ALL")}
          style={{ minWidth: "180px" }}
        >
          <option value="ALL">All statuses</option>
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {payments.length === 0 ? (
        <EmptyState title="No payments found" message="No payments match the current filter." />
      ) : (
        <>
          <div className="data-table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: "16%" }}>Payment #</th>
                  <th style={{ width: "14%" }}>Type</th>
                  <th style={{ width: "14%" }}>Amount</th>
                  <th style={{ width: "13%" }}>Status</th>
                  <th style={{ width: "16%" }}>Order #</th>
                  <th style={{ width: "14%" }}>Buyer</th>
                  <th style={{ width: "13%" }}>Created</th>
                  <th style={{ width: "10%" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.9rem",
                          color: "var(--primary)",
                          fontFamily: "monospace",
                        }}
                      >
                        {payment.paymentNumber}
                      </div>
                    </td>
                    <td>
                      <div
                        style={{
                          fontSize: "0.85rem",
                          color: "var(--text-secondary)",
                          textTransform: "uppercase",
                          fontWeight: 600,
                        }}
                      >
                        {payment.type}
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
                        {formatAmount(payment.amount, payment.currency)}
                      </div>
                    </td>
                    <td>
                      <span className={`status-badge ${getPaymentStatusClass(payment.status)}`}>
                        <span className="status-badge-dot"></span>
                        {payment.status}
                      </span>
                    </td>
                    <td>
                      {payment.order?.orderNumber ? (
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: "0.85rem",
                            color: "var(--primary)",
                            fontFamily: "monospace",
                          }}
                        >
                          {payment.order.orderNumber}
                        </div>
                      ) : (
                        <span style={{ color: "var(--muted)" }}>—</span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                        {payment.order?.buyer?.name ?? "—"}
                      </div>
                    </td>
                    <td style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      {formatDate(payment.createdAt)}
                    </td>
                    <td>
                      <button
                        onClick={() => void openDetail(payment.id)}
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
                Page {page} of {totalPages} · {total} payments
              </div>
              <div className="pagination-btns">
                <button
                  className="page-btn"
                  disabled={page <= 1}
                  onClick={() => {
                    const next = page - 1;
                    setPage(next);
                    void loadPayments(next);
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
                    void loadPayments(next);
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {selectedPayment && (
        <div className="drawer-backdrop" onClick={() => setSelectedPayment(null)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3 className="drawer-title">Payment Details — {selectedPayment.paymentNumber}</h3>
              <button
                onClick={() => setSelectedPayment(null)}
                className="drawer-close-btn"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="drawer-body">
              {detailLoading ? (
                <p style={{ color: "var(--text-secondary)" }}>Loading payment details…</p>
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
                        Payment ID
                      </strong>
                      <p
                        style={{
                          margin: 0,
                          color: "var(--text-secondary)",
                          fontFamily: "monospace",
                          fontSize: "0.85rem",
                        }}
                      >
                        {selectedPayment.id}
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
                        className={`status-badge ${getPaymentStatusClass(selectedPayment.status)}`}
                      >
                        <span className="status-badge-dot"></span>
                        {selectedPayment.status}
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
                          Type
                        </strong>
                        <p
                          style={{
                            margin: 0,
                            color: "var(--text-secondary)",
                            fontSize: "0.9rem",
                            textTransform: "uppercase",
                            fontWeight: 600,
                          }}
                        >
                          {selectedPayment.type}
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
                          Amount
                        </strong>
                        <p
                          style={{
                            margin: 0,
                            color: "var(--text-secondary)",
                            fontSize: "1.1rem",
                            fontWeight: 600,
                          }}
                        >
                          {formatAmount(selectedPayment.amount, selectedPayment.currency)}
                        </p>
                        <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: "0.8rem" }}>
                          Refunded:{" "}
                          {formatAmount(
                            selectedPayment.refundedAmount ?? "0",
                            selectedPayment.currency,
                          )}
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
                        Order Details
                      </strong>
                      {selectedPayment.order ? (
                        <>
                          <p
                            style={{
                              margin: 0,
                              color: "var(--text-secondary)",
                              fontSize: "0.9rem",
                              fontFamily: "monospace",
                            }}
                          >
                            {selectedPayment.order.orderNumber}
                          </p>
                          <p
                            style={{
                              margin: "4px 0 0",
                              color: "var(--muted)",
                              fontSize: "0.75rem",
                            }}
                          >
                            Status:{" "}
                            <span
                              className={`status-badge ${getPaymentStatusClass(selectedPayment.order.status)}`}
                              style={{ fontSize: "0.7rem", padding: "2px 8px" }}
                            >
                              {selectedPayment.order.status}
                            </span>
                          </p>
                        </>
                      ) : (
                        <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.9rem" }}>
                          {selectedPayment.orderId ?? "No associated order"}
                        </p>
                      )}
                    </div>
                    <section
                      aria-label="Escrow ledger"
                      style={{
                        padding: 16,
                        background: "var(--cream)",
                        borderRadius: 12,
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      <h4
                        style={{
                          margin: "0 0 12px",
                          fontSize: "0.9rem",
                          fontWeight: 600,
                          color: "var(--text-primary)",
                        }}
                      >
                        Escrow ledger
                      </h4>
                      {selectedPayment.order?.escrowAccount ? (
                        <>
                          <p style={{ margin: "0 0 8px" }}>
                            Status:{" "}
                            <span
                              className={`status-badge ${getPaymentStatusClass(selectedPayment.order.escrowAccount.status)}`}
                            >
                              {selectedPayment.order.escrowAccount.status}
                            </span>
                          </p>
                          <p style={{ margin: "4px 0" }}>
                            Receipt: {selectedPayment.order.escrowAccount.holdReceiptNumber ?? "—"}
                          </p>
                          <p style={{ margin: "4px 0" }}>
                            Total:{" "}
                            {formatAmount(
                              selectedPayment.order.escrowAccount.totalAmount,
                              selectedPayment.currency,
                            )}
                          </p>
                          <p style={{ margin: "4px 0" }}>
                            Held:{" "}
                            {formatAmount(
                              selectedPayment.order.escrowAccount.heldAmount,
                              selectedPayment.currency,
                            )}
                          </p>
                          <p style={{ margin: "4px 0" }}>
                            Released:{" "}
                            {formatAmount(
                              selectedPayment.order.escrowAccount.releasedAmount,
                              selectedPayment.currency,
                            )}
                          </p>
                          <p style={{ margin: "4px 0" }}>
                            Refunded:{" "}
                            {formatAmount(
                              selectedPayment.order.escrowAccount.refundedAmount,
                              selectedPayment.currency,
                            )}
                          </p>
                          {selectedPayment.order.escrowAccount.fullyReleasedAt ? (
                            <p style={{ margin: "8px 0 0" }}>
                              Released at:{" "}
                              {formatDate(selectedPayment.order.escrowAccount.fullyReleasedAt)}
                            </p>
                          ) : null}
                          {selectedPayment.order.escrowAccount.freezeReason ||
                          selectedPayment.order.escrowAccount.disputeReason ? (
                            <p role="note" style={{ margin: "8px 0 0", color: "var(--danger)" }}>
                              Hold reason:{" "}
                              {selectedPayment.order.escrowAccount.freezeReason ??
                                selectedPayment.order.escrowAccount.disputeReason}
                            </p>
                          ) : null}
                        </>
                      ) : (
                        <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                          No escrow ledger entry is recorded for this order.
                        </p>
                      )}
                    </section>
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
                      <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                        {selectedPayment.order?.buyer?.name ?? "—"}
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
                          Created
                        </strong>
                        <p
                          style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.85rem" }}
                        >
                          {formatDate(selectedPayment.createdAt)}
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
                          {formatDate(selectedPayment.updatedAt)}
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
                      Gateway Transaction Logs
                    </h4>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "0.85rem",
                        color: "var(--text-secondary)",
                        fontStyle: "italic",
                      }}
                    >
                      No gateway integration logs available. Manual reconciliation required.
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
                        <label className="form-label" htmlFor="payment-status-select">
                          Update Status
                        </label>
                        <select
                          id="payment-status-select"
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
                      <div className="form-field-2x">
                        <label className="form-label" htmlFor="payment-audit-reason">
                          Audit reason (minimum 10 characters)
                        </label>
                        <textarea
                          id="payment-audit-reason"
                          className="form-textarea"
                          minLength={10}
                          maxLength={1000}
                          required
                          value={auditReason}
                          onChange={(event) => setAuditReason(event.target.value)}
                        />
                      </div>
                      <div className="form-field-2x">
                        <label className="form-label" htmlFor="payment-mfa-code">
                          Authenticator code
                        </label>
                        <input
                          id="payment-mfa-code"
                          className="form-input"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          pattern="[0-9]{6}"
                          maxLength={6}
                          required
                          value={mfaCode}
                          onChange={(event) =>
                            setMfaCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                          }
                        />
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
                        disabled={
                          mutationLoading ||
                          !mutationStatus ||
                          auditReason.trim().length < 10 ||
                          !/^\d{6}$/.test(mfaCode)
                        }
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
                        No further admin status transitions are available for this payment.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    className="secondary-button"
                    style={{ marginTop: 16, width: "100%" }}
                    disabled
                    title="Razorpay gateway orders, webhooks, and settlement data are not integrated yet."
                  >
                    Gateway reconciliation unavailable
                  </button>
                  <p className="page-subtitle" role="note">
                    Razorpay sandbox credentials and settlement/webhook integration are required
                    before this payment can be reconciled.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
