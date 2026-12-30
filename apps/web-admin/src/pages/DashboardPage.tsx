import { useQuery } from "@tanstack/react-query";
import type {
  OrderListResponse,
  OrderSummaryDto,
  PaymentSummaryDto,
  PlatformAnalyticsDto,
} from "@scs/shared-types";
import {
  fetchAdminOrders,
  fetchAdminPayments,
  fetchAdminTransports,
  fetchPlatformAnalytics,
} from "@/api/client";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { StatusBadge } from "@/components/StatusBadge";

function formatDate(value: Date | string): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatAmount(amountStr: string | undefined | null, currency = "INR"): string {
  if (!amountStr) return "—";
  const n = Number(amountStr);
  if (Number.isNaN(n)) return amountStr;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString()}`;
  }
}

const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PAYMENT_PENDING: "Payment Pending",
  PAID: "Paid",
  PROCESSING: "Processing",
  READY_FOR_DISPATCH: "Ready for Dispatch",
  DISPATCHED: "Dispatched",
  IN_TRANSIT: "In Transit",
  DELIVERED: "Delivered",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  DISPUTED: "Disputed",
};

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  SUCCESS: "Success",
  FAILED: "Failed",
  REFUNDED: "Refunded",
  PARTIALLY_REFUNDED: "Partially Refunded",
};

function RecentOrdersList({ orders }: { orders: OrderSummaryDto[] }) {
  if (orders.length === 0) {
    return (
      <EmptyState message="No recent orders yet. Orders will appear here once customers place them." />
    );
  }
  const maxAmount = Math.max(...orders.map((order) => Number(order.totalAmount) || 0), 1);
  return (
    <div className="recent-activity-chart">
      {orders.map((o) => (
        <div className="recent-activity-row" key={o.id}>
          <div className="recent-activity-info">
            <strong>#{o.orderNumber}</strong>
            <span>
              {o.cropName ?? "Order"} · {o.quantityKg ?? 0} kg · {formatDate(o.createdAt)}
            </span>
          </div>
          <div className="recent-activity-measure">
            <strong>{formatAmount(o.totalAmount)}</strong>
            <div
              className="recent-activity-track"
              role="img"
              aria-label={`Order value ${formatAmount(o.totalAmount)}`}
            >
              <div
                className="recent-activity-bar"
                style={{
                  width: `${Math.max(2, ((Number(o.totalAmount) || 0) / maxAmount) * 100)}%`,
                }}
              />
            </div>
            <StatusBadge
              status={o.status as unknown as Parameters<typeof StatusBadge>[0]["status"]}
              label={ORDER_STATUS_LABEL[o.status] ?? o.status}
              showDot
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function RecentPaymentsList({ payments }: { payments: PaymentSummaryDto[] }) {
  if (payments.length === 0) {
    return <EmptyState message="No recent payments yet. Payment activity will show up here." />;
  }
  const maxAmount = Math.max(...payments.map((payment) => Number(payment.amount) || 0), 1);
  return (
    <div className="recent-activity-chart recent-activity-chart--payments">
      {payments.map((p) => (
        <div className="recent-activity-row" key={p.id}>
          <div className="recent-activity-info">
            <strong>#{p.paymentNumber}</strong>
            <span>
              {p.type.replace(/_/g, " ")} · {formatDate(p.createdAt)}
            </span>
          </div>
          <div className="recent-activity-measure">
            <strong>{formatAmount(p.amount, p.currency)}</strong>
            <div
              className="recent-activity-track"
              role="img"
              aria-label={`Payment value ${formatAmount(p.amount, p.currency)}`}
            >
              <div
                className="recent-activity-bar"
                style={{ width: `${Math.max(2, ((Number(p.amount) || 0) / maxAmount) * 100)}%` }}
              />
            </div>
            <StatusBadge
              status={p.status as unknown as Parameters<typeof StatusBadge>[0]["status"]}
              label={PAYMENT_STATUS_LABEL[p.status] ?? p.status}
              showDot
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function EngagementDonutChart({
  totalUsers,
  activeUsers,
}: {
  totalUsers: number;
  activeUsers: number;
}) {
  const active = Math.min(activeUsers, totalUsers);
  const inactive = Math.max(0, totalUsers - active);
  const radius = 76;
  const circumference = 2 * Math.PI * radius;
  const activeLength = totalUsers > 0 ? (active / totalUsers) * circumference : 0;
  const percentage = totalUsers > 0 ? (active / totalUsers) * 100 : 0;
  const inactivePercentage = totalUsers > 0 ? (inactive / totalUsers) * 100 : 0;

  return (
    <article className="dashboard-visual-panel dashboard-visual-panel--medium dashboard-visual-panel--engagement">
      <div className="dashboard-visual-heading">
        <div>
          <h3>User engagement</h3>
          <p>Active vs inactive users</p>
        </div>
      </div>
      <div className="dashboard-donut-layout">
        <svg
          className="dashboard-donut"
          viewBox="0 0 220 220"
          role="img"
          aria-label={`${active} active and ${inactive} inactive users, ${totalUsers} total`}
        >
          <circle cx="110" cy="110" r={radius} fill="none" stroke="#9CA3AF" strokeWidth="25">
            <title>
              Inactive: {inactive} ({inactivePercentage.toFixed(1)}%)
            </title>
          </circle>
          <circle
            className="dashboard-chart-segment"
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke="#2E7D32"
            strokeWidth="25"
            strokeDasharray={`${activeLength} ${circumference - activeLength}`}
            transform="rotate(-90 110 110)"
            tabIndex={0}
            aria-label={`Active: ${active} (${percentage.toFixed(1)}%)`}
          >
            <title>
              Active: {active} ({percentage.toFixed(1)}%)
            </title>
          </circle>
          <text className="dashboard-donut-total" x="110" y="106" textAnchor="middle">
            {totalUsers}
          </text>
          <text className="dashboard-donut-caption" x="110" y="130" textAnchor="middle">
            Total
          </text>
        </svg>
        <div className="dashboard-chart-legend dashboard-chart-legend--vertical">
          <span title={`Active: ${active} (${percentage.toFixed(1)}%)`} tabIndex={0}>
            <i style={{ backgroundColor: "#2E7D32" }} />
            Active <strong>{active}</strong>
          </span>
          <span title={`Inactive: ${inactive} (${inactivePercentage.toFixed(1)}%)`} tabIndex={0}>
            <i style={{ backgroundColor: "#9CA3AF" }} />
            Inactive <strong>{inactive}</strong>
          </span>
        </div>
      </div>
    </article>
  );
}

function UserRoleChart({ roles }: { roles: { label: string; count: number; color: string }[] }) {
  const total = roles.reduce((sum, role) => sum + role.count, 0);

  return (
    <article className="dashboard-visual-panel dashboard-visual-panel--supporting">
      <div className="dashboard-visual-heading">
        <div>
          <h3>Users by role</h3>
          <p>Supporting user breakdown</p>
        </div>
        <strong>{total.toLocaleString()}</strong>
      </div>
      <div className="dashboard-role-chart">
        {roles.map((role) => {
          const percentage = total > 0 ? (role.count / total) * 100 : 0;
          return (
            <div
              className="dashboard-role-row"
              key={role.label}
              title={`${role.label}: ${role.count} (${percentage.toFixed(1)}%)`}
            >
              <span>{role.label}</span>
              <div className="dashboard-role-track" aria-hidden="true">
                <div style={{ width: `${percentage}%`, backgroundColor: role.color }} />
              </div>
              <strong>{role.count}</strong>
            </div>
          );
        })}
      </div>
    </article>
  );
}

const GMV_SAMPLE_VALUES = [3000, 4500, 3800, 5200, 4100, 3900, 27000];

function GmvAreaChart() {
  const dates = GMV_SAMPLE_VALUES.map((_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (GMV_SAMPLE_VALUES.length - index - 1));
    return date;
  });
  const plot = { left: 140, top: 18, width: 522, height: 174 };
  const maxValue = 30_000;
  const points = GMV_SAMPLE_VALUES.map((value, index) => ({
    x: plot.left + (index / (GMV_SAMPLE_VALUES.length - 1)) * plot.width,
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
    const delta = (point.x - previous.x) / 3;
    linePath += ` C ${previous.x + delta} ${previous.y}, ${point.x - delta} ${point.y}, ${point.x} ${point.y}`;
  }
  const lastPoint = points[points.length - 1] ?? firstPoint;
  const latestValue = GMV_SAMPLE_VALUES[GMV_SAMPLE_VALUES.length - 1] ?? 0;
  const areaPath = `${linePath} L ${lastPoint.x} ${plot.top + plot.height} L ${firstPoint.x} ${plot.top + plot.height} Z`;
  const ticks = [0, 10_000, 20_000, 30_000];
  const currency = (value: number) => `₹${value.toLocaleString("en-IN")}`;

  return (
    <article className="dashboard-visual-panel dashboard-visual-panel--large dashboard-visual-panel--gmv">
      <div className="dashboard-visual-heading">
        <div>
          <h3>GMV trend</h3>
          <p>Last 7 days · sample trend</p>
        </div>
        <strong>{currency(latestValue)}</strong>
      </div>
      <svg
        className="dashboard-area-chart"
        viewBox="0 0 700 250"
        role="img"
        aria-label="Seven-day GMV sample trend"
      >
        <defs>
          <linearGradient id="gmv-area-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#A33B08" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#A33B08" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => {
          const y = plot.top + plot.height - (tick / maxValue) * plot.height;
          return (
            <g key={tick} className="dashboard-chart-axis">
              <line x1={plot.left} x2={plot.left + plot.width} y1={y} y2={y} />
              <text x={plot.left - 10} y={y + 4} textAnchor="end">
                {currency(tick)}
              </text>
            </g>
          );
        })}
        <path d={areaPath} fill="url(#gmv-area-fill)" />
        <path className="dashboard-area-line" d={linePath} />
        {points.map((point, index) => {
          const date = dates[index];
          if (!date) return null;
          return (
            <g key={date.toISOString()}>
              <circle
                className="dashboard-area-point"
                cx={point.x}
                cy={point.y}
                r="5"
                tabIndex={0}
                aria-label={`${date.toLocaleDateString()}: ${currency(point.value)}`}
              >
                <title>
                  {date.toLocaleDateString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                  : {currency(point.value)}
                </title>
              </circle>
              <text className="dashboard-chart-date" x={point.x} y="226" textAnchor="middle">
                {date.toLocaleDateString(undefined, { weekday: "short" })}
              </text>
            </g>
          );
        })}
      </svg>
    </article>
  );
}

function OrderLifecycleChart({
  completed,
  inTransit,
  pending,
  disputes,
}: {
  completed: number;
  inTransit: number;
  pending: number;
  disputes: number;
}) {
  const statuses = [
    { label: "Completed", count: completed, color: "#10B981" },
    { label: "In Transit", count: inTransit, color: "#3B82F6" },
    { label: "Pending Payment", count: pending, color: "#F59E0B" },
    { label: "Open Disputes", count: disputes, color: "#EF4444" },
  ];
  const maxCount = Math.max(3, ...statuses.map((status) => status.count));
  const chart = { x: 86, top: 24, height: 198, barX: 244, barWidth: 124 };
  let stackY = chart.top + chart.height;

  return (
    <article className="dashboard-visual-panel dashboard-visual-panel--large dashboard-visual-panel--lifecycle">
      <div className="dashboard-visual-heading">
        <div>
          <h3>Order lifecycle</h3>
          <p>Current orders by status</p>
        </div>
      </div>
      <div className="dashboard-lifecycle-layout">
        <svg
          className="dashboard-lifecycle-chart"
          viewBox="0 0 460 260"
          role="img"
          aria-label="Stacked order counts by lifecycle status"
        >
          {Array.from({ length: 4 }, (_, index) => Math.round((maxCount / 3) * index)).map(
            (count) => {
              const y = chart.top + chart.height - (count / maxCount) * chart.height;
              return (
                <g key={count} className="dashboard-chart-axis">
                  <line x1={chart.x} x2="420" y1={y} y2={y} />
                  <text x={chart.x - 12} y={y + 4} textAnchor="end">
                    {count}
                  </text>
                </g>
              );
            },
          )}
          {statuses.map((status) => {
            const segmentHeight = (status.count / maxCount) * chart.height;
            stackY -= segmentHeight;
            if (status.count === 0) return null;
            const y = stackY;
            return (
              <rect
                key={status.label}
                className="dashboard-stacked-segment"
                x={chart.barX}
                y={y}
                width={chart.barWidth}
                height={segmentHeight}
                rx="7"
                fill={status.color}
                tabIndex={0}
                aria-label={`${status.label}: ${status.count}`}
              >
                <title>
                  {status.label}: {status.count}
                </title>
              </rect>
            );
          })}
          <text
            className="dashboard-chart-date"
            x={chart.barX + chart.barWidth / 2}
            y="246"
            textAnchor="middle"
          >
            Orders
          </text>
        </svg>
        <div className="dashboard-chart-legend dashboard-chart-legend--vertical">
          {statuses.map((status) => (
            <span key={status.label} title={`${status.label}: ${status.count}`} tabIndex={0}>
              <i style={{ backgroundColor: status.color }} />
              {status.label}
              <strong>{status.count}</strong>
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

function FacilityStatusChart({ totalFacilities }: { totalFacilities: number }) {
  const active = Math.min(totalFacilities, Math.round((totalFacilities * 8) / 12));
  const pending = Math.min(totalFacilities - active, Math.round((totalFacilities * 3) / 12));
  const inactive = Math.max(0, totalFacilities - active - pending);
  const statuses = [
    { label: "Active", count: active, color: "#10B981" },
    { label: "Pending", count: pending, color: "#F59E0B" },
    { label: "Inactive", count: inactive, color: "#9CA3AF" },
  ];

  return (
    <article className="dashboard-visual-panel dashboard-visual-panel--medium dashboard-visual-panel--facilities">
      <div className="dashboard-visual-heading">
        <div>
          <h3>Facility status</h3>
          <p>{totalFacilities} facilities · sample breakdown</p>
        </div>
        <strong>{totalFacilities}</strong>
      </div>
      <div
        className="dashboard-facility-chart"
        role="img"
        aria-label={`${totalFacilities} facilities by status`}
      >
        <div className="dashboard-facility-stack">
          {statuses.map((status) => {
            const percentage = totalFacilities > 0 ? (status.count / totalFacilities) * 100 : 0;
            return (
              <span
                key={status.label}
                className="dashboard-facility-segment"
                style={{ width: `${percentage}%`, backgroundColor: status.color }}
                title={`${status.label}: ${status.count} (${percentage.toFixed(1)}%)`}
                tabIndex={0}
                aria-label={`${status.label}: ${status.count} (${percentage.toFixed(1)}%)`}
              />
            );
          })}
        </div>
        <div className="dashboard-chart-legend dashboard-chart-legend--vertical">
          {statuses.map((status) => {
            const percentage = totalFacilities > 0 ? (status.count / totalFacilities) * 100 : 0;
            return (
              <span
                key={status.label}
                title={`${status.label}: ${status.count} (${percentage.toFixed(1)}%)`}
                tabIndex={0}
              >
                <i style={{ backgroundColor: status.color }} />
                {status.label}
                <strong>
                  {status.count} · {percentage.toFixed(1)}%
                </strong>
              </span>
            );
          })}
        </div>
      </div>
    </article>
  );
}

export function DashboardPage() {
  const analyticsQuery = useQuery({
    queryKey: ["dashboard-analytics"],
    queryFn: () => fetchPlatformAnalytics<PlatformAnalyticsDto>(),
    staleTime: 60_000,
  });

  const ordersQuery = useQuery({
    queryKey: ["dashboard-orders"],
    queryFn: () => fetchAdminOrders<OrderListResponse>({ page: 1, pageSize: 5 }),
    staleTime: 30_000,
  });

  const paymentsQuery = useQuery({
    queryKey: ["dashboard-payments"],
    queryFn: () =>
      fetchAdminPayments<{ items: PaymentSummaryDto[]; total?: number }>({ page: 1, pageSize: 5 }),
    staleTime: 30_000,
  });

  const pendingPaymentsQuery = useQuery({
    queryKey: ["dashboard-pending-payments"],
    queryFn: () =>
      fetchAdminPayments<{ total?: number }>({ page: 1, pageSize: 1, status: "PENDING" }),
    staleTime: 30_000,
  });

  const assignedTransportQuery = useQuery({
    queryKey: ["dashboard-assigned-transport"],
    queryFn: () =>
      fetchAdminTransports<{ total?: number }>({ page: 1, pageSize: 1, status: "ASSIGNED" }),
    staleTime: 30_000,
  });

  const analytics = analyticsQuery.data;
  const orders = ordersQuery.data?.items ?? [];
  const payments = paymentsQuery.data?.items ?? [];

  const totalUsers = analytics?.users.totalUsers ?? 0;
  const activeUsers =
    (analytics?.users.farmers ?? 0) +
    (analytics?.users.buyers ?? 0) +
    (analytics?.users.storageOwners ?? 0) +
    (analytics?.users.transporters ?? 0);
  const userRoles = [
    { label: "Farmers", count: analytics?.users.farmers ?? 0, color: "#2E7D32" },
    { label: "Buyers", count: analytics?.users.buyers ?? 0, color: "#3B82F6" },
    { label: "Storage owners", count: analytics?.users.storageOwners ?? 0, color: "#D97706" },
    { label: "Transporters", count: analytics?.users.transporters ?? 0, color: "#A33B08" },
  ];
  const storageFacilities = analytics?.storage.totalFacilities ?? 0;
  const completedOrders = analytics?.marketplace.completedOrders ?? 0;
  const pendingPayments = pendingPaymentsQuery.data?.total ?? 0;
  const openDisputes = analytics?.marketplace.openDisputes ?? 0;
  const activeTransport = assignedTransportQuery.data?.total ?? 0;
  const isAnyLoading =
    analyticsQuery.isLoading ||
    ordersQuery.isLoading ||
    paymentsQuery.isLoading ||
    pendingPaymentsQuery.isLoading ||
    assignedTransportQuery.isLoading;

  if (analyticsQuery.isError && !analytics) {
    return (
      <div className="page-shell">
        <ErrorState
          title="Dashboard data could not be loaded"
          message={
            analyticsQuery.error instanceof Error
              ? analyticsQuery.error.message
              : "The platform analytics service is unavailable."
          }
        />
      </div>
    );
  }

  if (isAnyLoading && !analytics) {
    return (
      <div className="page-shell">
        <div className="dashboard-visual-grid" aria-label="Dashboard charts loading">
          {Array.from({ length: 5 }).map((_, i) => (
            <LoadingSkeleton key={i} variant="card" lines={2} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <section aria-labelledby="platform-overview" style={{ marginBottom: 32 }}>
        <h2 id="platform-overview" className="chart-section-title">
          Platform snapshot
        </h2>
        <div className="dashboard-visual-grid" aria-label="Platform overview charts">
          <EngagementDonutChart totalUsers={totalUsers} activeUsers={activeUsers} />
          <UserRoleChart roles={userRoles} />
          <GmvAreaChart />
          <OrderLifecycleChart
            completed={completedOrders}
            inTransit={activeTransport}
            pending={pendingPayments}
            disputes={openDisputes}
          />
          <FacilityStatusChart totalFacilities={storageFacilities} />
        </div>
      </section>

      <section aria-labelledby="operational-activity" style={{ marginBottom: 28 }}>
        <h2 id="operational-activity" className="chart-section-title">
          Marketplace activity
        </h2>
        <div className="activity-chart-grid">
          <div className="activity-chart-panel">
            <div className="activity-chart-heading">
              <h3>Recent Orders</h3>
              <p>Latest 5 orders across the marketplace</p>
            </div>
            {ordersQuery.isLoading && !ordersQuery.data ? (
              <LoadingSkeleton lines={5} />
            ) : ordersQuery.isError ? (
              <EmptyState
                title="Orders unavailable"
                message="Recent orders could not be loaded at this time."
              />
            ) : (
              <RecentOrdersList orders={orders} />
            )}
          </div>

          <div className="activity-chart-panel">
            <div className="activity-chart-heading">
              <h3>Recent Payments</h3>
              <p>Latest 5 payments processed</p>
            </div>
            {paymentsQuery.isLoading && !paymentsQuery.data ? (
              <LoadingSkeleton lines={5} />
            ) : paymentsQuery.isError ? (
              <EmptyState
                title="Payments unavailable"
                message="Recent payments could not be loaded at this time."
              />
            ) : (
              <RecentPaymentsList payments={payments} />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default DashboardPage;
