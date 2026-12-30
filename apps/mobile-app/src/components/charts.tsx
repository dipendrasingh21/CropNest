import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";

const tooltipStyle = {
  borderRadius: 14,
  border: "1px solid rgb(var(--line))",
  background: "rgb(var(--surface))",
  color: "rgb(var(--ink))",
  fontSize: 12,
  fontWeight: 600,
  boxShadow: "0 12px 30px -18px rgb(0 0 0 / 0.4)",
};

interface SeriesPoint {
  month: string;
  value: number;
}

export function TrendArea({
  data,
  gradientId,
  formatter,
}: {
  data: SeriesPoint[];
  gradientId: string;
  formatter?: (value: number) => string;
}) {
  return (
    <div className="h-[132px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 6, right: 2, left: 2, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--brand))" stopOpacity={0.3} />
              <stop offset="100%" stopColor="rgb(var(--brand))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 10, fill: "rgb(var(--muted))" }}
            dy={6}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ stroke: "rgb(var(--line))" }}
            formatter={(value) => (formatter ? formatter(Number(value)) : String(value))}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="rgb(var(--brand))"
            strokeWidth={2.4}
            fill={`url(#${gradientId})`}
            activeDot={{ r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendBars({
  data,
  formatter,
}: {
  data: SeriesPoint[];
  formatter?: (value: number) => string;
}) {
  return (
    <div className="h-[132px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 2, left: 2, bottom: 0 }}>
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 10, fill: "rgb(var(--muted))" }}
            dy={6}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ fill: "rgb(var(--mint) / 0.6)" }}
            formatter={(value) => (formatter ? formatter(Number(value)) : String(value))}
          />
          <Bar dataKey="value" radius={[8, 8, 8, 8]} fill="rgb(var(--brand))" barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const donutFills = [
  "rgb(var(--brand))",
  "rgb(var(--info))",
  "rgb(var(--accent))",
  "rgb(var(--muted))",
];

export function GradeDonut({ data }: { data: Array<{ grade: string; value: number }> }) {
  return (
    <div className="h-[132px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="grade"
            innerRadius={38}
            outerRadius={58}
            paddingAngle={3}
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={entry.grade} fill={donutFills[index % donutFills.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}%`} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
