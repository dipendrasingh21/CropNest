import {
  ArrowUpRight,
  ChevronRight,
  ClipboardList,
  Gavel,
  Plus,
  Snowflake,
  TrendingUp,
  Warehouse,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { TrendArea } from "../../components/charts";
import { Button, Card, DemoTag, Progress, SectionHeader, StatTile } from "../../components/ui";
import { cropPerformance, farmerActivity, revenueTrend } from "../../data/mock";
import { compactINR, cropImage, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";

const activityDot: Record<string, string> = {
  success: "bg-success",
  info: "bg-info",
  accent: "bg-accent",
};

export function FarmerHome() {
  const navigate = useNavigate();
  const { lots, bids, bookings, orders, profile, facilities } = useStore();

  const myLots = lots.filter((lot) => lot.mine && lot.status !== "sold");
  const totalQty = myLots.reduce((sum, lot) => sum + lot.qtyQuintal, 0);
  const portfolioValue = myLots.reduce((sum, lot) => sum + lot.qtyQuintal * lot.pricePerQuintal, 0);
  const storedQty = myLots
    .filter((lot) => lot.status === "in_storage")
    .reduce((sum, lot) => sum + lot.qtyQuintal, 0);
  const activeBookings = bookings.filter((item) => item.mine && item.status === "active").length;
  const pendingBids = bids.filter(
    (bid) => bid.status === "pending" && myLots.some((lot) => lot.id === bid.lotId),
  ).length;
  const liveOrders = orders.filter((order) => order.status !== "delivered").length;
  const nearest = facilities[0];

  const quickActions = [
    { label: "Add lot", icon: Plus, onClick: () => navigate("/farmer/lots?new=1") },
    { label: "Find storage", icon: Warehouse, onClick: () => navigate("/farmer/storage") },
    { label: "Bids", icon: Gavel, onClick: () => navigate("/farmer/bids") },
    { label: "Orders", icon: ClipboardList, onClick: () => navigate("/farmer/orders") },
  ];

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-card bg-brand p-5 text-brandInk shadow-lift">
        <div className="grain pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-brandInk/70">
              Produce value · demo data
            </p>
            <p className="tnum mt-2 text-[30px] font-bold leading-none tracking-tight">
              {compactINR(portfolioValue)}
            </p>
            <p className="mt-2 text-[12.5px] text-brandInk/80">
              {formatQty(totalQty)} across {myLots.length} active lots
            </p>
          </div>
          <span className="hero-chip">
            <TrendingUp className="h-3 w-3" /> +8.4% MoM
          </span>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-brandInk/10 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brandInk/70">
              In storage
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{formatQty(storedQty)}</p>
          </div>
          <div className="rounded-2xl bg-brandInk/10 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brandInk/70">
              Available to sell
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">
              {formatQty(totalQty - storedQty)}
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile label="Produce lots" value={String(myLots.length)} hint="Demo lots on hand" />
        <StatTile
          label="Active bookings"
          value={String(activeBookings)}
          hint="Chambers in use"
          tone="info"
        />
        <StatTile
          label="Pending bids"
          value={String(pendingBids)}
          hint="Waiting for your reply"
          tone="accent"
        />
        <StatTile
          label="Confirmed orders"
          value={String(liveOrders)}
          hint="Escrow simulated"
          tone="success"
        />
      </section>

      <section>
        <SectionHeader title="Quick actions" />
        <div className="mt-3 grid grid-cols-4 gap-2">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className="flex flex-col items-center gap-1.5 rounded-2xl border border-line/70 bg-surface px-1 py-3 text-[11px] font-semibold shadow-card transition active:scale-95"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-mint text-brand dark:text-brandInk">
                  <Icon className="h-4 w-4" strokeWidth={2.2} />
                </span>
                {action.label}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <SectionHeader title="Revenue overview" action={<DemoTag label="Mock" />} />
        <Card className="mt-3">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                Last 6 months
              </p>
              <p className="tnum mt-1 text-[20px] font-bold leading-none">
                {formatINR(revenueTrend.reduce((sum, point) => sum + point.value, 0))}
              </p>
            </div>
            <span className="flex items-center gap-1 text-[11.5px] font-semibold text-success">
              <ArrowUpRight className="h-3.5 w-3.5" /> 12.6%
            </span>
          </div>
          <TrendArea data={revenueTrend} gradientId="farmerRevenue" formatter={compactINR} />
        </Card>
      </section>

      <section>
        <SectionHeader
          title="Crop performance"
          action={
            <Link
              to="/farmer/lots"
              className="text-[12px] font-semibold text-brand dark:text-mintStrong"
            >
              View lots
            </Link>
          }
        />
        <Card className="mt-3 flex flex-col gap-3.5">
          {cropPerformance.map((row) => {
            const total = row.soldQtl + row.listedQtl;
            const pct = total > 0 ? Math.round((row.soldQtl / total) * 100) : 0;
            return (
              <div key={row.crop} className="flex items-center gap-3">
                <img
                  src={cropImage(row.crop)}
                  alt={row.crop}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-bold capitalize">{row.crop}</p>
                    <p className="tnum text-[12px] font-bold">{compactINR(row.revenue)}</p>
                  </div>
                  <div className="mt-1.5">
                    <Progress value={pct} />
                  </div>
                  <p className="tnum mt-1 text-[11px] font-medium text-muted">
                    {pct}% sold · {formatQty(row.listedQtl)} still available
                  </p>
                </div>
              </div>
            );
          })}
        </Card>
      </section>

      <section>
        <SectionHeader title="Recent activity" />
        <Card className="mt-3 flex flex-col gap-4">
          {farmerActivity.map((item) => (
            <div key={item.id} className="flex gap-3">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${activityDot[item.tone]}`} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-snug">{item.title}</p>
                <p className="mt-0.5 truncate text-[11.5px] text-muted">{item.meta}</p>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-muted">{item.time}</span>
            </div>
          ))}
        </Card>
      </section>

      <section>
        <SectionHeader
          title="Nearest storage"
          action={
            <Link
              to="/farmer/storage"
              className="text-[12px] font-semibold text-brand dark:text-mintStrong"
            >
              See all
            </Link>
          }
        />
        <Card className="mt-3 flex items-center gap-3 p-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-brand dark:text-brandInk">
            <Snowflake className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-bold">{nearest.name}</p>
            <p className="tnum mt-0.5 truncate text-[11.5px] text-muted">
              {nearest.distanceKm} km · {nearest.tempRange} · {formatINR(nearest.ratePerQuintalMonth)}/qtl/mo
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => navigate("/farmer/storage")}>
            Book <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </Card>
        <p className="mt-2.5 text-center text-[11px] text-muted">
          Signed in as {profile?.person} · {profile?.org}
        </p>
      </section>
    </div>
  );
}
