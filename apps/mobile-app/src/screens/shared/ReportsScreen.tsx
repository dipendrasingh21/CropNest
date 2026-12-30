import { BarChart3, CalendarRange, FileDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { GradeDonut, TrendArea, TrendBars } from "../../components/charts";
import { Button, Card, EmptyState, StatTile, TextInput } from "../../components/ui";
import {
  buyerSpendTrend,
  cropPerformance,
  fpoAggregationTrend,
  gradeDistribution,
  transporterEarnings,
} from "../../data/mock";
import { downloadCsv } from "../../lib/csv";
import { compactINR, formatINR } from "../../lib/format";
import { DataTable, type DataColumn } from "./DataTable";
import { Page } from "./Page";
import { PageSkeleton } from "./Skeletons";

export type ReportVariant = "buyer" | "storage" | "fpo" | "transporter";

interface ReportRow {
  date: string;
  month: string;
  value: number;
  secondary: number;
  changePct: number;
}

interface ReportConfig {
  title: string;
  subtitle: string;
  valueLabel: string;
  secondaryLabel: string;
  values: number[];
  secondary: number[];
  donut: Array<{ grade: string; value: number }>;
  donutTitle: string;
  breakdown: Array<{ name: string; value: number; meta: string }>;
  breakdownTitle: string;
  exportName: string;
}

const monthLabels = ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
const monthDates = [
  "2025-10-01",
  "2025-11-01",
  "2025-12-01",
  "2026-01-01",
  "2026-02-01",
  "2026-03-01",
];

function buildConfig(variant: ReportVariant): ReportConfig {
  if (variant === "buyer") {
    return {
      title: "Reports & Analytics",
      subtitle: "Procurement spend, volumes and grade mix across your purchases.",
      valueLabel: "Total spend",
      secondaryLabel: "Volume (qtl)",
      values: buyerSpendTrend.map((point) => point.value),
      secondary: [820, 960, 880, 1240, 1100, 940],
      donut: gradeDistribution,
      donutTitle: "Grade mix purchased",
      breakdown: cropPerformance.map((row) => ({
        name: row.crop,
        value: row.revenue,
        meta: `${row.soldQtl + row.listedQtl} qtl sourced`,
      })),
      breakdownTitle: "Spend by crop",
      exportName: "buyer-analytics",
    };
  }
  if (variant === "storage") {
    return {
      title: "Reports & Analytics",
      subtitle: "Storage revenue, occupancy and chamber utilization trends.",
      valueLabel: "Storage revenue",
      secondaryLabel: "Occupancy (%)",
      values: [82000, 96400, 91000, 118000, 110500, 129600],
      secondary: [64, 68, 66, 74, 71, 76],
      donut: [
        { grade: "Cold Hub", value: 48 },
        { grade: "Brahmand", value: 24 },
        { grade: "Agra Fresh", value: 18 },
        { grade: "Others", value: 10 },
      ],
      donutTitle: "Revenue share by facility",
      breakdown: [
        { name: "Mathura Cold Chain Hub", value: 62200, meta: "4 chambers · 76% utilized" },
        { name: "Brahmand Agro Warehouse", value: 31200, meta: "2 halls · 58% utilized" },
        { name: "Agra Fresh Storage", value: 23400, meta: "2 chambers · 64% utilized" },
        { name: "Vrindavan Grain Store", value: 12800, meta: "2 halls · 72% utilized" },
      ],
      breakdownTitle: "Revenue by facility",
      exportName: "storage-analytics",
    };
  }
  if (variant === "fpo") {
    return {
      title: "Reports & Analytics",
      subtitle: "Aggregation volumes, sales realization and member value.",
      valueLabel: "Sales value",
      secondaryLabel: "Aggregated (qtl)",
      values: [640000, 890000, 760000, 1120000, 990000, 1340000],
      secondary: fpoAggregationTrend.map((point) => point.value),
      donut: gradeDistribution,
      donutTitle: "Grade mix aggregated",
      breakdown: [
        { name: "Sharbati wheat · CL-2101", value: 1561600, meta: "640 qtl · sold" },
        { name: "Chipsona-1 potato · CL-2098", value: 1854000, meta: "1200 qtl · listed" },
        { name: "Basmati 1509 rice · CL-2087", value: 1128000, meta: "480 qtl · listed" },
        { name: "Bold-45 mustard · CL-2092", value: 1888000, meta: "320 qtl · sold" },
      ],
      breakdownTitle: "Pool-wise realization",
      exportName: "fpo-analytics",
    };
  }
  return {
    title: "Reports",
    subtitle: "Freight earnings, trip volumes and payout trends.",
    valueLabel: "Freight earnings",
    secondaryLabel: "Trips",
    values: transporterEarnings.map((point) => point.value),
    secondary: [34, 38, 36, 42, 40, 46],
    donut: [
      { grade: "Freight", value: 78 },
      { grade: "Loading", value: 12 },
      { grade: "Waiting", value: 6 },
      { grade: "Other", value: 4 },
    ],
    donutTitle: "Earnings mix",
    breakdown: [
      { name: "Mathura → Agra", value: 22000, meta: "Highest payout lane" },
      { name: "Mathura → Delhi", value: 31200, meta: "Long-haul container" },
      { name: "Farah → Jaipur", value: 34000, meta: "Longest distance" },
      { name: "Govardhan → Delhi", value: 21000, meta: "Reefer load" },
    ],
    breakdownTitle: "Top routes",
    exportName: "transporter-reports",
  };
}

export function ReportsScreen({ variant }: { variant: ReportVariant }) {
  const config = useMemo(() => buildConfig(variant), [variant]);
  const [from, setFrom] = useState("2025-10-01");
  const [to, setTo] = useState("2026-03-31");
  const [applied, setApplied] = useState({ from: "2025-10-01", to: "2026-03-31" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 380);
    return () => window.clearTimeout(timer);
  }, []);

  const apply = () => {
    setLoading(true);
    window.setTimeout(() => {
      setApplied({ from, to });
      setLoading(false);
    }, 320);
  };

  const allRows = useMemo<ReportRow[]>(
    () =>
      monthLabels.map((month, index) => {
        const previous = index > 0 ? config.values[index - 1] : config.values[index];
        const changePct =
          previous > 0 ? Math.round(((config.values[index] - previous) / previous) * 1000) / 10 : 0;
        return {
          date: monthDates[index],
          month,
          value: config.values[index],
          secondary: config.secondary[index],
          changePct,
        };
      }),
    [config],
  );

  const rows = useMemo(() => {
    const fromKey = applied.from.slice(0, 7);
    const toKey = applied.to.slice(0, 7);
    return allRows.filter((row) => {
      const key = row.date.slice(0, 7);
      return key >= fromKey && key <= toKey;
    });
  }, [allRows, applied]);

  const totalValue = rows.reduce((sum, row) => sum + row.value, 0);
  const totalSecondary = rows.reduce((sum, row) => sum + row.secondary, 0);
  const best = rows.reduce<ReportRow | null>(
    (top, row) => (!top || row.value > top.value ? row : top),
    null,
  );
  const average = rows.length > 0 ? totalValue / rows.length : 0;
  const latestChange = rows.length > 0 ? rows[rows.length - 1].changePct : 0;

  const chartData = rows.map((row) => ({ month: row.month, value: row.value }));
  const secondaryData = rows.map((row) => ({ month: row.month, value: row.secondary }));

  const columns: DataColumn<ReportRow>[] = [
    {
      key: "month",
      header: "Month",
      primary: true,
      render: (row) => <span className="font-semibold">{row.month}</span>,
      sortValue: (row) => row.date,
    },
    {
      key: "value",
      header: config.valueLabel,
      render: (row) => <span className="tnum font-semibold">{formatINR(row.value)}</span>,
      sortValue: (row) => row.value,
      csv: (row) => row.value,
    },
    {
      key: "secondary",
      header: config.secondaryLabel,
      render: (row) => <span className="tnum">{row.secondary.toLocaleString("en-IN")}</span>,
      sortValue: (row) => row.secondary,
      csv: (row) => row.secondary,
    },
    {
      key: "changePct",
      header: "MoM change",
      render: (row) => (
        <span
          className={`tnum font-semibold ${row.changePct >= 0 ? "text-success" : "text-danger"}`}
        >
          {row.changePct >= 0 ? "+" : ""}
          {row.changePct}%
        </span>
      ),
      sortValue: (row) => row.changePct,
      csv: (row) => `${row.changePct}%`,
    },
  ];

  return (
    <Page
      title={config.title}
      subtitle={config.subtitle}
      action={
        <Button
          size="sm"
          variant="outline"
          disabled={rows.length === 0}
          onClick={() =>
            downloadCsv(
              config.exportName,
              rows.map((row) => ({
                Month: row.month,
                [config.valueLabel]: row.value,
                [config.secondaryLabel]: row.secondary,
                "MoM %": row.changePct,
              })),
            )
          }
        >
          <FileDown className="h-4 w-4" /> Export report
        </Button>
      }
    >
      <Card className="flex flex-col gap-3 p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
          <CalendarRange className="h-4 w-4 text-brand dark:text-mintStrong" /> Date range
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex-1 sm:flex-none">
            <span className="mb-1 block text-[11px] font-semibold text-muted">From</span>
            <TextInput
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="h-11 py-0"
            />
          </label>
          <label className="flex-1 sm:flex-none">
            <span className="mb-1 block text-[11px] font-semibold text-muted">To</span>
            <TextInput
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="h-11 py-0"
            />
          </label>
          <Button size="sm" onClick={apply} className="h-11">
            Apply filters
          </Button>
        </div>
      </Card>

      {loading ? (
        <PageSkeleton tiles={4} rows={3} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No data in this range"
          body="Choose a range between October 2025 and March 2026 to see report data."
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setFrom("2025-10-01");
                setTo("2026-03-31");
                setApplied({ from: "2025-10-01", to: "2026-03-31" });
              }}
            >
              Reset range
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              label={config.valueLabel}
              value={compactINR(totalValue)}
              hint={`${rows.length} months in range`}
            />
            <StatTile
              label={config.secondaryLabel}
              value={totalSecondary.toLocaleString("en-IN")}
              hint="Total in range"
              tone="info"
            />
            <StatTile
              label="Best month"
              value={best ? best.month : "—"}
              hint={best ? formatINR(best.value) : ""}
              tone="success"
            />
            <StatTile
              label="Avg / month"
              value={compactINR(average)}
              hint={`Latest MoM ${latestChange >= 0 ? "+" : ""}${latestChange}%`}
              tone="accent"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <p className="text-[13px] font-bold">{config.valueLabel} trend</p>
              <p className="text-[11.5px] text-muted">Monthly totals for the selected range</p>
              <TrendArea data={chartData} gradientId={`report-${variant}`} formatter={compactINR} />
            </Card>
            <Card>
              <p className="text-[13px] font-bold">{config.secondaryLabel} trend</p>
              <p className="text-[11.5px] text-muted">Supporting volume indicator</p>
              <TrendBars data={secondaryData} />
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
            <Card>
              <p className="text-[13px] font-bold">{config.donutTitle}</p>
              <p className="text-[11.5px] text-muted">Share of total (mock data)</p>
              <GradeDonut data={config.donut} />
              <ul className="mt-2 flex flex-col gap-1.5">
                {config.donut.map((item, index) => (
                  <li key={item.grade} className="flex items-center justify-between text-[12px]">
                    <span className="flex items-center gap-2 text-muted">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          background: [
                            "rgb(var(--brand))",
                            "rgb(var(--info))",
                            "rgb(var(--accent))",
                            "rgb(var(--muted))",
                          ][index % 4],
                        }}
                      />
                      {item.grade}
                    </span>
                    <span className="tnum font-semibold">{item.value}%</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card>
              <p className="text-[13px] font-bold">{config.breakdownTitle}</p>
              <div className="mt-3 flex flex-col gap-3">
                {config.breakdown.map((item) => {
                  const max = Math.max(...config.breakdown.map((entry) => entry.value));
                  const pct = max > 0 ? Math.round((item.value / max) * 100) : 0;
                  return (
                    <div key={item.name}>
                      <div className="flex items-center justify-between gap-2 text-[12.5px]">
                        <span className="font-semibold capitalize">{item.name}</span>
                        <span className="tnum font-bold">{compactINR(item.value)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-mint">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-muted">{item.meta}</p>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(row) => row.date}
            pageSize={6}
            exportName={`${config.exportName}-monthly`}
            empty={{ title: "No rows", body: "Adjust the date range to see monthly rows." }}
          />
        </>
      )}
    </Page>
  );
}
