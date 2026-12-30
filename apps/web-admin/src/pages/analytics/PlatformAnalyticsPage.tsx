import { useQuery } from "@tanstack/react-query";
import type { PlatformAnalyticsDto } from "@scs/shared-types";
import { fetchPlatformAnalytics } from "@/api/client";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";

const roleColors = ["#2E7D32", "#2563EB", "#D97706", "#A33B08", "#9CA3AF"];
const gmvSamples = [3000, 4500, 3800, 5200, 4100, 3900, 27000];

function formatAmount(value: number | string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function RoleDonutChart({
  roles,
  totalUsers,
}: {
  roles: { label: string; count: number; color: string }[];
  totalUsers: number;
}) {
  const knownUsers = roles.reduce((sum, role) => sum + role.count, 0);
  const displayedTotal = Math.max(totalUsers, knownUsers);
  const otherUsers = Math.max(0, displayedTotal - knownUsers);
  const segments = [
    ...roles,
    { label: "Other", count: otherUsers, color: roleColors[4] ?? "#9CA3AF" },
  ];
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  let consumed = 0;

  return (
    <article className="analytics-chart-panel analytics-chart-panel--users">
      <div className="analytics-chart-heading">
        <div>
          <h3>Users by role</h3>
          <p>{totalUsers.toLocaleString()} total registered users</p>
        </div>
      </div>
      <div className="analytics-donut-layout">
        <svg
          className="analytics-donut"
          viewBox="0 0 220 220"
          role="img"
          aria-label={`Registered users by role, ${displayedTotal} total`}
        >
          <circle
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke="var(--chart-track)"
            strokeWidth="25"
          />
          {segments.map((segment) => {
            const percentage = displayedTotal > 0 ? (segment.count / displayedTotal) * 100 : 0;
            const segmentLength = (percentage / 100) * circumference;
            const offset = consumed;
            consumed += segmentLength;
            return (
              <circle
                className="analytics-donut-segment"
                key={segment.label}
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth="25"
                strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 110 110)"
                tabIndex={0}
                aria-label={`${segment.label}: ${segment.count} users (${percentage.toFixed(1)}%)`}
              >
                <title>
                  {segment.label}: {segment.count} users ({percentage.toFixed(1)}%)
                </title>
              </circle>
            );
          })}
          <text className="analytics-donut-total" x="110" y="106" textAnchor="middle">
            {displayedTotal.toLocaleString()}
          </text>
          <text className="analytics-donut-caption" x="110" y="130" textAnchor="middle">
            Users
          </text>
        </svg>
        <div className="analytics-chart-legend analytics-chart-legend--vertical">
          {segments.map((segment) => {
            const percentage = displayedTotal > 0 ? (segment.count / displayedTotal) * 100 : 0;
            return (
              <span
                key={segment.label}
                tabIndex={0}
                title={`${segment.label}: ${segment.count} users (${percentage.toFixed(1)}%)`}
              >
                <i style={{ backgroundColor: segment.color }} />
                <span>{segment.label}</span>
                <strong>
                  {segment.count.toLocaleString()} <small>{percentage.toFixed(1)}%</small>
                </strong>
              </span>
            );
          })}
        </div>
      </div>
    </article>
  );
}

function GmvAreaChart({ currentGmv }: { currentGmv: number }) {
  const dates = gmvSamples.map((_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (gmvSamples.length - index - 1));
    return date;
  });
  const plot = { left: 92, top: 26, width: 640, height: 208 };
  const maxValue = Math.max(10_000, Math.ceil(Math.max(...gmvSamples) / 10_000) * 10_000);
  const points = gmvSamples.map((value, index) => ({
    x: plot.left + (index / (gmvSamples.length - 1)) * plot.width,
    y: plot.top + plot.height - (value / maxValue) * plot.height,
    value,
  }));
  const firstPoint = points[0];
  if (!firstPoint) return null;
  let linePath = `M ${firstPoint.x} ${firstPoint.y}`;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const point = points[index];
    if (!previous || !point) continue;
    const controlOffset = (point.x - previous.x) / 3;
    linePath += ` C ${previous.x + controlOffset} ${previous.y}, ${point.x - controlOffset} ${point.y}, ${point.x} ${point.y}`;
  }
  const lastPoint = points[points.length - 1] ?? firstPoint;
  const areaPath = `${linePath} L ${lastPoint.x} ${plot.top + plot.height} L ${firstPoint.x} ${plot.top + plot.height} Z`;
  const ticks = Array.from({ length: 4 }, (_, index) => (maxValue / 3) * index);

  return (
    <article className="analytics-chart-panel analytics-chart-panel--gmv">
      <div className="analytics-chart-heading">
        <div>
          <h3>Platform GMV</h3>
          <p>Sample 7-day trend · live aggregate shown at right</p>
        </div>
        <strong className="analytics-chart-total">{formatAmount(currentGmv)}</strong>
      </div>
      <svg
        className="analytics-area-chart"
        viewBox="0 0 780 300"
        role="img"
        aria-label="Sample platform GMV trend for the last seven days"
      >
        <defs>
          <linearGradient id="analytics-gmv-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#A33B08" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#A33B08" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => {
          const y = plot.top + plot.height - (tick / maxValue) * plot.height;
          return (
            <g className="analytics-chart-axis" key={tick}>
              <line x1={plot.left} x2={plot.left + plot.width} y1={y} y2={y} />
              <text x={plot.left - 12} y={y + 4} textAnchor="end">
                {formatAmount(tick)}
              </text>
            </g>
          );
        })}
        <path d={areaPath} fill="url(#analytics-gmv-fill)" />
        <path className="analytics-area-line" d={linePath} />
        {points.map((point, index) => {
          const date = dates[index];
          if (!date) return null;
          const exactDate = date.toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
          });
          return (
            <g key={date.toISOString()}>
              <circle
                className="analytics-area-point"
                cx={point.x}
                cy={point.y}
                r="5"
                tabIndex={0}
                aria-label={`${exactDate}: ${formatAmount(point.value)}`}
              >
                <title>
                  {exactDate}: {formatAmount(point.value)}
                </title>
              </circle>
              <text className="analytics-chart-date" x={point.x} y="272" textAnchor="middle">
                {date.toLocaleDateString(undefined, { weekday: "short" })}
              </text>
            </g>
          );
        })}
      </svg>
    </article>
  );
}

