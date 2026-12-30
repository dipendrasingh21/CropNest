"use client";

import { Clock, MapPin, Navigation, Truck } from "lucide-react";
import { ProgressBar, StatusBadge } from "@/components/kit/primitives";
import type { Driver, Transport, Vehicle } from "@/lib/data";
import { formatDate, num } from "@/lib/format";

const P0 = { x: 44, y: 122 };
const P1 = { x: 206, y: 18 };
const P2 = { x: 356, y: 74 };

function bezier(t: number) {
  const mt = 1 - t;
  return {
    x: mt * mt * P0.x + 2 * mt * t * P1.x + t * t * P2.x,
    y: mt * mt * P0.y + 2 * mt * t * P1.y + t * t * P2.y,
  };
}

function progressPath(t: number) {
  const q1 = { x: (1 - t) * P0.x + t * P1.x, y: (1 - t) * P0.y + t * P1.y };
  const end = bezier(t);
  return `M ${P0.x} ${P0.y} Q ${q1.x} ${q1.y} ${end.x} ${end.y}`;
}

const FULL_PATH = `M ${P0.x} ${P0.y} Q ${P1.x} ${P1.y} ${P2.x} ${P2.y}`;

export function RouteTracker({
  transport,
  vehicle,
  driver,
}: {
  transport: Transport;
  vehicle?: Vehicle;
  driver?: Driver;
}) {
  const t = Math.max(0.04, Math.min(0.98, transport.progress / 100));
  const position = bezier(t);
  const checkpoints = [
    {
      label: "Pickup",
      place: transport.pickup,
      hint:
        transport.status === "Assigned"
          ? "Awaiting driver acceptance"
          : formatDate(transport.pickupDate),
      done: transport.progress > 0,
    },
    {
      label: "In transit",
      place: transport.lastCheckpoint,
      hint: `${transport.progress}% of the route complete`,
      done: transport.progress >= 12,
    },
    {
      label: "Delivery",
      place: transport.delivery,
      hint: `ETA ${formatDate(transport.eta)}`,
      done: transport.progress >= 100,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl border border-border bg-brand-tint">
        <div
          className="absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "linear-gradient(to right, var(--grid) 1px, transparent 1px), linear-gradient(to bottom, var(--grid) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
          aria-hidden="true"
        />
        <div className="relative px-4 pt-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                Route overview · demonstration
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-foreground">
                {transport.pickup}
                <Navigation className="size-3.5 text-brand-ink" aria-hidden="true" />
                {transport.delivery}
              </p>
            </div>
            <StatusBadge status={transport.status} />
          </div>
        </div>
        <svg
          viewBox="0 0 400 170"
          className="relative block w-full"
          role="img"
          aria-label={`Route from ${transport.pickup} to ${transport.delivery}, ${transport.progress}% complete`}
        >
          <path
            d={FULL_PATH}
            fill="none"
            stroke="var(--route)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="1 9"
          />
          <path
            d={progressPath(t)}
            fill="none"
            stroke="var(--brand)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle
            cx={P0.x}
            cy={P0.y}
            r="7"
            fill="var(--card)"
            stroke="var(--primary)"
            strokeWidth="3"
          />
          <circle
            cx={P2.x}
            cy={P2.y}
            r="7"
            fill="var(--card)"
            stroke="var(--primary)"
            strokeWidth="3"
          />
          <text
            x={P0.x - 6}
            y={P0.y + 24}
            fontSize="10"
            fontWeight="600"
            fill="var(--sidebar-foreground)"
          >
            Pickup
          </text>
          <text
            x={P2.x - 24}
            y={P2.y + 25}
            fontSize="10"
            fontWeight="600"
            fill="var(--sidebar-foreground)"
          >
            Delivery
          </text>
          <g transform={`translate(${position.x - 16} ${position.y - 16})`}>
            <circle cx="16" cy="16" r="16" fill="var(--primary)" />
            <circle cx="16" cy="16" r="16" fill="none" stroke="var(--brand-soft)" strokeWidth="3" />
            <foreignObject x="6" y="6" width="20" height="20">
              <span className="flex size-5 items-center justify-center text-primary-foreground">
                <Truck className="size-3.5" aria-hidden="true" />
              </span>
            </foreignObject>
          </g>
        </svg>
        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card/80 px-4 py-3 text-xs text-muted-foreground">
          <span className="num inline-flex items-center gap-1.5">
            <MapPin className="size-3.5" aria-hidden="true" /> {num(transport.distanceKm)} km total
          </span>
          <span className="num inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden="true" /> ETA {formatDate(transport.eta)}
          </span>
          <span className="num font-semibold text-brand-ink">{transport.progress}% complete</span>
        </div>
      </div>

      <ProgressBar value={transport.progress} label="Delivery progress" />

      <ol className="space-y-3">
        {checkpoints.map((c, idx) => (
          <li key={c.label} className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                c.done ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
              }`}
            >
              {idx + 1}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-foreground">
                {c.label} <span className="font-normal text-muted-foreground">· {c.place}</span>
              </p>
              <p className="text-xs text-muted-foreground">{c.hint}</p>
            </div>
          </li>
        ))}
      </ol>

      {vehicle || driver ? (
        <dl className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-subtle p-3.5 text-[13px]">
          <div>
            <dt className="text-[11px] text-muted-foreground">Vehicle</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {vehicle ? `${vehicle.category} · ${vehicle.regNo}` : "Not assigned"}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-foreground">Driver</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {driver ? `${driver.name} · ${driver.phone}` : "Not assigned"}
            </dd>
          </div>
        </dl>
      ) : null}
    </div>
  );
}
