import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { DisputeDetailDto } from "@scs/shared-types";
import { fetchDisputeDetail, updateDisputeStatus } from "@/api/client";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";

const statusLabels: Record<string, string> = {
  OPEN: "Open",
  UNDER_REVIEW: "Under review",
  ESCALATED: "Escalated",
  RESOLVED: "Resolved",
  REJECTED: "Rejected",
};

function formatDate(value?: string | Date | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
}

export function DisputeDetailPage() {
  const { disputeId } = useParams();
  const [dispute, setDispute] = useState<DisputeDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("UNDER_REVIEW");
  const [resolution, setResolution] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadDispute = async () => {
    if (!disputeId) {
      setError("Dispute ID is missing.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchDisputeDetail<DisputeDetailDto>(disputeId);
      setDispute(result);
      setStatus(result.status);
      setResolution(result.resolution ?? "");
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Dispute details could not be loaded.";
      setError(message);
      setDispute(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadDispute();
  }, [disputeId]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!disputeId) return;

    setSaving(true);
    setNotice(null);

    try {
      const payload = {
        status,
        ...(resolution.trim() ? { resolution: resolution.trim() } : {}),
      };
      const result = await updateDisputeStatus<DisputeDetailDto>(disputeId, payload);
      setDispute(result);
      setStatus(result.status);
      setResolution(result.resolution ?? "");
      setNotice("Dispute status updated successfully.");
    } catch (caughtError) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Dispute status could not be updated.";
      setNotice(message);
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <LoadingState
        title="Loading Dispute"
        message="Fetching the dispute record from the real API…"
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Dispute details could not be loaded"
        message={error}
        onRetry={loadDispute}
      />
    );
  }

  if (!dispute) {
    return (
      <EmptyState
        title="Dispute not found"
        message="This dispute could not be found or is not accessible to the current administrator."
      />
    );
  }

  return (
    <div className="page-shell">
      <div
        style={{
          marginBottom: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Dispute Details</h2>
          <p className="page-subtitle">Dispute {dispute.id}</p>
        </div>
        <Link
          to="/admin/disputes"
          className="secondary-button"
          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
        >
          Back to disputes
        </Link>
      </div>

      <div className="dashboard-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <p className="stat-label">Status</p>
          <p className="stat-value">{statusLabels[dispute.status] ?? dispute.status}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Order</p>
          <p className="stat-value">{dispute.orderNumber ?? dispute.orderId ?? "—"}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Claimant</p>
          <p className="stat-value">{dispute.claimantName ?? dispute.openedById}</p>
        </div>
      </div>

      <div className="kpi-grid">
        <section className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Overview</h3>
          </div>
          <ul className="metric-list">
            <li>
              <span>Reason</span>
              <strong>{dispute.reason}</strong>
            </li>
            <li>
              <span>Description</span>
              <strong>{dispute.description ?? "—"}</strong>
            </li>
            <li>
              <span>Created</span>
              <strong>{formatDate(dispute.createdAt)}</strong>
            </li>
            <li>
              <span>Updated</span>
              <strong>{formatDate(dispute.updatedAt)}</strong>
            </li>
            <li>
              <span>Resolution</span>
              <strong>{dispute.resolution ?? "—"}</strong>
            </li>
            <li>
              <span>Resolved at</span>
              <strong>{formatDate(dispute.resolvedAt)}</strong>
            </li>
          </ul>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Order context</h3>
          </div>
          {dispute.order ? (
            <ul className="metric-list">
              <li>
                <span>Order ID</span>
                <strong>{dispute.order.id}</strong>
              </li>
              <li>
                <span>Order number</span>
                <strong>{dispute.order.orderNumber}</strong>
              </li>
              <li>
                <span>Buyer ID</span>
                <strong>{dispute.order.buyerId}</strong>
              </li>
              <li>
                <span>Farmer ID</span>
                <strong>{dispute.order.farmerId ?? "—"}</strong>
              </li>
              <li>
                <span>Order status</span>
                <strong>{dispute.order.status}</strong>
              </li>
              <li>
                <span>Total amount</span>
                <strong>{dispute.order.totalAmount}</strong>
              </li>
            </ul>
          ) : (
            <p className="page-subtitle">No related order context is available for this dispute.</p>
          )}
        </section>
      </div>

      <section className="panel" style={{ marginTop: 20 }}>
        <div className="panel-header">
          <h3 className="panel-title">Admin status update</h3>
        </div>
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 16 }}>
          <div className="form-field">
            <label htmlFor="dispute-status">Status</label>
            <select
              id="dispute-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #dfe7f5" }}
            >
              <option value="UNDER_REVIEW">Under review</option>
              <option value="ESCALATED">Escalated</option>
              <option value="RESOLVED">Resolved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="dispute-resolution">Resolution notes</label>
            <textarea
              id="dispute-resolution"
              value={resolution}
              onChange={(event) => setResolution(event.target.value)}
              rows={4}
              placeholder="Optional admin resolution notes"
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: 10,
                border: "1px solid #dfe7f5",
                resize: "vertical",
              }}
            />
          </div>

          {notice ? (
            <p
              style={{
                margin: 0,
                color: notice.startsWith("Dispute status updated") ? "#15803d" : "#b91c1c",
              }}
            >
              {notice}
            </p>
          ) : null}

          <button type="submit" className="primary-button" disabled={saving}>
            {saving ? "Updating…" : "Update status"}
          </button>
        </form>
      </section>
    </div>
  );
}