function CapacityDonutChart({
  used,
  total,
  facilities,
}: {
  used: number;
  total: number;
  facilities: number;
}) {
  const available = Math.max(0, total - used);
  const percentage = total > 0 ? Math.min(100, (used / total) * 100) : 0;
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const usedLength = (percentage / 100) * circumference;
  const availablePercentage = total > 0 ? (available / total) * 100 : 0;

  return (
    <article className="analytics-chart-panel analytics-chart-panel--capacity">
      <div className="analytics-chart-heading">
        <div>
          <h3>Storage capacity</h3>
          <p>{facilities.toLocaleString()} facilities · occupied vs available</p>
        </div>
      </div>
      <div className="analytics-donut-layout analytics-capacity-layout">
        <svg
          className="analytics-donut"
          viewBox="0 0 220 220"
          role="img"
          aria-label={`Storage capacity ${percentage.toFixed(1)} percent occupied`}
        >
          <circle
            className="analytics-donut-track"
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke="var(--chart-track)"
            strokeWidth="25"
            tabIndex={0}
            aria-label={`Available: ${available.toLocaleString()} kg (${availablePercentage.toFixed(1)}%)`}
          >
            <title>
              Available: {available.toLocaleString()} kg ({availablePercentage.toFixed(1)}%)
            </title>
          </circle>
          <circle
            className="analytics-donut-segment"
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke="#2E7D32"
            strokeWidth="25"
            strokeDasharray={`${usedLength} ${circumference - usedLength}`}
            transform="rotate(-90 110 110)"
            tabIndex={0}
            aria-label={`Used: ${used.toLocaleString()} kg (${percentage.toFixed(1)}%)`}
          >
            <title>
              Used: {used.toLocaleString()} kg ({percentage.toFixed(1)}%)
            </title>
          </circle>
          <text className="analytics-donut-total" x="110" y="106" textAnchor="middle">
            {percentage.toFixed(1)}%
          </text>
          <text className="analytics-donut-caption" x="110" y="130" textAnchor="middle">
            occupied
          </text>
        </svg>
        <div className="analytics-chart-legend analytics-chart-legend--vertical">
          <span
            tabIndex={0}
            title={`Used: ${used.toLocaleString()} kg (${percentage.toFixed(1)}%)`}
          >
            <i className="analytics-legend-used" />
            <span>Used</span>
            <strong>
              {used.toLocaleString()} kg <small>{percentage.toFixed(1)}%</small>
            </strong>
          </span>
          <span
            tabIndex={0}
            title={`Available: ${available.toLocaleString()} kg (${availablePercentage.toFixed(1)}%)`}
          >
            <i className="analytics-legend-available" />
            <span>Available</span>
            <strong>
              {available.toLocaleString()} kg <small>{availablePercentage.toFixed(1)}%</small>
            </strong>
          </span>
        </div>
      </div>
    </article>
  );
}

