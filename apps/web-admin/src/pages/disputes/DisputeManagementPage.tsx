import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { DisputeListResponse, DisputeStatus, DisputeSummaryDto } from "@scs/shared-types";
import { fetchDisputes } from "@/api/client";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { AdminChartLegend, AdminDonutChart, AdminMetricCard } from "@/components/AdminAnalytics";
import type { ChartSlice } from "@/components/AdminAnalytics";

const disputeStatusLabels: Record<string, string> = {
  OPEN: "Open",
  UNDER_REVIEW: "Under Review",
  ESCALATED: "Escalated",
  RESOLVED: "Resolved",
  REJECTED: "Rejected",
};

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

function getDisputeStatusClass(status: string): string {
  const statusColors: Record<string, string> = {
    OPEN: "status-badge--danger",
    UNDER_REVIEW: "status-badge--warning",
    ESCALATED: "status-badge--danger",
    RESOLVED: "status-badge--success",
    REJECTED: "status-badge--muted",
  };
  return statusColors[status] || "status-badge--muted";
}

export function DisputeManagementPage() {
  const [disputes, setDisputes] = useState<DisputeSummaryDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<DisputeStatus | "ALL">("ALL");

  const loadDisputes = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params = statusFilter === "ALL" ? {} : { status: statusFilter };
      const result = await fetchDisputes<DisputeListResponse>(params);
      setDisputes(result.items ?? []);
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Dispute data could not be loaded.";
      setError(message);
      setDisputes([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadDisputes();
  }, [statusFilter]);

  const summary = useMemo(() => {
    const total = disputes.length;
    const open = disputes.filter((dispute) => dispute.status === "OPEN").length;
    const underReview = disputes.filter((dispute) => dispute.status === "UNDER_REVIEW").length;
    const escalated = disputes.filter((dispute) => dispute.status === "ESCALATED").length;
    const active = open + underReview + escalated;
    return { total, open, underReview, escalated, active };
  }, [disputes]);

  const disputeStatusData: ChartSlice[] = [
    { name: "Open", value: summary.open, color: "#DC2626" },
    { name: "Under Review", value: summary.underReview, color: "#D97706" },
    { name: "Escalated", value: summary.escalated, color: "#7C3AED" },
    {
      name: "Resolved",
      value: disputes.filter((item) => item.status === "RESOLVED").length,
      color: "#16A34A",
    },
    {
      name: "Rejected",
      value: disputes.filter((item) => item.status === "REJECTED").length,
      color: "#6B7280",
    },
  ];

  if (isLoading) {
    return (
      <LoadingState
        title="Loading Dispute Management"
        message="Fetching disputes from the existing admin API…"
      />
    );
  }

  if (error) {
    return (
      <ErrorState title="Dispute data could not be loaded" message={error} onRetry={loadDisputes} />
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">Dispute Management</h2>
            <p className="page-header-subtitle">
              Review and resolve customer disputes across marketplace transactions
            </p>
          </div>
        </div>
      </div>

      <div className="admin-kpi-chart-layout">
        <div className="admin-kpi-column">
          <AdminMetricCard
            label="Total Disputes"
            value={summary.total}
            detail="Current result set"
          />
          <AdminMetricCard
            label="Active / Open Cases"
            value={summary.active}
            detail={summary.active > 0 ? "Requires attention" : "No active disputes"}
          />
        </div>
        <section className="admin-chart-panel" aria-label="Dispute status distribution">
          <header className="admin-chart-panel-header">
            <div>
              <h3>Dispute Status Distribution</h3>
              <p>Current result set</p>
            </div>
          </header>
          <div className="admin-status-chart-body">
            <AdminDonutChart
              data={disputeStatusData}
              centerValue={summary.total}
              centerLabel="Disputes"
              chartLabel="Dispute status distribution"
            />
            <AdminChartLegend data={disputeStatusData} />
          </div>
        </section>
      </div>

      <div className="filter-bar">
        <select
          className="form-select"
          aria-label="Dispute status filter"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as DisputeStatus | "ALL")}
          style={{ minWidth: "180px" }}
        >
          <option value="ALL">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="ESCALATED">Escalated</option>
          <option value="RESOLVED">Resolved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      <div className="data-table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: "15%" }}>Dispute ID</th>
              <th style={{ width: "18%" }}>Claimant Name</th>
              <th style={{ width: "15%" }}>Linked Order ID</th>
              <th style={{ width: "20%" }}>Reason</th>
              <th style={{ width: "12%" }}>Status</th>
              <th style={{ width: "12%" }}>Updated</th>
              <th style={{ width: "8%" }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {disputes.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <EmptyState
                    title="No disputes found"
                    message="There are no disputes matching the current status filter."
                  />
                </td>
              </tr>
            ) : (
              disputes.map((dispute) => (
                <tr key={dispute.id}>
                  <td>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: "0.85rem",
                        color: "var(--primary)",
                        fontFamily: "monospace",
                      }}
                    >
                      {dispute.id.slice(0, 8)}...
                    </div>
                  </td>
                  <td>
                    <div
                      style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-primary)" }}
                    >
                      {dispute.claimantName ?? "Unknown"}
                    </div>
                  </td>
                  <td
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--text-secondary)",
                      fontFamily: "monospace",
                    }}
                  >
                    {dispute.orderNumber ?? dispute.orderId?.slice(0, 12) ?? "—"}
                  </td>
                  <td>
                    <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                      {dispute.reason}
                    </div>
                  </td>
                  <td>
                    <span className={`status-badge ${getDisputeStatusClass(dispute.status)}`}>
                      <span className="status-badge-dot"></span>
                      {disputeStatusLabels[dispute.status] ?? dispute.status}
                    </span>
                  </td>
                  <td style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    {formatDate(dispute.updatedAt)}
                  </td>
                  <td>
                    <Link to={`/admin/disputes/${dispute.id}`}>
                      <button
                        className="primary-button"
                        style={{
                          padding: "6px 12px",
                          fontSize: "0.85rem",
                          background: "linear-gradient(135deg, #A33B08 0%, #802300 100%)",
                        }}
                      >
                        Review
                      </button>
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
