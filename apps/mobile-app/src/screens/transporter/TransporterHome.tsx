import { ArrowUpRight, Boxes, ChevronRight, Route, Truck, Wallet } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { TrendArea } from "../../components/charts";
import { Badge, Card, DemoTag, Progress, SectionHeader, StatTile } from "../../components/ui";
import { transporterEarnings } from "../../data/mock";
import { compactINR, cropImage, formatINR, formatQty, shortDate } from "../../lib/format";
import { useStore } from "../../store/store";

const recentTrips = [
  {
    id: "T1",
    title: "Delivered mustard to Jaipur Mandi",
    meta: "LD-5490 · 90 qtl · ₹18,400",
    time: "22 Mar",
  },
  {
    id: "T2",
    title: "Quote accepted by Chhata farmer",
    meta: "Potato 420 qtl · Mathura → Agra",
    time: "20 Mar",
  },
  {
    id: "T3",
    title: "Fleet service completed",
    meta: "UP-85 AT 4412 · Tata 407 Gold",
    time: "18 Mar",
  },
];

export function TransporterHome() {
  const navigate = useNavigate();
  const { loads, vehicles } = useStore();

  const openLoads = loads.filter((load) => load.status === "open");
  const activeJobs = loads.filter(
    (load) => load.status === "accepted" || load.status === "in_transit",
  );
  const delivered = loads.filter((load) => load.status === "delivered");
  const availableVehicles = vehicles.filter((vehicle) => vehicle.status === "available").length;
  const liveJob = loads.find((load) => load.status === "in_transit") ?? activeJobs[0];
  const earnings = transporterEarnings[transporterEarnings.length - 1]?.value ?? 0;

  const quickActions = [
    { label: "Loads", icon: Boxes, onClick: () => navigate("/transporter/loads") },
    { label: "Jobs", icon: Route, onClick: () => navigate("/transporter/jobs") },
    { label: "Fleet", icon: Truck, onClick: () => navigate("/transporter/fleet") },
  ];

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-card bg-brand p-5 text-brandInk shadow-lift">
        <div className="grain pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-brandInk/70">
              Earnings this month · demo
            </p>
            <p className="tnum mt-2 text-[30px] font-bold leading-none tracking-tight">
              {compactINR(earnings)}
            </p>
            <p className="mt-2 text-[12.5px] text-brandInk/80">
              {delivered.length + activeJobs.length} trips · {availableVehicles} of{" "}
              {vehicles.length} vehicles free
            </p>
          </div>
          <span className="hero-chip">
            <ArrowUpRight className="h-3 w-3" /> +8.1% MoM
          </span>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-brandInk/10 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brandInk/70">
              Pending payout
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{formatINR(22500)}</p>
          </div>
          <div className="rounded-2xl bg-brandInk/10 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brandInk/70">
              Completed trips
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">14</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile
          label="Available loads"
          value={String(openLoads.length)}
          hint="Near Mathura"
          tone="accent"
        />
        <StatTile
          label="Active deliveries"
          value={String(activeJobs.length)}
          hint="On the road"
          tone="info"
        />
        <StatTile
          label="Completed"
          value={String(delivered.length)}
          hint="Demo history"
          tone="success"
        />
        <StatTile
          label="Vehicles free"
          value={`${availableVehicles}/${vehicles.length}`}
          hint="Fleet status"
        />
      </section>

      {liveJob ? (
        <section>
          <SectionHeader title="Active trip" action={<DemoTag label="Simulated" />} />
          <Card className="mt-3 p-4">
            <div className="flex items-center gap-3">
              <img
                src={cropImage(liveJob.crop)}
                alt={liveJob.crop}
                className="h-12 w-12 shrink-0 rounded-2xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-bold capitalize">
                  {liveJob.crop} · {formatQty(liveJob.qtyQuintal)}
                </p>
                <p className="truncate text-[11.5px] text-muted">
                  {liveJob.from} → {liveJob.to}
                </p>
              </div>
              <Badge tone={liveJob.status === "in_transit" ? "info" : "accent"}>
                {liveJob.status === "in_transit" ? "In transit" : "Accepted"}
              </Badge>
            </div>
            <div className="mt-3">
              <Progress value={liveJob.progress ?? 0} />
              <div className="tnum mt-2 flex items-center justify-between text-[11.5px] font-medium text-muted">
                <span>{liveJob.vehicle ?? "Vehicle to assign"}</span>
                <span className="font-bold text-ink">{formatINR(liveJob.payout)}</span>
              </div>
            </div>
            <Link
              to={`/transporter/jobs/${liveJob.id}`}
              className="mt-3.5 flex h-10 items-center justify-center gap-2 rounded-full bg-brand text-[13px] font-semibold text-brandInk shadow-lift transition active:scale-[0.98]"
            >
              Open job &amp; tracking <ChevronRight className="h-4 w-4" />
            </Link>
          </Card>
        </section>
      ) : null}

      <section>
        <SectionHeader title="Quick actions" />
        <div className="mt-3 grid grid-cols-3 gap-2">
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
        <SectionHeader
          title="New loads nearby"
          action={
            <Link
              to="/transporter/loads"
              className="text-[12px] font-semibold text-brand dark:text-mintStrong"
            >
              See all
            </Link>
          }
        />
        <div className="mt-3 flex flex-col gap-2.5">
          {openLoads.slice(0, 2).map((load) => (
            <Card key={load.id} className="p-3.5">
              <div className="flex items-center gap-3">
                <img
                  src={cropImage(load.crop)}
                  alt={load.crop}
                  className="h-11 w-11 shrink-0 rounded-2xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold">
                    {load.from} → {load.to}
                  </p>
                  <p className="tnum truncate text-[11.5px] text-muted">
                    {formatQty(load.qtyQuintal)} · {load.distanceKm} km ·{" "}
                    {shortDate(load.pickupDate)}
                  </p>
                </div>
                <p className="tnum shrink-0 text-[14px] font-bold">{compactINR(load.payout)}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader title="Earnings overview" action={<DemoTag label="Mock" />} />
        <Card className="mt-3">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                Last 6 months
              </p>
              <p className="tnum mt-1 text-[20px] font-bold leading-none">
                {formatINR(transporterEarnings.reduce((sum, point) => sum + point.value, 0))}
              </p>
            </div>
            <Badge tone="info">
              <Wallet className="h-3 w-3" /> Freight income
            </Badge>
          </div>
          <TrendArea
            data={transporterEarnings}
            gradientId="transporterEarnings"
            formatter={compactINR}
          />
        </Card>
      </section>

      <section>
        <SectionHeader title="Recent activity" />
        <Card className="mt-3 flex flex-col gap-4">
          {recentTrips.map((trip) => (
            <div key={trip.id} className="flex gap-3">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-snug">{trip.title}</p>
                <p className="mt-0.5 truncate text-[11.5px] text-muted">{trip.meta}</p>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-muted">{trip.time}</span>
            </div>
          ))}
        </Card>
      </section>
    </div>
  );
}
