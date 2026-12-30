import { useEffect, useMemo, useState } from "react";
import type {
  AlertListResponseDto,
  DeviceListResponseDto,
  SensorDeviceDto,
  SensorReadingDto,
  StorageAlertDto,
  TelemetryHistoryResponseDto,
} from "@scs/shared-types";
import { fetchAlerts, fetchDevices, fetchTelemetry, updateAlertStatus } from "@/api/client";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import {
  AdminAreaTrendChart,
  AdminChartLegend,
  AdminDonutChart,
  AdminMetricCard,
} from "@/components/AdminAnalytics";
import type { ChartSlice, TrendPoint } from "@/components/AdminAnalytics";
import { useToast } from "@/components/Toast";

const formatTime = (value: Date | string | null | undefined) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

function getSeverityClass(severity: string): string {
  const severityColors: Record<string, string> = {
    CRITICAL: "status-badge--danger",
    WARNING: "status-badge--warning",
    INFO: "status-badge--info",
  };
  return severityColors[severity] || "status-badge--muted";
}

function getAlertStatusClass(status: string): string {
  const statusColors: Record<string, string> = {
    OPEN: "status-badge--danger",
    ACKNOWLEDGED: "status-badge--warning",
    RESOLVED: "status-badge--success",
  };
  return statusColors[status] || "status-badge--muted";
}