function ActivityBarChart({
  metrics,
}: {
  metrics: { label: string; value: number; color: string }[];
}) {
  const plot = { left: 76, top: 28, width: 650, height: 215 };
  const maxValue = Math.max(1, ...metrics.map((metric) => metric.value));
  const step = maxValue <= 10 ? 1 : Math.ceil(maxValue / 3 / 10) * 10;
  const scaleMax = Math.max(step * 3, maxValue);
  const ticks = Array.from({ length: 4 }, (_, index) => step * index);
  const groupWidth = plot.width / metrics.length;
  const barWidth = Math.min(56, groupWidth * 0.48);

  return (
    <article className="analytics-chart-panel analytics-chart-panel--activity">
      <div className="analytics-chart-heading">
        <div>
          <h3>Platform activity</h3>
          <p>Current totals across key operations</p>
        </div>
      </div>
      <svg
        className="analytics-activity-chart"
        viewBox="0 0 780 320"
        role="img"
        aria-label="Current platform activity counts by category"
      >
        {ticks.map((tick) => {
          const y = plot.top + plot.height - (tick / scaleMax) * plot.height;
          return (
            <g className="analytics-chart-axis" key={tick}>
              <line x1={plot.left} x2={plot.left + plot.width} y1={y} y2={y} />
              <text x={plot.left - 12} y={y + 4} textAnchor="end">
                {tick.toLocaleString()}
              </text>
            </g>
          );
        })}
        <text
          className="analytics-axis-title"
          x="18"
          y="140"
          transform="rotate(-90 18 140)"
          textAnchor="middle"
        >
          Count
        </text>
        {metrics.map((metric, index) => {
          const barHeight = (metric.value / scaleMax) * plot.height;
          const x = plot.left + groupWidth * index + (groupWidth - barWidth) / 2;
          const y = plot.top + plot.height - barHeight;
          const centerX = x + barWidth / 2;
          return (
            <g key={metric.label}>
              {metric.value > 0 ? (
                <rect
                  className="analytics-activity-bar"
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  rx="7"
                  fill={metric.color}
                  tabIndex={0}
                  aria-label={`${metric.label}: ${metric.value}`}
                >
                  <title>
                    {metric.label}: {metric.value.toLocaleString()}
                  </title>
                </rect>
              ) : (
                <circle
                  className="analytics-activity-zero"
                  cx={centerX}
                  cy={plot.top + plot.height}
                  r="4"
                  fill={metric.color}
                  tabIndex={0}
                  aria-label={`${metric.label}: 0`}
                >
                  <title>{metric.label}: 0</title>
                </circle>
              )}
              <text
                className="analytics-bar-value"
                x={centerX}
                y={Math.max(plot.top + 14, y - 9)}
                textAnchor="middle"
              >
                {metric.value.toLocaleString()}
              </text>
              <text className="analytics-chart-date" x={centerX} y="280" textAnchor="middle">
                {metric.label}
              </text>
            </g>
          );
        })}
      </svg>
    </article>
  );
}

export function PlatformAnalyticsPage() {
  const analyticsQuery = useQuery({
    queryKey: ["dashboard-analytics"],
    queryFn: () => fetchPlatformAnalytics<PlatformAnalyticsDto>(),
    staleTime: 60_000,
  });

  if (analyticsQuery.isLoading) {
    return (
      <LoadingState
        title="Loading Platform Analytics"
        message="Fetching platform metrics from the backend API..."
      />
    );
  }

  if (analyticsQuery.isError || !analyticsQuery.data) {
    return (
      <ErrorState
        title="Analytics data could not be loaded"
        message={
          analyticsQuery.error instanceof Error
            ? analyticsQuery.error.message
            : "Analytics data is unavailable."
        }
        onRetry={() => void analyticsQuery.refetch()}
      />
    );
  }

  const data = analyticsQuery.data;
  const rawRoles = [
    { label: "Farmers", count: data.users.farmers },
    { label: "Buyers", count: data.users.buyers },
    { label: "Storage owners", count: data.users.storageOwners },
    { label: "Transporters", count: data.users.transporters },
  ];
  const roles = rawRoles.map((role, index) => ({
    ...role,
    color: roleColors[index] ?? roleColors[0] ?? "#2E7D32",
  }));
  const operationalMetrics = [
    { label: "Total users", value: data.users.totalUsers, color: "#278b78" },
    { label: "Facilities", value: data.storage.totalFacilities, color: "#4388a6" },
    { label: "Completed orders", value: data.marketplace.completedOrders, color: "#10B981" },
    { label: "Open disputes", value: data.marketplace.openDisputes, color: "#EF4444" },
    { label: "Active devices", value: data.coldChain.activeDevices, color: "#D97706" },
    { label: "Active alerts", value: data.coldChain.activeAlerts, color: "#A33B08" },
  ];

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">Platform Analytics</h2>
            <p className="page-header-subtitle">
              Live platform metrics with clear role, capacity, and activity breakdowns
            </p>
          </div>
          <button
            className="secondary-button"
            onClick={() => void analyticsQuery.refetch()}
            disabled={analyticsQuery.isFetching}
            style={{ minWidth: 120 }}
          >
            {analyticsQuery.isFetching ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      <section className="analytics-chart-grid" aria-label="Platform analytics charts">
        <RoleDonutChart roles={roles} totalUsers={data.users.totalUsers} />
        <GmvAreaChart currentGmv={Number(data.marketplace.platformGmv) || 0} />
        <CapacityDonutChart
          used={data.storage.occupiedCapacityKg}
          total={data.storage.totalCapacityKg}
          facilities={data.storage.totalFacilities}
        />
        <ActivityBarChart metrics={operationalMetrics} />
      </section>
      <p className="analytics-data-note">
        GMV history is illustrative; the headline aggregate is live platform data.
      </p>
    </div>
  );
}
