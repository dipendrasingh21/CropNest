"use client";

import {
  ArrowRight,
  ChartColumnBig,
  Package,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Users,
  Wallet,
  Warehouse,
} from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import { DonutChart, ComparisonBars, GaugeRing, CHART } from "@/components/kit/charts";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { Avatar, Card, CardHeader, StatusBadge } from "@/components/kit/primitives";
import { StatCard } from "@/components/kit/stat-card";
import { useAdmin } from "@/components/providers/admin-provider";
import { platformKpis, roleDistribution, storageStats, topCropsByValue } from "@/lib/derive";
import { formatDate, inrCompact, num, timeAgo } from "@/lib/format";

export default function OverviewPage() {
  const { data } = useAdmin();
  const kpis = platformKpis(data);
  const storage = storageStats(data);
  const roles = roleDistribution(data);
  const topCrops = topCropsByValue(data, 5);
  const maxCropValue = topCrops[0]?.value ?? 1;

  const pendingQueue = data.verifications.filter((v) => v.status === "Pending").slice(0, 4);

  const stateRows = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of data.farmers) map.set(f.state, (map.get(f.state) ?? 0) + 1);
    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [data.farmers]);

  const latestRegistrations = useMemo(
    () =>
      [
        ...data.farmers.slice(0, 4).map((f) => ({
          id: f.id,
          name: f.name,
          role: "Farmer",
          place: `${f.village}, ${f.district}`,
          date: f.registeredOn,
          href: `/farmers/${f.id}`,
          status: f.kyc,
        })),
        ...data.buyers.slice(0, 2).map((b) => ({
          id: b.id,
          name: b.company,
          role: "Buyer",
          place: `${b.city}, ${b.state}`,
          date: b.registeredOn,
          href: `/buyers/${b.id}`,
          status: b.kyc,
        })),
      ]
        .sort((a, b) => (a.date < b.date ? 1 : -1))
        .slice(0, 6),
    [data.farmers, data.buyers],
  );

  const roleRows = [
    {
      role: "Farmers",
      href: "/farmers",
      registered: data.farmers.length,
      verified: data.farmers.filter((f) => f.kyc === "Verified").length,
      active: data.farmers.filter((f) => f.account === "Active").length,
      metric: `${num(data.lots.reduce((s, l) => s + l.qty, 0))} qtl listed`,
    },
    {
      role: "Buyers",
      href: "/buyers",
      registered: data.buyers.length,
      verified: data.buyers.filter((b) => b.kyc === "Verified").length,
      active: data.buyers.filter((b) => b.account === "Active").length,
      metric: `${num(data.orders.length)} orders placed`,
    },
    {
      role: "Storage owners",
      href: "/storage-owners",
      registered: data.storageOwners.length,
      verified: data.storageOwners.filter((s) => s.verified === "Verified").length,
      active: data.storageOwners.filter((s) => s.account === "Active").length,
      metric: `${data.facilities.length} facilities · ${inrCompact(storage.totalMt)} MT`,
    },
    {
      role: "Transporters",
      href: "/transporters",
      registered: data.transporters.length,
      verified: data.transporters.filter((t) => t.verified === "Verified").length,
      active: data.transporters.filter((t) => t.account === "Active").length,
      metric: `${data.vehicles.length} vehicles in fleet`,
    },
    {
      role: "FPOs",
      href: "/fpos",
      registered: data.fpos.length,
      verified: data.fpos.filter((f) => f.verified === "Verified").length,
      active: data.fpos.filter((f) => f.account === "Active").length,
      metric: `${data.farmers.filter((f) => f.fpoId).length} farmers mapped`,
    },
  ];

  const verifiedShare = Math.round(
    ((data.farmers.filter((f) => f.kyc === "Verified").length +
      data.buyers.filter((b) => b.kyc === "Verified").length +
      data.storageOwners.filter((s) => s.verified === "Verified").length +
      data.transporters.filter((t) => t.verified === "Verified").length +
      data.fpos.filter((f) => f.verified === "Verified").length) /
      kpis.totalUsers) *
      100,
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform overview"
        description="Executive summary of the CropNest agricultural ecosystem — who is onboarded, what is trading and where operations need attention."
        meta={<DemoDataBadge />}
        actions={
          <>
            <Link
              href="/analytics"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground transition hover:border-brand/40 hover:bg-brand-tint"
            >
              <ChartColumnBig className="size-4" /> Analytics &amp; reports
            </Link>
            <Link
              href="/market-intelligence"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition hover:bg-primary/90"
            >
              <TrendingUp className="size-4" /> Market intelligence
            </Link>
          </>
        }
      />

      <section
        aria-label="Executive metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Participants onboarded"
          value={num(kpis.totalUsers)}
          delta={4.9}
          icon={Users}
          spark={[12, 15, 14, 18, 21, 24, 28]}
          hint="All five roles"
        />
        <StatCard
          label="Verification coverage"
          value={`${verifiedShare}%`}
          delta={2.1}
          icon={ShieldCheck}
          accent="blue"
          spark={[16, 17, 19, 18, 21, 23, 25]}
          hint="Cleared KYC or verification"
        />
        <StatCard
          label="Gross order value"
          value={inrCompact(kpis.orderValue)}
          delta={5.4}
          icon={Wallet}
          spark={[18, 21, 20, 26, 24, 29, 33]}
          hint={`${num(kpis.totalOrders)} orders on record`}
        />
        <StatCard
          label="Storage utilisation"
          value={`${storage.utilisation.toFixed(1)}%`}
          delta={1.8}
          icon={Warehouse}
          accent="amber"
          spark={[14, 16, 15, 18, 20, 19, 22]}
          hint={`${num(storage.availableMt)} MT still available`}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader
            title="Ecosystem at a glance"
            description="Registration, verification and activity for every participant role"
          />
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-y border-border bg-subtle text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                  <th scope="col" className="px-5 py-2.5 sm:pl-6">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Registered
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Verified
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Active
                  </th>
                  <th scope="col" className="px-4 py-2.5 pr-5 sm:pr-6">
                    Platform activity
                  </th>
                </tr>
              </thead>
              <tbody>
                {roleRows.map((r) => (
                  <tr
                    key={r.role}
                    className="border-b border-border/70 last:border-0 hover:bg-row-hover"
                  >
                    <td className="px-5 py-3 sm:pl-6">
                      <Link
                        href={r.href}
                        className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-brand-ink hover:underline"
                      >
                        {r.role} <ArrowRight className="size-3.5 text-muted-foreground" />
                      </Link>
                    </td>
                    <td className="num px-4 py-3 text-right font-medium text-foreground">
                      {num(r.registered)}
                    </td>
                    <td className="num px-4 py-3 text-right text-foreground">{num(r.verified)}</td>
                    <td className="num px-4 py-3 text-right text-foreground">{num(r.active)}</td>
                    <td className="num px-4 py-3 pr-5 text-[13px] text-muted-foreground sm:pr-6">
                      {r.metric}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Verification queue"
            description="Oldest pending applications across streams"
            action={
              <Link
                href="/verification"
                className="text-xs font-semibold text-brand-ink hover:underline"
              >
                Open queue
              </Link>
            }
          />
          <ul className="px-5 pb-5 sm:px-6">
            {pendingQueue.map((v) => (
              <li
                key={v.id}
                className="flex items-start gap-3 border-b border-border/70 py-3 last:border-0"
              >
                <Avatar name={v.applicant} size="sm" />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/verification?tab=${encodeURIComponent(v.type)}`}
                    className="block truncate text-[13px] font-medium text-foreground hover:text-brand-ink hover:underline"
                  >
                    {v.applicant}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {v.type} · submitted {timeAgo(v.submittedAt)}
                  </p>
                </div>
                <StatusBadge status={v.status} />
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <Card className="xl:col-span-1">
          <CardHeader title="Role distribution" description="Share of all participants" />
          <div className="px-5 pb-5 sm:px-6">
            <DonutChart
              data={roles}
              height={190}
              centerValue={num(kpis.totalUsers)}
              centerLabel="participants"
              showLegend
              valueFormatter={(v) => num(v)}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Farmers by state" description="Top supply regions" />
          <div className="px-5 pb-5 sm:px-6">
            <ComparisonBars rows={stateRows} formatter={(v) => `${v} farmers`} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Top crops by order value" description="Ranked by gross value traded" />
          <ul className="space-y-3.5 px-5 pb-5 sm:px-6">
            {topCrops.map((c, idx) => (
              <li key={c.crop}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <span className="num text-[11px] text-muted-foreground">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {c.crop}
                  </span>
                  <span className="num text-muted-foreground">
                    <span className="font-semibold text-foreground">{inrCompact(c.value)}</span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${(c.value / maxCropValue) * 100}%`,
                      background: idx === 0 ? CHART.brand : CHART.soft,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Storage capacity" description="Network-wide utilisation" />
          <div className="px-5 pb-5 sm:px-6">
            <GaugeRing
              value={storage.utilisation}
              sublabel={`${num(storage.occupiedMt)} of ${num(storage.totalMt)} MT`}
            />
            <SummaryStrip
              items={[
                { label: "Operational", value: num(storage.operational), tone: "brand" },
                {
                  label: "Maintenance",
                  value: num(storage.underMaintenance),
                  tone: storage.underMaintenance > 0 ? "warning" : "brand",
                },
              ]}
            />
          </div>
        </Card>
      </section>

      <Card>
        <CardHeader
          title="Latest registrations"
          description="Most recent farmers and buyers to join the network"
          icon={<Sprout className="size-4" />}
          action={
            <Link
              href="/farmers"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:underline"
            >
              All participants <ArrowRight className="size-3.5" />
            </Link>
          }
        />
        <ul className="grid grid-cols-1 gap-0 px-5 pb-3 sm:grid-cols-2 sm:gap-x-8 sm:px-6">
          {latestRegistrations.map((r) => (
            <li key={r.id} className="flex items-center gap-3 border-b border-border/70 py-3">
              <Avatar name={r.name} size="sm" />
              <div className="min-w-0 flex-1">
                <Link
                  href={r.href}
                  className="block truncate text-[13px] font-medium text-foreground hover:text-brand-ink hover:underline"
                >
                  {r.name}
                </Link>
                <p className="truncate text-xs text-muted-foreground">
                  {r.role} · {r.place} · {formatDate(r.date)}
                </p>
              </div>
              <StatusBadge status={r.status} />
            </li>
          ))}
        </ul>
        <p className="px-5 pb-5 text-xs text-muted-foreground sm:px-6">
          <Package className="mr-1.5 inline size-3.5" aria-hidden="true" />
          {num(data.lots.length)} produce lots and {num(data.bookings.length)} storage bookings are
          being tracked across the network.
        </p>
      </Card>
    </div>
  );
}
