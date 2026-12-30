"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export const CHART = {
  brand: "var(--chart-1)",
  dark: "var(--chart-2)",
  soft: "var(--chart-3)",
  amber: "var(--chart-4)",
  blue: "var(--chart-5)",
  grid: "var(--grid)",
  track: "var(--track)",
};

type TooltipRow = {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
};

type TooltipDelta = { value: number; previousLabel: string } | null;

type TipProps = {
  active?: boolean;
  label?: string | number;
  payload?: TooltipRow[];
  formatter?: (value: number, key?: string) => string;
  labelSuffix?: string;
  deltas?: Record<string, TooltipDelta>;
  deltaFormatter?: (value: number) => string;
};

function TooltipCard({
  active,
  label,
  payload,
  formatter,
  labelSuffix,
  deltas,
  deltaFormatter,
}: TipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="min-w-[164px] rounded-lg border border-border bg-card px-3 py-2 shadow-pop">
      <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
        {label}
        {labelSuffix ? ` ${labelSuffix}` : ""}
      </p>
      <div className="space-y-1.5">
        {payload.map((row, idx) => {
          const key = String(row.dataKey ?? row.name ?? idx);
          const delta = deltas?.[key];
          const formatted = formatter
            ? formatter(
                Number(row.value),
                row.dataKey === undefined ? undefined : String(row.dataKey),
              )
            : Number(row.value).toLocaleString("en-IN");
          return (
            <div key={key}>
              <div className="flex items-center gap-2 text-xs">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: row.color ?? CHART.brand }}
                />
                <span className="text-muted-foreground">{row.name}</span>
                <span className="num ml-auto pl-4 font-semibold text-foreground">{formatted}</span>
              </div>
              {delta ? (
                <p
                  className={cn(
                    "num mt-0.5 pl-4 text-[11px] font-medium",
                    delta.value >= 0 ? "text-brand-ink" : "text-danger-ink",
                  )}
                >
                  {delta.value >= 0 ? "+" : "−"}
                  {deltaFormatter
                    ? deltaFormatter(Math.abs(delta.value))
                    : Math.abs(delta.value).toLocaleString("en-IN")}{" "}
                  vs {delta.previousLabel}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Vertical crosshair cursor (Area + Bar charts)                       */
/* ------------------------------------------------------------------ */

type CursorGeometry = {
  points?: Array<{ x?: number; y?: number }>;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
};

function ChartCrosshair(props: CursorGeometry) {
  const first = props.points?.[0];
  const second = props.points?.[1];
  let crossX: number | undefined;
  let top: number | undefined;
  let bottom: number | undefined;

  if (
    first &&
    second &&
    typeof first.x === "number" &&
    typeof first.y === "number" &&
    typeof second.y === "number"
  ) {
    crossX = first.x;
    top = Math.min(first.y, second.y);
    bottom = Math.max(first.y, second.y);
  } else if (
    typeof props.x === "number" &&
    typeof props.y === "number" &&
    typeof props.width === "number" &&
    typeof props.height === "number"
  ) {
    // Bar charts hand the cursor a rectangle spanning the full plot band.
    crossX = props.x + props.width / 2;
    top = props.y;
    bottom = props.y + props.height;
  }

  if (crossX === undefined || top === undefined || bottom === undefined) return null;

  return (
    <g pointerEvents="none">
      <line
        x1={crossX}
        x2={crossX}
        y1={top}
        y2={bottom}
        stroke="var(--brand)"
        strokeWidth={1}
        strokeDasharray="3 4"
        strokeOpacity={0.8}
      />
      <circle cx={crossX} cy={top} r={2.5} fill="var(--brand)" />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Area trend                                                          */
/* ------------------------------------------------------------------ */

export function AreaTrend({
  data,
  series,
  height = 280,
  formatter,
  yFormatter,
  deltaFormatter,
  className,
  tooltipLabelSuffix,
  xKey = "label",
}: {
  data: Array<Record<string, string | number>>;
  series: { key: string; label: string; color: string }[];
  height?: number;
  formatter?: (value: number, key?: string) => string;
  yFormatter?: (value: number) => string;
  deltaFormatter?: (value: number) => string;
  className?: string;
  tooltipLabelSuffix?: string;
  xKey?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <div className={cn("w-full", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`area-${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.22} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 6" vertical={false} stroke={CHART.grid} />
          <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickMargin={10} minTickGap={12} />
          <YAxis tickLine={false} axisLine={false} width={52} tickFormatter={yFormatter} />
          <Tooltip
            cursor={<ChartCrosshair />}
            content={(props) => {
              const rawIndex = props.activeIndex;
              const index = typeof rawIndex === "number" ? rawIndex : Number(rawIndex);
              const valid = Number.isInteger(index) && index >= 0 && index < data.length;
              const previous = valid && index > 0 ? data[index - 1] : undefined;
              const deltas: Record<string, TooltipDelta> = {};
              if (valid && previous) {
                for (const s of series) {
                  const current = Number(data[index][s.key]);
                  const before = Number(previous[s.key]);
                  if (Number.isFinite(current) && Number.isFinite(before)) {
                    deltas[s.key] = {
                      value: current - before,
                      previousLabel: String(previous[xKey]),
                    };
                  }
                }
              }
              return (
                <TooltipCard
                  active={props.active}
                  label={props.label as string | number | undefined}
                  payload={props.payload as unknown as TooltipRow[] | undefined}
                  formatter={(value, key) =>
                    formatter ? formatter(value, key) : Number(value).toLocaleString("en-IN")
                  }
                  labelSuffix={tooltipLabelSuffix}
                  deltas={deltas}
                  deltaFormatter={deltaFormatter ?? formatter}
                />
              );
            }}
          />
          {series.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2.2}
              fill={`url(#area-${uid}-${s.key})`}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Revenue bars (striped + highlighted capsule)                        */
/* ------------------------------------------------------------------ */

type BarDatum = { label: string; value: number };

type LabelProps = {
  x?: string | number;
  y?: string | number;
  width?: string | number;
  height?: string | number;
  value?: string | number;
  index?: number;
};

function ActiveValueLabel({
  x,
  y,
  width,
  value,
  index,
  activeIndex,
}: LabelProps & { activeIndex: number }) {
  if (index !== activeIndex) return null;
  const cx = Number(x) + Number(width) / 2;
  const top = Number(y);
  const text = typeof value === "string" ? value : String(value ?? "");
  const boxWidth = Math.max(64, text.length * 7 + 18);
  return (
    <g>
      <rect
        x={cx - boxWidth / 2}
        y={top - 36}
        width={boxWidth}
        height={24}
        rx={12}
        fill="var(--primary)"
      />
      <path
        d={`M ${cx - 5} ${top - 13} L ${cx} ${top - 7} L ${cx + 5} ${top - 13} Z`}
        fill="var(--primary)"
      />
      <text
        x={cx}
        y={top - 20}
        textAnchor="middle"
        fill="var(--primary-foreground)"
        fontSize={11}
        fontWeight={600}
      >
        {text}
      </text>
    </g>
  );
}

export function RevenueBars({
  data,
  height = 280,
  valueFormatter,
  yFormatter,
  highlightIndex,
  className,
}: {
  data: BarDatum[];
  height?: number;
  valueFormatter?: (value: number) => string;
  yFormatter?: (value: number) => string;
  highlightIndex?: number;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const maxIndex = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);
  const activeIndex = highlightIndex ?? maxIndex;
  return (
    <div className={cn("w-full", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 48, right: 34, left: -8, bottom: 0 }}
          barCategoryGap="28%"
        >
          <defs>
            <pattern
              id={`stripe-${uid}`}
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="7" height="7" fill="var(--brand-tint)" />
              <rect width="3" height="7" fill="var(--brand-soft)" />
            </pattern>
          </defs>
          <CartesianGrid strokeDasharray="3 6" vertical={false} stroke={CHART.grid} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={10} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={52}
            tickFormatter={yFormatter}
            domain={[0, "dataMax"]}
            tickCount={5}
          />
          <Tooltip
            cursor={<ChartCrosshair />}
            content={(props) => {
              const rawIndex = props.activeIndex;
              const index = typeof rawIndex === "number" ? rawIndex : Number(rawIndex);
              const valid = Number.isInteger(index) && index >= 0 && index < data.length;
              const previous = valid && index > 0 ? data[index - 1] : undefined;
              const deltas: Record<string, TooltipDelta> = {};
              if (valid && previous) {
                deltas.value = {
                  value: data[index].value - previous.value,
                  previousLabel: previous.label,
                };
              }
              return (
                <TooltipCard
                  active={props.active}
                  label={
                    ((props.payload?.[0]?.payload as BarDatum | undefined)?.label ??
                      props.label ??
                      "") as string | number
                  }
                  payload={props.payload as unknown as TooltipRow[] | undefined}
                  formatter={(value) =>
                    valueFormatter ? valueFormatter(value) : Number(value).toLocaleString("en-IN")
                  }
                  deltas={deltas}
                  deltaFormatter={valueFormatter}
                />
              );
            }}
          />
          <Bar
            dataKey="value"
            name="Revenue"
            radius={[12, 12, 12, 12]}
            maxBarSize={24}
            isAnimationActive={false}
          >
            {data.map((row, i) => (
              <Cell
                key={row.label}
                fill={i === activeIndex ? CHART.brand : `url(#stripe-${uid})`}
              />
            ))}
            <LabelList
              dataKey="value"
              content={(props) => {
                const raw = props.value;
                const label = valueFormatter
                  ? valueFormatter(Number(raw ?? 0))
                  : raw == null
                    ? ""
                    : String(raw);
                return (
                  <ActiveValueLabel
                    {...(props as unknown as LabelProps)}
                    activeIndex={activeIndex}
                    value={label}
                  />
                );
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Donut                                                               */
/* ------------------------------------------------------------------ */

export function DonutChart({
  data,
  height = 180,
  centerValue,
  centerLabel,
  thickness = 16,
  showLegend = false,
  valueFormatter,
}: {
  data: { name: string; value: number; color: string }[];
  height?: number;
  centerValue?: string;
  centerLabel?: string;
  thickness?: number;
  showLegend?: boolean;
  valueFormatter?: (value: number) => string;
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <div>
      <div className="relative mx-auto w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="68%"
              outerRadius="92%"
              paddingAngle={2.5}
              cornerRadius={6}
              stroke="none"
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              content={(props) => (
                <TooltipCard
                  active={props.active}
                  label={props.label}
                  payload={props.payload as unknown as TooltipRow[]}
                  formatter={(value) =>
                    valueFormatter ? valueFormatter(value) : Number(value).toLocaleString("en-IN")
                  }
                />
              )}
            />
          </PieChart>
        </ResponsiveContainer>
        {centerValue ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="num text-2xl leading-none font-semibold tracking-[-0.03em] text-foreground">
              {centerValue}
            </span>
            {centerLabel ? (
              <span className="mt-1 text-[11px] text-muted-foreground">{centerLabel}</span>
            ) : null}
          </div>
        ) : null}
      </div>
      {showLegend ? (
        <ul className="mt-4 space-y-2.5">
          {data.map((d) => (
            <li key={d.name} className="flex items-center gap-2.5 text-[13px]">
              <span
                className="size-2 rounded-full"
                style={{ background: d.color }}
                aria-hidden="true"
              />
              <span className="text-foreground">{d.name}</span>
              <span className="num ml-auto font-medium text-foreground">
                {valueFormatter ? valueFormatter(d.value) : d.value.toLocaleString("en-IN")}
              </span>
              <span className="num w-10 text-right text-muted-foreground">
                {total ? Math.round((d.value / total) * 100) : 0}%
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Radial gauge (semi-circular)                                        */
/* ------------------------------------------------------------------ */

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polar(cx, cy, r, endAngle);
  const end = polar(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export function GaugeRing({
  value,
  label,
  sublabel,
  className,
  animated = true,
}: {
  value: number;
  label?: string;
  sublabel?: string;
  className?: string;
  animated?: boolean;
}) {
  const target = Math.max(0, Math.min(100, value));
  const [shown, setShown] = useState(animated ? 0 : target);

  useEffect(() => {
    if (!animated || prefersReducedMotion()) {
      setShown(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 900;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setShown(target * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animated, target]);

  const clamped = Math.max(0, Math.min(100, shown));
  const START = -120;
  const END = 120;
  const angle = START + ((END - START) * clamped) / 100;
  return (
    <div className={cn("flex flex-col items-center", className)}>
      <svg
        viewBox="0 0 220 140"
        className="w-full max-w-[240px]"
        role="img"
        aria-label={`${label ?? "Utilisation"}: ${target.toFixed(1)}%`}
      >
        <path
          d={arcPath(110, 110, 82, START, END)}
          fill="none"
          stroke={CHART.track}
          strokeWidth={16}
          strokeLinecap="round"
        />
        <path
          d={arcPath(110, 110, 82, START, angle)}
          fill="none"
          stroke={CHART.brand}
          strokeWidth={16}
          strokeLinecap="round"
        />
        <circle
          cx={polar(110, 110, 82, START).x}
          cy={polar(110, 110, 82, START).y}
          r={5}
          fill="var(--card)"
          stroke="var(--border)"
          strokeWidth={2}
        />
        <text
          x={110}
          y={102}
          textAnchor="middle"
          fontSize={28}
          fontWeight={650}
          fill="var(--foreground)"
          letterSpacing="-1"
        >
          {clamped.toFixed(1)}%
        </text>
        {sublabel ? (
          <text x={110} y={122} textAnchor="middle" fontSize={11} fill="var(--muted-foreground)">
            {sublabel}
          </text>
        ) : null}
      </svg>
      {label ? <p className="mt-1 text-[13px] font-medium text-foreground">{label}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Capacity meter (animates width on mount)                            */
/* ------------------------------------------------------------------ */

export function CapacityBar({
  value,
  label,
  className,
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setWidth(clamped);
      return;
    }
    const frame = requestAnimationFrame(() => setWidth(clamped));
    return () => cancelAnimationFrame(frame);
  }, [clamped]);

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-secondary", className)}
    >
      <div className="capacity-fill h-full rounded-full bg-brand" style={{ width: `${width}%` }} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Spark bars (KPI cards)                                              */
/* ------------------------------------------------------------------ */

export function SparkBars({ values, className }: { values: number[]; className?: string }) {
  const [grown, setGrown] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setGrown(true);
      return;
    }
    const frame = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const max = Math.max(...values);
  return (
    <div className={cn("flex h-8 items-end gap-[3px]", className)} aria-hidden="true">
      {values.map((v, i) => (
        <span
          key={i}
          className={cn(
            "spark-bar w-[3px] rounded-full",
            i === values.length - 1 ? "bg-brand" : "bg-brand-soft",
          )}
          style={
            {
              "--spark-h": grown ? `${Math.max(18, (v / max) * 100)}%` : "14%",
              "--bar-index": i,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Horizontal comparison bars                                          */
/* ------------------------------------------------------------------ */

export function ComparisonBars({
  rows,
  formatter,
  className,
}: {
  rows: { label: string; value: number; secondary?: number; hint?: string }[];
  formatter?: (value: number) => string;
  className?: string;
}) {
  const max = Math.max(...rows.map((r) => r.value + (r.secondary ?? 0)), 1);
  return (
    <ul className={cn("space-y-3.5", className)}>
      {rows.map((r) => (
        <li key={r.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="font-medium text-foreground">{r.label}</span>
            <span className="num text-muted-foreground">
              <span className="font-semibold text-foreground">
                {formatter ? formatter(r.value) : r.value.toLocaleString("en-IN")}
              </span>
              {r.hint ? ` · ${r.hint}` : ""}
            </span>
          </div>
          <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full">
            <span
              className="rounded-full bg-brand transition-all duration-500"
              style={{ width: `${(r.value / max) * 100}%` }}
            />
            {r.secondary ? (
              <span
                className="rounded-full bg-brand-soft transition-all duration-500"
                style={{ width: `${(r.secondary / max) * 100}%` }}
              />
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
