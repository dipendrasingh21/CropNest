import { ArrowUpRight, Snowflake, Thermometer, Wind } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Badge, Card, DemoTag, Progress, SectionHeader, StatTile } from "../../components/ui";
import { storageReadings } from "../../data/mock";
import { compactINR, cropImage, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";

const bookingFeed = [
  {
    id: "BF1",
    title: "Suresh Kumar requested 260 qtl potato",
    meta: "Mathura Cold Chain Hub · 2 months",
    time: "4 h ago",
  },
  {
    id: "BF2",
    title: "Ramesh Yadav checked in 420 qtl potato",
    meta: "Chamber 1 · LOT-1033",
    time: "1 d ago",
  },
  {
    id: "BF3",
    title: "Mathura Kisan FPO requested 120 qtl wheat",
    meta: "Brahmand Agro Warehouse",
    time: "6 h ago",
  },
  {
    id: "BF4",
    title: "Chamber 2 sensor reading normal",
    meta: "2.4°C · 91% humidity",
    time: "30 min ago",
  },
];

export function StorageHome() {
  const navigate = useNavigate();
  const { bookings, facilities } = useStore();

  const myFacilities = facilities.filter((facility) => facility.mine);
  const totalCapacity = myFacilities.reduce((sum, facility) => sum + facility.totalQuintal, 0);
  const availableCapacity = myFacilities.reduce(
    (sum, facility) => sum + facility.availableQuintal,
    0,
  );
  const occupied = totalCapacity - availableCapacity;
  const occupancyPct = Math.round((occupied / totalCapacity) * 100);
  const pendingRequests = bookings.filter((item) => item.status === "pending");
  const activeBookings = bookings.filter((item) => item.status === "active");
  const bookedValue = activeBookings.reduce((sum, item) => sum + item.amount, 0);

  const quickActions = [
    { label: "Bookings", onClick: () => navigate("/storage/bookings") },
    { label: "Inventory", onClick: () => navigate("/storage/inventory") },
    { label: "Facilities", onClick: () => navigate("/storage/facilities") },
  ];

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-card bg-brand p-5 text-brandInk shadow-lift">
        <div className="grain pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-brandInk/70">
              Chamber occupancy · demo
            </p>
            <p className="tnum mt-2 text-[34px] font-bold leading-none tracking-tight">
              {occupancyPct}%
            </p>
            <p className="tnum mt-2 text-[12.5px] text-brandInk/80">
              {formatQty(occupied)} used of {formatQty(totalCapacity)}
            </p>
          </div>
          <span className="hero-chip">
            <ArrowUpRight className="h-3 w-3" /> +6% MoM
          </span>
        </div>
        <div className="relative mt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-brandInk/15">
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{ width: `${occupancyPct}%` }}
            />
          </div>
        </div>
        <div className="relative mt-3.5 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-brandInk/10 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brandInk/70">
              Free capacity
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{formatQty(availableCapacity)}</p>
          </div>
          <div className="rounded-2xl bg-brandInk/10 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brandInk/70">
              Pending requests
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{pendingRequests.length}</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile
          label="Facilities"
          value={String(myFacilities.length)}
          hint="Under your management"
        />
        <StatTile
          label="Active bookings"
          value={String(activeBookings.length)}
          hint="Produce in chambers"
          tone="success"
        />
        <StatTile
          label="Booked value"
          value={compactINR(bookedValue)}
          hint="Mock invoices"
          tone="accent"
        />
        <StatTile
          label="Available qtl"
          value={availableCapacity.toLocaleString("en-IN")}
          hint="Ready to sell"
          tone="info"
        />
      </section>

      <section>
        <SectionHeader title="Quick actions" />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {quickActions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="rounded-2xl border border-line/70 bg-surface px-2 py-3 text-[11.5px] font-semibold shadow-card transition active:scale-95"
            >
              {action.label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader
          title="Pending requests"
          action={
            <Link
              to="/storage/bookings"
              className="text-[12px] font-semibold text-brand dark:text-mintStrong"
            >
              Review all
            </Link>
          }
        />
        {pendingRequests.length === 0 ? (
          <Card className="mt-3">
            <p className="text-[12.5px] text-muted">
              No pending booking requests right now. New farmer requests will appear here.
            </p>
          </Card>
        ) : (
          <div className="mt-3 flex flex-col gap-2.5">
            {pendingRequests.slice(0, 2).map((request) => (
              <Card key={request.id} className="p-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src={cropImage(request.crop)}
                    alt={request.crop}
                    className="h-11 w-11 shrink-0 rounded-2xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold capitalize">
                      {request.crop} · {formatQty(request.qtyQuintal)}
                    </p>
                    <p className="truncate text-[11.5px] text-muted">
                      {request.requestedBy} · {request.facilityName}
                    </p>
                  </div>
                  <p className="tnum shrink-0 text-[13px] font-bold">{formatINR(request.amount)}</p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionHeader title="Storage monitoring" action={<DemoTag label="Mock sensors" />} />
        <Card className="mt-3 flex flex-col gap-3.5">
          {storageReadings.map((reading) => {
            const inRange = reading.tempC <= 4.5 || reading.chamber.includes("Ambient");
            return (
              <div key={reading.id} className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-mint text-brand dark:text-brandInk">
                  {reading.chamber.includes("Ambient") ? (
                    <Wind className="h-4 w-4" />
                  ) : (
                    <Snowflake className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold">{reading.chamber}</p>
                  <p className="tnum truncate text-[11.5px] text-muted">Target {reading.target}</p>
                </div>
                <div className="text-right">
                  <p className="tnum flex items-center justify-end gap-1 text-[13px] font-bold">
                    <Thermometer className="h-3.5 w-3.5" /> {reading.tempC}°C
                  </p>
                  <p className="tnum text-[11px] text-muted">{reading.humidity}% RH</p>
                </div>
                <Badge tone={inRange ? "success" : "warning"}>{inRange ? "OK" : "Check"}</Badge>
              </div>
            );
          })}
        </Card>
      </section>

      <section>
        <SectionHeader title="Utilisation by facility" />
        <Card className="mt-3 flex flex-col gap-4">
          {myFacilities.map((facility) => {
            const used = Math.round(
              ((facility.totalQuintal - facility.availableQuintal) / facility.totalQuintal) * 100,
            );
            return (
              <div key={facility.id}>
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[13px] font-bold">{facility.name}</p>
                  <span className="tnum text-[12px] font-bold">{used}%</span>
                </div>
                <div className="mt-1.5">
                  <Progress value={used} />
                </div>
                <p className="tnum mt-1.5 text-[11.5px] text-muted">
                  {formatQty(facility.totalQuintal - facility.availableQuintal)} /{" "}
                  {formatQty(facility.totalQuintal)}
                </p>
              </div>
            );
          })}
        </Card>
      </section>

      <section>
        <SectionHeader title="Recent booking activity" />
        <Card className="mt-3 flex flex-col gap-4">
          {bookingFeed.map((item) => (
            <div key={item.id} className="flex gap-3">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-snug">{item.title}</p>
                <p className="mt-0.5 truncate text-[11.5px] text-muted">{item.meta}</p>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-muted">{item.time}</span>
            </div>
          ))}
        </Card>
      </section>
    </div>
  );
}
