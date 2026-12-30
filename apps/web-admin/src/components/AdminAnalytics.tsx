import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";

export interface ChartSlice {
  name: string;
  value: number;
  color: string;
}

export interface TrendPoint {
  date: string;
  value: number;
}

export function AdminMetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
}) {
  return (
    <article className="admin-metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </article>
  );
}

export function AdminDonutChart({
  data,
  centerValue,
  centerLabel,
  valueFormatter,
  chartLabel,
  className = "",
}: {
  data: ChartSlice[];
  centerValue?: string | number;
  centerLabel?: string;
  valueFormatter?: (value: number) => string;
  chartLabel: string;
  className?: string;
}) {
  return (
    <div className={`admin-donut-chart ${className}`.trim()} role="img" aria-label={chartLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="60%"
            outerRadius="82%"
            paddingAngle={2}
            cornerRadius={5}
            stroke="var(--panel)"
            strokeWidth={2}
            isAnimationActive
            animationDuration={550}
          >
            {data.map((slice) => (
              <Cell key={slice.name} fill={slice.color} />
            ))}
          </Pie>
          <Tooltip
            content={(props) => (
              <AdminChartTooltip
                {...props}
                valueFormatter={valueFormatter}
                total={data.reduce((sum, slice) => sum + slice.value, 0)}
              />
            )}
            isAnimationActive={false}
          />
          {centerValue !== undefined && (
            <text
              x="50%"
              y="48%"
              className="admin-donut-center-value"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {centerValue}
            </text>
          )}
          {centerLabel && (
            <text
              x="50%"
              y="59%"
              className="admin-donut-center-label"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {centerLabel}
            </text>
          )}
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

function AdminChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
  total,
}: TooltipContentProps & {
  valueFormatter?: (value: number) => string;
  total?: number;
}) {
  const entry = payload?.[0];
  if (!active || !entry) return null;

  const value = Number(entry.value ?? 0);
  const heading = String(entry.name ?? label ?? "");
  const formattedValue = valueFormatter ? valueFormatter(value) : value.toLocaleString();
  const percent = typeof total === "number" && total > 0 ? (value / total) * 100 : undefined;

  return (
    <div className="admin-chart-tooltip">
      {heading && <strong>{heading}</strong>}
      <span>
        {formattedValue}
        {percent === undefined ? "" : ` · ${percent.toFixed(1)}%`}
      </span>
    </div>
  );
}

export function AdminChartLegend({ data }: { data: ChartSlice[] }) {
  const total = data.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <ul className="admin-chart-legend">
      {data.map((slice) => {
        const percent = total > 0 ? (slice.value / total) * 100 : 0;
        return (
          <li
            key={slice.name}
            title={`${slice.name}: ${slice.value.toLocaleString()} (${percent.toFixed(1)}%)`}
          >
            <i style={{ backgroundColor: slice.color }} aria-hidden="true" />
            <span>{slice.name}</span>
            <strong>{slice.value.toLocaleString()}</strong>
          </li>
        );
      })}
    </ul>
  );
}

export function AdminAreaTrendChart({
  data,
  valueFormatter,
  color = "#2E7D32",
  gradientId = "admin-trend-fill",
  chartLabel,
}: {
  data: TrendPoint[];
  valueFormatter?: (value: number) => string;
  color?: string;
  gradientId?: string;
  chartLabel: string;
}) {
  const formatter = valueFormatter ?? ((value: number) => value.toLocaleString());

  return (
    <div className="admin-area-chart" role="img" aria-label={chartLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 14, right: 12, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.28} />
              <stop offset="100%" stopColor={color} stopOpacity={0.015} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} />
          <XAxis
            dataKey="date"
            axisLine={{ stroke: "var(--chart-grid)" }}
            tickLine={false}
            tick={{ fill: "var(--chart-label)", fontSize: 11 }}
            minTickGap={18}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--chart-label)", fontSize: 11 }}
            tickFormatter={(value: number) => formatter(value)}
            width={72}
          />
          <Tooltip
            content={(props) => <AdminChartTooltip {...props} valueFormatter={valueFormatter} />}
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="value"
            name="Price"
            stroke={color}
            strokeWidth={2.5}
            fill={`url(#${gradientId})`}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--panel)" }}
            isAnimationActive
            animationDuration={650}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
