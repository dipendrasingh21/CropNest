"use client";

import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  ClipboardList,
  Clock3,
  Package,
  ShoppingBasket,
  Sprout,
  Truck,
  Users,
  Wallet,
  Warehouse,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AreaTrend,
  CapacityBar,
  CHART,
  ComparisonBars,
  DonutChart,
  GaugeRing,
  RevenueBars,
} from "@/components/kit/charts";
import { ExportButton } from "@/components/kit/export-button";
import { SelectInput } from "@/components/kit/form";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import {
  Avatar,
  Card,
  CardHeader,
  GradeBadge,
  InfoNote,
  SegmentedControl,
  StatusBadge,
  type Tone,
} from "@/components/kit/primitives";
import { StatCard } from "@/components/kit/stat-card";
import { InfoTooltip } from "@/components/kit/tooltip";
import { useAdmin } from "@/components/providers/admin-provider";
import { NOW, growthSeries, revenueSeries, type LotStatus } from "@/lib/data";
import {
  activityFeed,
  pendingActions,
  platformKpis,
  produceMix,
  roleDistribution,
  storageStats,
  type ActivityItem,
} from "@/lib/derive";
import { compactNumber, formatDate, inrCompact, num, timeAgo } from "@/lib/format";
import { categoryIcon } from "@/lib/ui";
import { cn } from "@/lib/utils";

type RangeKey = "7d" | "30d" | "12m";
type RevenueKey = "daily" | "weekly" | "monthly" | "yearly";

const HIGH_MOISTURE = 13.5;
const SLA_HOURS = 24;

const RANGE_OPTIONS: { label: string; growth: RangeKey; revenue: RevenueKey }[] = [
  { label: "Last 7 days", growth: "7d", revenue: "daily" },
  { label: "Last 30 days", growth: "30d", revenue: "weekly" },
  { label: "This quarter", growth: "12m", revenue: "weekly" },
  { label: "This year", growth: "12m", revenue: "monthly" },
];

const ACTIVITY_TINT: Record<string, string> = {
  farmer: "bg-brand-tint text-brand-ink",
  buyer: "bg-info-soft text-info-ink",
  booking: "bg-warning-soft text-warning-ink",
  order: "bg-brand-soft text-brand-ink",
  verification: "bg-secondary text-foreground",
  payment: "bg-warning-soft text-warning-ink",
};

const PENDING_TONE: Record<string, string> = {
  warning: "bg-warning-soft text-warning-ink",
  danger: "bg-danger-soft text-danger-ink",
  info: "bg-info-soft text-info-ink",
  neutral: "bg-secondary text-foreground",
};

const LOT_STATUS_TONE: Record<LotStatus, Tone> = {
  Created: "neutral",
  Verified: "success",
  Available: "success",
  Reserved: "warning",
  Stored: "info",
  Sold: "neutral",
  Completed: "success",
};