export function IotManagementPage() {
  const toast = useToast();
  const [devices, setDevices] = useState<SensorDeviceDto[]>([]);
  const [totalDevices, setTotalDevices] = useState(0);
  const [alerts, setAlerts] = useState<StorageAlertDto[]>([]);
  const [telemetry, setTelemetry] = useState<SensorReadingDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"devices" | "alerts">("devices");
  const [updatingAlertId, setUpdatingAlertId] = useState<string | null>(null);

  const acknowledgeAlert = async (alertId: string) => {
    setUpdatingAlertId(alertId);
    try {
      const updated = await updateAlertStatus<StorageAlertDto>(alertId, {
        status: "ACKNOWLEDGED",
      });
      setAlerts((current) => current.map((alert) => (alert.id === alertId ? updated : alert)));
      toast.showSuccess("Alert acknowledged");
    } catch (caughtError) {
      toast.showError(
        "Could not acknowledge alert",
        caughtError instanceof Error ? caughtError.message : "Please try again.",
      );
    } finally {
      setUpdatingAlertId(null);
    }
  };

  const loadIot = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [deviceResponse, alertResponse, telemetryResponse] = await Promise.all([
        fetchDevices<DeviceListResponseDto>({ page: 1, pageSize: 50 }),
        fetchAlerts<AlertListResponseDto>({ page: 1, pageSize: 50 }),
        fetchTelemetry<TelemetryHistoryResponseDto>({
          startDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          page: 1,
          pageSize: 100,
        }),
      ]);

      setDevices(deviceResponse.items ?? []);
      setTotalDevices(deviceResponse.total ?? deviceResponse.items?.length ?? 0);
      setAlerts(alertResponse.items ?? []);
      setTelemetry(telemetryResponse.items ?? []);
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : "IoT monitoring data could not be loaded.";
      setError(message);
      setDevices([]);
      setTotalDevices(0);
      setAlerts([]);
      setTelemetry([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadIot();
  }, []);

  const summary = useMemo(() => {
    const onlineDevices = devices.filter((device) => device.isActive && device.lastSeenAt).length;
    const activeAlerts = alerts.filter((alert) => alert.status === "OPEN").length;
    const criticalAlerts = alerts.filter((alert) => alert.severity === "CRITICAL").length;
    const offlineDevices = devices.length - onlineDevices;

    return { onlineDevices, activeAlerts, criticalAlerts, offlineDevices };
  }, [alerts, devices]);

  const sensorStatusData: ChartSlice[] = [
    { name: "Online", value: summary.onlineDevices, color: "#16A34A" },
    {
      name: "Warning",
      value: alerts.filter((alert) => alert.status === "OPEN" && alert.severity === "WARNING")
        .length,
      color: "#D97706",
    },
    { name: "Critical", value: summary.criticalAlerts, color: "#DC2626" },
    { name: "Offline", value: summary.offlineDevices, color: "#6B7280" },
  ];
  const sensorSignalTotal = sensorStatusData.reduce((sum, slice) => sum + slice.value, 0);
  const readingsByTime = [...telemetry].sort(
    (left, right) => new Date(left.recordedAt).getTime() - new Date(right.recordedAt).getTime(),
  );
  const temperatureTrend: TrendPoint[] = readingsByTime.flatMap((reading) =>
    reading.temperature === null
      ? []
      : [
          {
            date: new Date(reading.recordedAt).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            }),
            value: reading.temperature,
          },
        ],
  );
  const humidityTrend: TrendPoint[] = readingsByTime.flatMap((reading) =>
    reading.humidity === null
      ? []
      : [
          {
            date: new Date(reading.recordedAt).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            }),
            value: reading.humidity,
          },
        ],
  );

  if (isLoading) {
    return (
      <LoadingState
        title="Loading IoT Monitoring"
        message="Fetching devices and alert telemetry from the backend API…"
      />
    );
  }

  if (error) {
    return <ErrorState title="IoT data could not be loaded" message={error} onRetry={loadIot} />;
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">IoT Sensor Monitoring</h2>
            <p className="page-header-subtitle">
              Real-time cold-chain device health, telemetry tracking, and live temperature
              monitoring
            </p>
          </div>
        </div>
      </div>

      <div className="admin-kpi-chart-layout">
        <div className="admin-kpi-column">
          <AdminMetricCard
            label="Active Devices"
            value={summary.onlineDevices}
            detail="Online and reporting"
          />
          <AdminMetricCard label="Total Devices" value={totalDevices} detail="Registered sensors" />
        </div>
        <section className="admin-chart-panel" aria-label="Sensor status distribution">
          <header className="admin-chart-panel-header">
            <div>
              <h3>Sensor Status Distribution</h3>
              <p>Device health and open alerts</p>
            </div>
          </header>
          <div className="admin-status-chart-body">
            <AdminDonutChart
              data={sensorStatusData}
              centerValue={sensorSignalTotal}
              centerLabel="Signals"
              chartLabel="Sensor and alert status distribution"
            />
            <AdminChartLegend data={sensorStatusData} />
          </div>
        </section>
      </div>

      <div className="tab-bar" style={{ marginBottom: 24 }}>
        <button
          className={`tab-button ${activeTab === "devices" ? "tab-button--active" : ""}`}
          onClick={() => setActiveTab("devices")}
        >
          <span>📡 Device Registry</span>
          <span className="tab-badge">{devices.length}</span>
        </button>
        <button
          className={`tab-button ${activeTab === "alerts" ? "tab-button--active" : ""}`}
          onClick={() => setActiveTab("alerts")}
        >
          <span>🔔 Active Alerts</span>
          <span className="tab-badge">{summary.activeAlerts}</span>
        </button>
      </div>

      {activeTab === "devices" && (
        <>
          {devices.length === 0 ? (
            <EmptyState
              title="No devices found"
              message="No sensor devices are currently available from the connected IoT registry."
            />
          ) : (
            <div className="data-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: "25%" }}>Device Name</th>
                    <th style={{ width: "20%" }}>Facility</th>
                    <th style={{ width: "15%" }}>Type</th>
                    <th style={{ width: "12%" }}>Status</th>
                    <th style={{ width: "18%" }}>Last Seen</th>
                    <th style={{ width: "10%" }}>Telemetry</th>
                  </tr>
                </thead>
                <tbody>
                  {devices.map((device) => (
                    <tr key={device.id}>
                      <td>
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: "0.9rem",
                            color: "var(--text-primary)",
                          }}
                        >
                          {device.name}
                        </div>
                        <div
                          style={{
                            fontSize: "0.75rem",
                            color: "var(--muted)",
                            marginTop: "2px",
                            fontFamily: "monospace",
                          }}
                        >
                          {device.deviceId}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                          {device.facilityName ?? device.facilityId}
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
                          {device.deviceType}
                        </div>
                      </td>
                      <td>
                        {device.isActive ? (
                          <span className="status-badge status-badge--success">
                            <span className="status-badge-dot"></span>
                            Active
                          </span>
                        ) : (
                          <span className="status-badge status-badge--muted">
                            <span className="status-badge-dot"></span>
                            Inactive
                          </span>
                        )}
                      </td>
                      <td style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                        {formatTime(device.lastSeenAt)}
                      </td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                            fontSize: "0.85rem",
                            color: "var(--success)",
                          }}
                        >
                          <span style={{ fontSize: "1.2rem" }}>📊</span>
                          <span style={{ fontWeight: 600 }}>—°C</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === "alerts" && (
        <>
          {alerts.length === 0 ? (
            <div
              style={{
                padding: "48px 24px",
                textAlign: "center",
                background: "var(--cream)",
                borderRadius: "16px",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ fontSize: "3rem", marginBottom: "16px" }}>✅</div>
              <h3
                style={{
                  margin: "0 0 8px",
                  fontSize: "1.25rem",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                }}
              >
                All systems operational
              </h3>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.95rem",
                  color: "var(--text-secondary)",
                }}
              >
                No cold-chain alerts are currently being reported by the monitoring service.
              </p>
            </div>
          ) : (
            <div style={{ display: "grid", gap: "16px" }}>
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="alert-card"
                  style={{
                    border: `2px solid ${
                      alert.severity === "CRITICAL"
                        ? "var(--danger)"
                        : alert.severity === "WARNING"
                          ? "var(--warning)"
                          : "var(--info)"
                    }`,
                    borderRadius: "16px",
                    padding: "20px",
                    background: "var(--surface)",
                    transition: "all 0.2s ease",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "16px",
                      flexWrap: "wrap",
                      marginBottom: "12px",
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <h4
                        style={{
                          margin: "0 0 8px",
                          fontSize: "1.05rem",
                          fontWeight: 600,
                          color: "var(--text-primary)",
                        }}
                      >
                        {alert.title}
                      </h4>
                      <div
                        style={{
                          fontSize: "0.85rem",
                          color: "var(--text-secondary)",
                          fontFamily: "monospace",
                        }}
                      >
                        {alert.deviceName ?? alert.deviceId}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
                      <span className={`status-badge ${getSeverityClass(alert.severity)}`}>
                        <span className="status-badge-dot"></span>
                        {alert.severity}
                      </span>
                      <span className={`status-badge ${getAlertStatusClass(alert.status)}`}>
                        {alert.status}
                      </span>
                    </div>
                  </div>

                  <p
                    style={{
                      margin: "0 0 12px",
                      fontSize: "0.95rem",
                      color: "var(--text-primary)",
                      lineHeight: "1.5",
                    }}
                  >
                    {alert.message}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      gap: "20px",
                      flexWrap: "wrap",
                      padding: "12px 16px",
                      background: "var(--cream)",
                      borderRadius: "10px",
                      fontSize: "0.85rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <div>
                      <span style={{ color: "var(--muted)" }}>Triggered:</span>{" "}
                      <strong style={{ color: "var(--text-primary)" }}>
                        {formatTime(alert.createdAt)}
                      </strong>
                    </div>
                    {alert.thresholdValue && (
                      <div>
                        <span style={{ color: "var(--muted)" }}>Threshold:</span>{" "}
                        <strong style={{ color: "var(--text-primary)" }}>
                          {alert.thresholdValue}
                        </strong>
                      </div>
                    )}
                    {alert.triggeredValue && (
                      <div>
                        <span style={{ color: "var(--muted)" }}>Current:</span>{" "}
                        <strong
                          style={{
                            color:
                              alert.severity === "CRITICAL" ? "var(--danger)" : "var(--warning)",
                          }}
                        >
                          {alert.triggeredValue}
                        </strong>
                      </div>
                    )}
                  </div>

                  {alert.status === "OPEN" && (
                    <button
                      className="secondary-button"
                      style={{ marginTop: "12px", width: "100%" }}
                      onClick={() => void acknowledgeAlert(alert.id)}
                      disabled={updatingAlertId === alert.id}
                    >
                      {updatingAlertId === alert.id ? "Acknowledging…" : "✓ Acknowledge Alert"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <section className="admin-chart-panel" style={{ marginTop: 32 }}>
        <header className="admin-chart-panel-header">
          <div>
            <h3>Sensor trends · last 24 hours</h3>
            <p>Historical readings reported by registered devices</p>
          </div>
        </header>
        {temperatureTrend.length === 0 && humidityTrend.length === 0 ? (
          <p className="page-subtitle">
            No temperature or humidity readings were reported in the last 24 hours.
          </p>
        ) : (
          <div className="admin-kpi-chart-layout">
            {temperatureTrend.length > 0 && (
              <section aria-label="Temperature history">
                <h4>Temperature (°C)</h4>
                <AdminAreaTrendChart
                  data={temperatureTrend}
                  chartLabel="Temperature readings over the last 24 hours"
                  valueFormatter={(value) => `${value} °C`}
                  color="#DC2626"
                  gradientId="iot-temperature-trend"
                />
              </section>
            )}
            {humidityTrend.length > 0 && (
              <section aria-label="Humidity history">
                <h4>Humidity (%)</h4>
                <AdminAreaTrendChart
                  data={humidityTrend}
                  chartLabel="Humidity readings over the last 24 hours"
                  valueFormatter={(value) => `${value}%`}
                  color="#2563EB"
                  gradientId="iot-humidity-trend"
                />
              </section>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
