import { Fragment, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { AuditLogDto } from "@scs/shared-types";
import { fetchAuditLogs } from "@/api/client";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { PaginationControls } from "@/components/PaginationControls";

const ACTION_VARIANT: Record<string, "success" | "warning" | "danger" | "info" | "muted"> = {
  USER_BANNED: "danger",
  USER_RESTORED: "success",
  USER_ROLE_CHANGED: "warning",
  PASSWORD_CHANGED: "warning",
  SESSIONS_REVOKED: "warning",
  FEE_CHANGED: "info",
  SETTINGS_CHANGED: "info",
  MARKET_PRICE_CONFIG_CHANGED: "info",
  STORAGE_HUB_CONFIG_CHANGED: "info",
  NOTIFICATION_PREFS_CHANGED: "info",
  CACHE_CLEARED: "muted",
  SETTINGS_RESET: "danger",
  MARKET_PRICE_SYNC_TRIGGERED: "info",
  PROFILE_UPDATED: "warning",
};

function formatTimestamp(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function maskIp(ip: string | null | undefined): string {
  if (!ip) return "—";
  const parts = ip.split(".");
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.x.x`;
  }
  const colons = ip.split(":");
  if (colons.length >= 2) {
    return `${colons[0]}:${colons[1]}:x:x:x:x:x:x`;
  }
  return "x.x.x.x";
}

function actionVariant(action: string): "success" | "warning" | "danger" | "info" | "muted" {
  return ACTION_VARIANT[action] ?? "info";
}

function actionLabel(action: string): string {
  return action
    .split("_")
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" ");
}

function getActionBadgeStyle(action: string): React.CSSProperties {
  const variant = actionVariant(action);
  const styleMap: Record<string, React.CSSProperties> = {
    success: {
      background: "var(--success-soft)",
      color: "var(--success)",
      border: "1px solid var(--success-subtle)",
    },
    warning: {
      background: "var(--warning-soft)",
      color: "var(--warning)",
      border: "1px solid var(--warning-subtle)",
    },
    danger: {
      background: "var(--danger-soft)",
      color: "var(--danger)",
      border: "1px solid var(--danger-subtle)",
    },
    info: {
      background: "var(--info-soft)",
      color: "var(--info)",
      border: "1px solid var(--info-subtle)",
    },
    muted: {
      background: "var(--muted-soft)",
      color: "var(--text-secondary)",
      border: "1px solid var(--border)",
    },
  };
  return (
    styleMap[variant] ?? {
      background: "var(--info-soft)",
      color: "var(--info)",
      border: "1px solid var(--info-subtle)",
    }
  );
}

function prettyPrintJson(value: unknown): string {
  try {
    if (value === undefined || value === null) return "";
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function RedactedJsonView({ data }: { data: unknown }) {
  const text = prettyPrintJson(data);
  if (!text) {
    return <span style={{ color: "var(--muted)", fontStyle: "italic" }}>No data</span>;
  }
  const parts = text.split(/(\[REDACTED\])/g);
  return (
    <pre
      style={{
        margin: 0,
        padding: "16px",
        background: "var(--cream)",
        borderRadius: "12px",
        fontSize: "0.8rem",
        lineHeight: 1.6,
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
        maxHeight: 300,
        overflow: "auto",
        border: "1px solid var(--border-subtle)",
        fontFamily: "monospace",
      }}
    >
      {parts.map((part, i) =>
        part === "[REDACTED]" ? (
          <span
            key={i}
            style={{
              color: "var(--danger)",
              fontWeight: 700,
              background: "var(--danger-soft)",
              padding: "2px 6px",
              borderRadius: "6px",
            }}
          >
            [REDACTED]
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </pre>
  );
}

export function AuditLogsPage() {
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [actorId, setActorId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const params = useMemo(
    () => ({
      page,
      pageSize,
      search: search.trim() || undefined,
      action: action.trim() || undefined,
      actorId: actorId.trim() || undefined,
      from: from || undefined,
      to: to || undefined,
    }),
    [page, pageSize, search, action, actorId, from, to],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ["audit-logs", params],
    queryFn: () => fetchAuditLogs(params),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    setPage(1);
    setExpandedRow(null);
  }, [search, action, actorId, from, to, pageSize]);

  const items: AuditLogDto[] = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / pageSize);
  const criticalActions = items.filter((item) => actionVariant(item.action) === "danger").length;
  const warningActions = items.filter((item) => actionVariant(item.action) === "warning").length;

  if (isLoading && !data) {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div className="page-header-row">
            <div>
              <h2 className="page-header-title">System & Audit Logs</h2>
              <p className="page-header-subtitle">
                Administrative actions and system events with automatic sensitive field redaction
              </p>
            </div>
          </div>
        </div>
        <LoadingSkeleton variant="table" lines={10} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div className="page-header-row">
            <div>
              <h2 className="page-header-title">System & Audit Logs</h2>
              <p className="page-header-subtitle">
                Administrative actions and system events with automatic sensitive field redaction
              </p>
            </div>
          </div>
        </div>
        <ErrorState
          title="Audit logs could not be loaded"
          message={error instanceof Error ? error.message : "Unknown error occurred."}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const handleRowClick = (item: AuditLogDto) => {
    setExpandedRow((prev) => (prev === item.id ? null : item.id));
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">System & Audit Logs</h2>
            <p className="page-header-subtitle">
              Administrative actions and system events with automatic sensitive field redaction
            </p>
          </div>
          <button
            className="secondary-button"
            onClick={() => refetch()}
            style={{ minWidth: "120px" }}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      <div
        aria-label="Audit event summary"
        style={{ display: "flex", gap: 24, flexWrap: "wrap", margin: "16px 0" }}
      >
        <div>
          <strong>Total Events</strong>
          <span> {total}</span>
        </div>
        <div>
          <strong>Critical Actions</strong>
          <span> {criticalActions}</span>
        </div>
        <div>
          <strong>Warning Actions</strong>
          <span> {warningActions}</span>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gap: "12px",
          gridTemplateColumns:
            "minmax(220px, 1.5fr) repeat(2, minmax(150px, 1fr)) repeat(2, minmax(140px, 0.8fr))",
          alignItems: "end",
          padding: "16px",
          background: "var(--surface)",
          borderRadius: "12px",
          border: "1px solid var(--border)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <label className="form-label" htmlFor="audit-search" style={{ margin: 0 }}>
            🔍 Search
          </label>
          <input
            id="audit-search"
            className="form-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Action / entity / ID…"
            style={{
              borderRadius: "8px",
              fontSize: "0.9rem",
              padding: "10px 12px",
            }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <label className="form-label" htmlFor="audit-action" style={{ margin: 0 }}>
            ⚙️ Action
          </label>
          <input
            id="audit-action"
            className="form-input"
            type="text"
            value={action}
            onChange={(e) => setAction(e.target.value)}
            placeholder="e.g. USER_BANNED"
            style={{
              borderRadius: "8px",
              fontSize: "0.9rem",
              padding: "10px 12px",
            }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <label className="form-label" htmlFor="audit-actor" style={{ margin: 0 }}>
            👤 Actor ID
          </label>
          <input
            id="audit-actor"
            className="form-input"
            type="text"
            value={actorId}
            onChange={(e) => setActorId(e.target.value)}
            placeholder="User ID"
            style={{
              borderRadius: "8px",
              fontSize: "0.9rem",
              padding: "10px 12px",
            }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <label className="form-label" htmlFor="audit-from" style={{ margin: 0 }}>
            📅 From
          </label>
          <input
            id="audit-from"
            className="form-input"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            style={{
              borderRadius: "8px",
              fontSize: "0.9rem",
              padding: "10px 12px",
            }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <label className="form-label" htmlFor="audit-to" style={{ margin: 0 }}>
            📅 To
          </label>
          <input
            id="audit-to"
            className="form-input"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            style={{
              borderRadius: "8px",
              fontSize: "0.9rem",
              padding: "10px 12px",
            }}
          />
        </div>
      </div>

      {items.length === 0 && !isLoading ? (
        <EmptyState
          title="No audit records found"
          message="Try adjusting filters or check back later once administrative actions have been performed."
        />
      ) : (
        <>
          <div className="data-table-wrap">
            <table style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr
                  style={{
                    background: "var(--surface)",
                    borderBottom: "2px solid var(--border)",
                  }}
                >
                  <th
                    style={{
                      width: "16%",
                      textAlign: "left",
                      padding: "14px 16px",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    ⏱️ Timestamp
                  </th>
                  <th
                    style={{
                      width: "16%",
                      textAlign: "left",
                      padding: "14px 16px",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    👤 Actor
                  </th>
                  <th
                    style={{
                      width: "18%",
                      textAlign: "left",
                      padding: "14px 16px",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    ⚙️ Action
                  </th>
                  <th
                    style={{
                      width: "20%",
                      textAlign: "left",
                      padding: "14px 16px",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    📦 Entity / ID
                  </th>
                  <th
                    style={{
                      width: "12%",
                      textAlign: "left",
                      padding: "14px 16px",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    🌐 IP Address
                  </th>
                  <th
                    style={{
                      width: "18%",
                      textAlign: "left",
                      padding: "14px 16px",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    🔧 User-Agent
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isExpanded = expandedRow === item.id;
                  return (
                    <Fragment key={item.id}>
                      <tr
                        onClick={() => handleRowClick(item)}
                        style={{
                          cursor: "pointer",
                          background: isExpanded ? "var(--primary-soft)" : "var(--background)",
                          borderBottom: "1px solid var(--border)",
                          transition: "all 0.15s ease",
                        }}
                        onMouseEnter={(e) => {
                          (e.currentTarget as HTMLElement).style.background = "var(--surface)";
                        }}
                        onMouseLeave={(e) => {
                          (e.currentTarget as HTMLElement).style.background = isExpanded
                            ? "var(--primary-soft)"
                            : "var(--background)";
                        }}
                      >
                        <td
                          style={{
                            fontSize: "0.8rem",
                            color: "var(--text-secondary)",
                            padding: "12px 16px",
                            fontFamily: "monospace",
                            fontWeight: 500,
                          }}
                        >
                          {formatTimestamp(item.createdAt)}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          {item.userId ? (
                            <div>
                              <div
                                style={{
                                  fontWeight: 600,
                                  fontSize: "0.85rem",
                                  color: "var(--text-primary)",
                                  lineHeight: 1.3,
                                }}
                              >
                                {item.actorName ?? "—"}
                              </div>
                              <div
                                style={{
                                  color: "var(--text-secondary)",
                                  fontSize: "0.75rem",
                                  fontFamily: "monospace",
                                  marginTop: "3px",
                                }}
                              >
                                {item.actorEmail ?? item.userId.slice(0, 10)}
                              </div>
                            </div>
                          ) : (
                            <span
                              style={{
                                display: "inline-block",
                                padding: "4px 10px",
                                background: "var(--muted-soft)",
                                color: "var(--text-secondary)",
                                borderRadius: "6px",
                                fontSize: "0.75rem",
                                fontWeight: 600,
                                letterSpacing: "0.3px",
                              }}
                            >
                              System
                            </span>
                          )}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "6px 12px",
                              borderRadius: "8px",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              letterSpacing: "0.3px",
                              ...getActionBadgeStyle(item.action),
                            }}
                          >
                            <span
                              style={{
                                width: "6px",
                                height: "6px",
                                borderRadius: "50%",
                                background: "currentColor",
                                opacity: 0.8,
                              }}
                            ></span>
                            {actionLabel(item.action)}
                          </span>
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <div>
                            <div
                              style={{
                                fontWeight: 600,
                                textTransform: "uppercase",
                                fontSize: "0.75rem",
                                letterSpacing: 0.5,
                                color: "var(--text-primary)",
                                lineHeight: 1.3,
                              }}
                            >
                              {item.entity}
                            </div>
                            <div
                              style={{
                                color: "var(--text-secondary)",
                                fontSize: "0.75rem",
                                fontFamily: "monospace",
                                marginTop: "3px",
                                wordBreak: "break-all",
                              }}
                            >
                              {item.entityId ?? "—"}
                            </div>
                          </div>
                        </td>
                        <td
                          style={{
                            padding: "12px 16px",
                            fontFamily: "monospace",
                            fontSize: "0.8rem",
                            color: "var(--text-secondary)",
                            fontWeight: 500,
                          }}
                        >
                          {maskIp(item.ipAddress)}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <div
                            style={{
                              maxWidth: 200,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              color: "var(--text-secondary)",
                              fontSize: "0.75rem",
                              fontFamily: "monospace",
                            }}
                            title={item.userAgent ?? undefined}
                          >
                            {item.userAgent ?? "—"}
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr
                          key={`${item.id}-details`}
                          style={{
                            background: "var(--cream)",
                            borderBottom: "1px solid var(--border)",
                          }}
                        >
                          <td colSpan={6} style={{ padding: "24px" }}>
                            <div style={{ display: "grid", gap: 20 }}>
                              <div>
                                <h4
                                  style={{
                                    margin: "0 0 8px",
                                    fontSize: "0.95rem",
                                    fontWeight: 600,
                                    color: "var(--text-primary)",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "8px",
                                  }}
                                >
                                  <span style={{ fontSize: "1.2rem" }}>🔍</span>
                                  JSON Inspector
                                </h4>
                                <p
                                  style={{
                                    margin: "0 0 16px",
                                    fontSize: "0.85rem",
                                    color: "var(--text-secondary)",
                                    lineHeight: 1.4,
                                  }}
                                >
                                  Sensitive fields are automatically redacted for security
                                  compliance
                                </p>
                              </div>

                              {item.reason && (
                                <div>
                                  <div
                                    style={{
                                      fontWeight: 600,
                                      marginBottom: 8,
                                      fontSize: "0.9rem",
                                      color: "var(--text-primary)",
                                    }}
                                  >
                                    📝 Reason
                                  </div>
                                  <div
                                    style={{
                                      padding: "12px 16px",
                                      background: "var(--surface)",
                                      borderRadius: "10px",
                                      border: "1px solid var(--border)",
                                      color: "var(--text-primary)",
                                      fontSize: "0.9rem",
                                      lineHeight: 1.5,
                                    }}
                                  >
                                    {item.reason}
                                  </div>
                                </div>
                              )}

                              <div
                                style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}
                              >
                                <div>
                                  <div
                                    style={{
                                      fontWeight: 600,
                                      marginBottom: 8,
                                      fontSize: "0.9rem",
                                      color: "var(--text-primary)",
                                    }}
                                  >
                                    📄 Old Data
                                  </div>
                                  <RedactedJsonView data={item.oldData} />
                                </div>
                                <div>
                                  <div
                                    style={{
                                      fontWeight: 600,
                                      marginBottom: 8,
                                      fontSize: "0.9rem",
                                      color: "var(--text-primary)",
                                    }}
                                  >
                                    📄 New Data
                                  </div>
                                  <RedactedJsonView data={item.newData} />
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <div className="pagination-info">
              Showing {items.length > 0 ? (page - 1) * pageSize + 1 : 0}–
              {Math.min(page * pageSize, total)} of {total} records
              <select
                className="form-select"
                style={{ marginLeft: 16, width: "auto", padding: "6px 12px", fontSize: "0.85rem" }}
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
              >
                <option value={10}>10 per page</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
              </select>
            </div>
            <PaginationControls
              page={page}
              totalPages={totalPages}
              disabled={isFetching}
              onPageChange={setPage}
            />
          </div>
        </>
      )}
    </div>
  );
}

export default AuditLogsPage;