export default function DashboardPage() {
  const router = useRouter();
  const { data } = useAdmin();
  const kpis = platformKpis(data);
  const storage = storageStats(data);
  const roles = roleDistribution(data);
  const mix = produceMix(data);
  const feed = activityFeed(data, 7);
  const pending = pendingActions(data);

  const [growthPeriod, setGrowthPeriod] = useState<RangeKey>("12m");
  const [revenueRange, setRevenueRange] = useState<RevenueKey>("monthly");
  const [rangeLabel, setRangeLabel] = useState("This year");

  const growthData = growthSeries[growthPeriod];
  const revenueData = revenueSeries[revenueRange];
  const peak = revenueData.reduce((best, r) => (r.value > best.value ? r : best), revenueData[0]);
  const average = revenueData.reduce((sum, r) => sum + r.value, 0) / revenueData.length;

  const liveMovements = data.transports
    .filter((t) => t.status === "In Transit" || t.status === "Picked Up" || t.status === "Delayed")
    .slice()
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 3);

  const latestLots = data.lots
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 6);

  const farmerName = (id: string) => data.farmers.find((f) => f.id === id)?.name ?? "—";

  const pendingLots = data.lots.filter((l) => l.verification === "Pending").length;
  const bookingApprovals = data.bookings.filter((b) => b.status === "Pending").length;

  const oldestPending = data.verifications
    .filter((v) => v.status === "Pending")
    .slice()
    .sort((a, b) => (a.submittedAt > b.submittedAt ? 1 : -1))[0];
  const oldestPendingDays = oldestPending
    ? Math.max(
        0,
        Math.floor((NOW.getTime() - new Date(oldestPending.submittedAt).getTime()) / 86_400_000),
      )
    : 0;

  const summaryRows = [
    { Metric: "Total registered users", Value: kpis.totalUsers, Period: rangeLabel },
    { Metric: "Active farmers", Value: kpis.activeFarmers, Period: rangeLabel },
    { Metric: "Registered buyers", Value: kpis.totalBuyers, Period: rangeLabel },
    { Metric: "Storage facilities", Value: kpis.facilities, Period: rangeLabel },
    { Metric: "Total produce lots", Value: kpis.totalLots, Period: rangeLabel },
    { Metric: "Active bookings", Value: kpis.activeBookings, Period: rangeLabel },
    { Metric: "Total orders", Value: kpis.totalOrders, Period: rangeLabel },
    { Metric: "Platform revenue (INR)", Value: Math.round(kpis.revenue), Period: rangeLabel },
  ];

  const renderActivityPreview = (item: ActivityItem) => {
    if (item.kind === "verification") {
      const request = data.verifications.find((v) => `act-${v.id}` === item.id);
      if (!request) return null;
      const verifiedDocs = request.docs.filter((d) => d.status === "Verified").length;
      return (
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
              KYC preview
            </span>
            <StatusBadge status={request.status} className="ml-auto" />
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <Avatar name={request.applicant} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-foreground">
                {request.applicant}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {request.type} · {request.entityId}
              </p>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span>
              {verifiedDocs}/{request.docs.length} documents verified
            </span>
            <span>Submitted {timeAgo(request.submittedAt)}</span>
          </div>
        </div>
      );
    }
    if (item.kind === "booking") {
      const booking = data.bookings.find((b) => `act-${b.id}` === item.id);
      if (!booking) return null;
      const facility = data.facilities.find((f) => f.id === booking.facilityId);
      return (
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
              Chamber preview
            </span>
            <StatusBadge status={booking.status} className="ml-auto" />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold text-foreground">{booking.chamber}</p>
            <p className="font-mono text-[11px] text-muted-foreground">{booking.id}</p>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {facility?.name ?? "Storage facility"} · {facility?.city ?? "—"}
          </p>
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
            <dt className="text-muted-foreground">{booking.crop}</dt>
            <dd className="num text-right font-medium text-foreground">{num(booking.qty)} qtl</dd>
            <dt className="text-muted-foreground">
              {formatDate(booking.startDate)} → {formatDate(booking.endDate)}
            </dt>
            <dd className="num text-right font-medium text-foreground">
              {inrCompact(booking.amount)}
            </dd>
          </dl>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform dashboard"
        meta={<DemoDataBadge />}
        description="Command center for the CropNest ecosystem — participants, produce lots, storage capacity, orders and settlements in one live view."
        actions={
          <>
            <div className="w-[168px]">
              <SelectInput
                aria-label="Date range"
                value={rangeLabel}
                onChange={(e) => {
                  const next = RANGE_OPTIONS.find((o) => o.label === e.target.value);
                  if (!next) return;
                  setRangeLabel(next.label);
                  setGrowthPeriod(next.growth);
                  setRevenueRange(next.revenue);
                }}
                className="h-9 text-[13px]"
              >
                {RANGE_OPTIONS.map((o) => (
                  <option key={o.label} value={o.label}>
                    {o.label}
                  </option>
                ))}
              </SelectInput>
            </div>
            <ExportButton
              filename="cropnest-dashboard-summary.csv"
              rows={summaryRows}
              label="Export CSV"
              size="lg"
              toastTitle="Dashboard summary exported"
              toastDescription="KPI snapshot saved as cropnest-dashboard-summary.csv."
            />
          </>
        }
      />

      <section
        aria-label="Key platform metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          index={0}
          label="Total registered users"
          value={num(kpis.totalUsers)}
          delta={4.9}
          icon={Users}
          spark={[12, 18, 15, 22, 20, 26, 31]}
          href="/overview"
          tooltip="All five roles combined — farmers, buyers, storage owners, transporters and FPOs."
        />
        <StatCard
          index={1}
          label="Active farmers"
          value={num(kpis.activeFarmers)}
          delta={2.8}
          hint={`of ${num(data.farmers.length)} onboarded`}
          icon={Sprout}
          spark={[18, 16, 21, 19, 24, 22, 27]}
          href="/farmers"
          tooltip={`${num(kpis.activeFarmers)} farmer accounts are active out of ${num(data.farmers.length)} onboarded.`}
        />
        <StatCard
          index={2}
          label="Registered buyers"
          value={num(kpis.totalBuyers)}
          delta={3.6}
          hint={`${kpis.activeBuyers} active accounts`}
          icon={ShoppingBasket}
          spark={[8, 11, 10, 13, 15, 14, 18]}
          href="/buyers"
          tooltip={`${kpis.activeBuyers} of ${num(kpis.totalBuyers)} buyer accounts are currently active.`}
        />
        <StatCard
          index={3}
          label="Storage facilities"
          value={num(kpis.facilities)}
          delta={1.4}
          hint={`${num(kpis.storageTotal)} MT total capacity`}
          icon={Warehouse}
          accent="blue"
          spark={[14, 14, 16, 18, 17, 19, 20]}
          href="/storage-owners"
          tooltip={`${kpis.verifiedFacilities} of ${kpis.facilities} facilities are verified; the rest are under review.`}
        />
        <StatCard
          index={4}
          label="Total produce lots"
          value={num(kpis.totalLots)}
          delta={6.2}
          icon={Package}
          spark={[20, 24, 22, 28, 26, 31, 34]}
          href="/produce-lots"
          tooltip={`${num(kpis.totalLots)} lots listed across vegetables, fruit, grain, pulses and spices.`}
        />
        <StatCard
          index={5}
          label="Active bookings"
          value={num(kpis.activeBookings)}
          delta={3.1}
          hint={`${kpis.pendingBookings} awaiting approval`}
          icon={CalendarCheck2}
          accent="amber"
          spark={[15, 17, 16, 19, 21, 20, 23]}
          href="/bookings"
          tooltip={`Active bookings (${num(kpis.activeBookings)}) counts storage already in progress. ${num(kpis.pendingBookings)} more ${kpis.pendingBookings === 1 ? "is" : "are"} awaiting approval and appear under Pending actions.`}
        />
        <StatCard
          index={6}
          label="Total orders"
          value={num(kpis.totalOrders)}
          delta={5.4}
          hint={`${inrCompact(kpis.orderValue)} order value`}
          icon={ClipboardList}
          spark={[22, 19, 25, 28, 26, 30, 33]}
          href="/orders"
          tooltip={`${num(kpis.totalOrders)} orders worth ${inrCompact(kpis.orderValue)} have been placed on the platform.`}
        />
        <StatCard
          index={7}
          label="Platform revenue"
          value={inrCompact(kpis.revenue)}
          delta={8.3}
          hint="Commission & service fees"
          icon={Wallet}
          accent="brand"
          spark={[16, 19, 23, 21, 27, 29, 34]}
          href="/payments"
          tooltip="Commission and service fees collected from successful transactions."
        />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Platform growth"
            description="New registrations against weekly active participants"
            action={
              <SegmentedControl
                ariaLabel="Growth period"
                value={growthPeriod}
                onChange={setGrowthPeriod}
                options={[
                  { value: "7d", label: "7D" },
                  { value: "30d", label: "30D" },
                  { value: "12m", label: "12M" },
                ]}
              />
            }
          />
          <div className="flex flex-wrap items-center gap-4 px-5 pb-1 sm:px-6">
            <LegendDot color={CHART.brand} label="New registrations" />
            <LegendDot color={CHART.dark} label="Weekly active users" />
            <span className="ml-auto hidden text-[11px] text-muted-foreground sm:inline">
              Hover for period delta
            </span>
          </div>
          <div className="px-3 pb-4 sm:px-4">
            <AreaTrend
              data={growthData}
              height={272}
              series={[
                { key: "registrations", label: "New registrations", color: CHART.brand },
                { key: "activity", label: "Weekly active users", color: CHART.dark },
              ]}
              formatter={(value) => num(value)}
              deltaFormatter={(value) => num(value)}
              yFormatter={(value) => compactNumber(value)}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Role distribution" description="Share of registered participants" />
          <div className="px-5 pb-5 sm:px-6">
            <DonutChart
              data={roles}
              height={196}
              centerValue={num(kpis.totalUsers)}
              centerLabel="participants"
              showLegend
              valueFormatter={(v) => num(v)}
            />
            <InfoNote tone="brand" className="mt-4">
              FPOs aggregate {num(data.farmers.filter((f) => f.fpoId).length)} member farmers across{" "}
              {data.fpos.length} producer companies.
            </InfoNote>
          </div>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Revenue analytics"
            description="Commission, storage and transport fees collected by the platform"
            action={
              <SegmentedControl
                ariaLabel="Revenue range"
                value={revenueRange}
                onChange={setRevenueRange}
                options={[
                  { value: "daily", label: "Daily" },
                  { value: "weekly", label: "Weekly" },
                  { value: "monthly", label: "Monthly" },
                  { value: "yearly", label: "Yearly" },
                ]}
              />
            }
          />
          <div className="px-3 sm:px-4">
            <RevenueBars
              data={revenueData}
              height={272}
              valueFormatter={inrCompact}
              yFormatter={inrCompact}
            />
          </div>
          <dl className="grid grid-cols-3 gap-0 border-t border-border px-5 sm:px-6">
            <MetricCell label="Peak period" value={inrCompact(peak.value)} hint={peak.label} />
            <MetricCell
              label="Average per period"
              value={inrCompact(average)}
              hint="Across selected range"
            />
            <MetricCell label="Revenue growth" value="+8.3%" hint="vs previous period" />
          </dl>
        </Card>

        <Card>
          <CardHeader
            title="Storage utilisation"
            description="Occupied capacity across verified facilities"
          />
          <div className="px-5 pb-2 sm:px-6">
            <GaugeRing
              value={storage.utilisation}
              sublabel={`${num(storage.occupiedMt)} of ${num(storage.totalMt)} MT`}
            />
          </div>
          <div className="px-5 pb-4 sm:px-6">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span>Capacity occupied</span>
              <span className="num text-foreground">{storage.utilisation.toFixed(1)}%</span>
            </div>
            <CapacityBar value={storage.utilisation} label="Storage capacity occupied" />
          </div>
          <div className="grid grid-cols-2 gap-3 px-5 pb-4 sm:px-6">
            <div className="rounded-xl border border-border bg-subtle p-3">
              <p className="text-xs font-medium text-muted-foreground">Total capacity</p>
              <p className="num mt-1 text-lg leading-none font-semibold text-foreground">
                {compactNumber(storage.totalMt)} MT
              </p>
              <p className="mt-1.5 text-[11px] text-brand-ink">{storage.operational} operational</p>
            </div>
            <div className="rounded-xl border border-border bg-subtle p-3 transition-[border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-warning/45 hover:shadow-card">
              <p className="text-xs font-medium text-muted-foreground">Under maintenance</p>
              <div className="mt-1 flex items-center gap-1.5">
                <Link
                  href="/storage-owners?facility=Under%20maintenance"
                  title="View facilities under maintenance"
                  className="group/nm inline-flex items-center gap-1.5 rounded-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25"
                >
                  <span className="num text-lg leading-none font-semibold text-foreground transition-colors group-hover/nm:text-warning-ink">
                    {storage.underMaintenance}
                  </span>
                  <span className="inline-flex size-4 items-center justify-center rounded-full bg-warning-soft text-warning-ink opacity-75 transition group-hover/nm:translate-x-0.5 group-hover/nm:opacity-100">
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                  </span>
                  <span className="sr-only">facilities under maintenance</span>
                </Link>
              </div>
              <div className="mt-1.5">
                <Link
                  href="/storage-owners?facility=Monitoring%20alert"
                  title="View facilities with monitoring alerts"
                  className="group/al inline-flex items-center gap-1 rounded text-[11px] font-medium text-warning-ink hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25"
                >
                  <span className="num">{storage.monitoringAlerts}</span> monitoring alerts
                  <ArrowRight
                    className="size-3 transition-transform group-hover/al:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </div>
          <div className="border-t border-border px-5 py-4 sm:px-6">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-semibold text-foreground">Live movement</p>
              <Link
                href="/transport"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink transition hover:underline"
              >
                Track all <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <ul className="mt-3 space-y-3">
              {liveMovements.map((t) => {
                const vehicle = data.vehicles.find((v) => v.id === t.vehicleId);
                return (
                  <li key={t.id}>
                    <Link
                      href={`/transport?t=${t.id}`}
                      className="group flex items-start gap-3 rounded-lg px-1.5 py-1.5 transition hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
                    >
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground transition-transform duration-200 ease-out group-hover:scale-105">
                        <Truck className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[13px] font-medium text-foreground">
                            {vehicle?.category ?? "Vehicle"} · {t.id.replace("CN-TPT-", "#")}
                          </span>
                          <span className="num shrink-0 text-xs font-semibold text-brand-ink">
                            {t.progress}%
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {t.pickup}{" "}
                          <ArrowRight
                            className="inline size-3 -translate-y-px transition-transform duration-200 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />{" "}
                          {t.delivery}
                        </span>
                        <span className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="block h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                            <span
                              className="block h-full rounded-full bg-brand"
                              style={{ width: `${t.progress}%` }}
                            />
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-brand-ink transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 sm:-translate-x-1 sm:opacity-0">
                            Inspect <ArrowRight className="size-3" aria-hidden="true" />
                          </span>
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader
            title="Latest produce lots"
            description="Newly listed stock awaiting verification or booking"
            action={
              <Link
                href="/produce-lots"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink transition hover:underline"
              >
                View all <ArrowRight className="size-3.5" />
              </Link>
            }
          />
          <div className="scroll-slim scroll-fade-x overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead>
                <tr className="border-y border-border bg-subtle text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  <th scope="col" className="px-5 py-2.5 sm:pl-6">
                    Lot
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Farmer
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Quantity
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-2.5 pr-5 text-right sm:pr-6">
                    Expected price
                  </th>
                </tr>
              </thead>
              <tbody>
                {latestLots.map((lot) => {
                  const Icon = categoryIcon(lot.category);
                  const highMoisture = lot.moisture >= HIGH_MOISTURE;
                  return (
                    <tr
                      key={lot.id}
                      onClick={() => router.push(`/produce-lots?lot=${lot.id}`)}
                      className="group/lot cursor-pointer border-b border-border/70 transition-colors last:border-0 hover:bg-row-hover"
                    >
                      <td className="relative px-5 py-3 sm:pl-6">
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 left-0 w-[3px] rounded-r-full bg-brand opacity-0 transition-opacity duration-200 group-hover/lot:opacity-100"
                        />
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-ink transition-transform duration-200 ease-out group-hover/lot:scale-105">
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-foreground">
                              {lot.crop}
                            </p>
                            <p className="font-mono text-[11px] text-muted-foreground">{lot.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[13px] text-foreground">
                        <p className="truncate">{farmerName(lot.farmerId)}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-muted-foreground">
                          <GradeBadge grade={lot.grade} />
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            {highMoisture ? (
                              <span
                                role="img"
                                aria-label={`High moisture, ${lot.moisture}%`}
                                title={`High moisture — ${lot.moisture}% is above the ${HIGH_MOISTURE}% safe storage band`}
                                className="inline-block size-1.5 rounded-full bg-warning shadow-[0_0_0_2px_var(--warning-soft)]"
                              />
                            ) : null}
                            {lot.moisture}% moisture
                          </span>
                        </p>
                      </td>
                      <td className="num px-4 py-3 text-right text-[13px] font-medium text-foreground">
                        {num(lot.qty)} qtl
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={lot.status} tone={LOT_STATUS_TONE[lot.status]} />
                      </td>
                      <td className="num px-4 py-3 pr-5 text-right text-[13px] font-medium text-foreground sm:pr-6">
                        ₹{lot.expectedPrice.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs text-muted-foreground sm:px-6">
            <span>{num(pendingLots)} lots awaiting quality verification</span>
            <Link
              href="/verification"
              className="group/vc inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 font-semibold text-brand-ink shadow-card transition-[transform,border-color,background-color] duration-200 hover:-translate-y-px hover:border-brand/40 hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25"
            >
              Open verification center
              <span className="num inline-flex items-center rounded-full bg-warning-soft px-1.5 py-0.5 text-[11px] leading-none font-semibold text-warning-ink">
                {num(pendingLots)} lots
              </span>
              <ArrowRight
                className="size-3.5 transition-transform group-hover/vc:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader
            title={
              <span className="inline-flex items-center gap-1.5">
                Pending actions
                <InfoTooltip label="About pending actions">
                  Pending actions are items awaiting an admin decision — {bookingApprovals} booking
                  approvals right now. It is separate from Active bookings, which counts storage
                  bookings already in progress.
                </InfoTooltip>
              </span>
            }
            description="Items that need an admin decision"
            icon={<AlertTriangle className="size-4" />}
          />
          <ul className="px-5 pb-5 sm:px-6">
            {pending.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className="group flex items-center justify-between gap-3 border-b border-border/70 py-3 transition last:border-0 hover:border-brand/40"
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={cn(
                        "num inline-flex min-w-8 justify-center rounded-lg px-2 py-1 text-[13px] font-semibold",
                        PENDING_TONE[item.tone],
                      )}
                    >
                      {item.count}
                    </span>
                    <span className="text-[13px] font-medium text-foreground">{item.label}</span>
                  </span>
                  <ArrowRight
                    className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-brand-ink"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
          <div className="border-t border-border px-5 py-3.5 sm:px-6">
            {oldestPending ? (
              <div className="group/sla rounded-xl border border-warning/30 bg-warning-soft/50 p-3 transition-[border-color,background-color] duration-200 hover:border-warning/55 hover:bg-warning-soft/80">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1",
                      oldestPendingDays >= 3
                        ? "bg-danger-soft text-danger-ink ring-danger/25"
                        : "bg-warning-soft text-warning-ink ring-warning/30",
                    )}
                  >
                    <Clock3 className="size-3" aria-hidden="true" />
                    {oldestPendingDays > 1 ? `SLA breached · ${oldestPendingDays}d` : "Within SLA"}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    SLA {SLA_HOURS}h target
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Oldest pending item was submitted {timeAgo(oldestPending.submittedAt)}. SLA
                    target is {SLA_HOURS} hours.
                  </p>
                  <Link
                    href="/verification"
                    className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-brand-ink transition-all duration-200 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 sm:translate-y-0.5 sm:opacity-0 sm:group-hover/sla:translate-y-0 sm:group-hover/sla:opacity-100 sm:group-focus-within/sla:translate-y-0 sm:group-focus-within/sla:opacity-100"
                  >
                    Review now <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-muted-foreground">
                Nothing waiting in the queue. SLA target is {SLA_HOURS} hours.
              </p>
            )}
          </div>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Recent activity"
            description="Registrations, bookings, orders and verification requests"
            action={
              <Link
                href="/audit-logs"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink transition hover:underline"
              >
                Audit logs <ArrowRight className="size-3.5" />
              </Link>
            }
          />
          <ol className="px-5 pb-5 sm:px-6">
            {feed.map((item, idx) => {
              const ago = timeAgo(item.at);
              const preview = renderActivityPreview(item);
              return (
                <li key={item.id} className="group/feed relative flex gap-3.5 pb-5 last:pb-0">
                  {idx < feed.length - 1 ? (
                    <span
                      className="absolute top-9 left-[17px] h-[calc(100%-28px)] w-px bg-border"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span
                    className={cn(
                      "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 ease-out group-hover/feed:scale-105",
                      ACTIVITY_TINT[item.kind] ?? "bg-secondary text-foreground",
                    )}
                  >
                    {item.kind === "farmer" ? (
                      <Sprout className="size-4" aria-hidden="true" />
                    ) : item.kind === "booking" ? (
                      <CalendarCheck2 className="size-4" aria-hidden="true" />
                    ) : item.kind === "verification" ? (
                      <Warehouse className="size-4" aria-hidden="true" />
                    ) : (
                      <ClipboardList className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <Link href={item.href} className="group min-w-0 flex-1 rounded-lg transition">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="text-[13px] font-medium text-foreground group-hover:text-brand-ink">
                        {item.title}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] whitespace-nowrap text-muted-foreground">
                        {ago === "just now" ? (
                          <span className="live-dot" aria-hidden="true" />
                        ) : null}
                        {ago}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.detail}</p>
                  </Link>
                  {preview ? (
                    <div
                      aria-hidden="true"
                      className="preview-card pointer-events-none absolute top-9 right-2 z-30 hidden w-64 rounded-xl border border-border bg-popover p-3 shadow-pop lg:block"
                    >
                      {preview}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </Card>

        <Card>
          <CardHeader
            title="Produce volume by category"
            description="Quintals listed across all lots"
          />
          <div className="px-5 pb-5 sm:px-6">
            <div className="mb-4 flex flex-wrap items-center gap-4">
              <LegendDot color={CHART.brand} label="Available / verified" />
              <LegendDot color={CHART.soft} label="Stored / reserved" />
            </div>
            <ComparisonBars
              rows={mix.map((m) => ({
                label: m.category,
                value: m.available,
                secondary: m.stored,
                hint: `${m.lots} lots`,
              }))}
              formatter={(v) => `${num(v)} qtl`}
            />
            <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
              <div>
                <dt className="text-[11px] text-muted-foreground">Total volume</dt>
                <dd className="num mt-0.5 text-sm font-semibold text-foreground">
                  {compactNumber(mix.reduce((s, m) => s + m.total, 0))} qtl
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">Available</dt>
                <dd className="num mt-0.5 text-sm font-semibold text-foreground">
                  {compactNumber(mix.reduce((s, m) => s + m.available, 0))} qtl
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">In storage</dt>
                <dd className="num mt-0.5 text-sm font-semibold text-foreground">
                  {compactNumber(mix.reduce((s, m) => s + m.stored, 0))} qtl
                </dd>
              </div>
            </dl>
          </div>
        </Card>
      </section>

      <p className="text-xs text-muted-foreground">
        Snapshot generated {formatDate(NOW)} · figures are clearly labelled demonstration data for
        UI review only.
      </p>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className="size-2 rounded-full" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  );
}

function MetricCell({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="border-l border-border px-4 py-4 first:border-l-0 first:pl-0 sm:px-5">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="num mt-1 text-base font-semibold tracking-[-0.02em] text-foreground">
        {value}
      </dd>
      <dd className="mt-0.5 truncate text-[11px] text-muted-foreground">{hint}</dd>
    </div>
  );
}
