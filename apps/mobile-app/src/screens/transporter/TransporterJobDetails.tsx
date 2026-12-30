import { motion } from "framer-motion";
import { BadgeCheck, Clock, MapPin, Package, Route, Share2, Truck } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Progress,
  ScreenHeader,
  type BadgeTone,
} from "../../components/ui";
import { cropImage, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type { LoadStatus } from "../../types";

const statusMeta: Record<LoadStatus, { label: string; tone: BadgeTone }> = {
  open: { label: "Open", tone: "neutral" },
  quoted: { label: "Quote sent", tone: "info" },
  accepted: { label: "Accepted", tone: "accent" },
  in_transit: { label: "In transit", tone: "info" },
  delivered: { label: "Delivered", tone: "success" },
};

function RouteTrack({ from, to, progress }: { from: string; to: string; progress: number }) {
  const pct = Math.min(100, Math.max(4, progress));
  return (
    <div>
      <div className="relative mt-1 h-10">
        <div className="absolute left-4 right-4 top-1/2 h-1 -translate-y-1/2 rounded-full bg-mint" />
        <motion.div
          className="absolute left-4 top-1/2 h-1 -translate-y-1/2 rounded-full bg-brand"
          initial={{ width: 0 }}
          animate={{ width: `calc((100% - 48px) * ${pct / 100})` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
        <motion.span
          className="absolute top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-accent text-onAccent shadow-lift"
          initial={{ left: "32px" }}
          animate={{ left: `calc(32px + (100% - 100px) * ${pct / 100})` }}
          transition={{ type: "spring", damping: 22, stiffness: 140 }}
        >
          <Truck className="h-4 w-4" strokeWidth={2.2} />
        </motion.span>
        <span className="absolute left-0 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-brand text-brandInk ring-2 ring-surface">
          <Package className="h-4 w-4" strokeWidth={2} />
        </span>
        <span className="absolute right-0 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-mint text-brand ring-2 ring-surface dark:text-brandInk">
          <MapPin className="h-4 w-4" strokeWidth={2} />
        </span>
      </div>
      <div className="mt-1 flex justify-between gap-3 text-[11.5px] font-medium text-muted">
        <span className="max-w-[46%] truncate">{from}</span>
        <span className="max-w-[46%] truncate text-right">{to}</span>
      </div>
    </div>
  );
}

export function TransporterJobDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { loads, advanceLoad, toast } = useStore();
  const load = loads.find((item) => item.id === id);

  if (!load || load.status === "open") {
    return (
      <div>
        <ScreenHeader title="Job not found" />
        <EmptyState
          icon={<Route className="h-5 w-5" />}
          title="This job isn't active"
          body="It may not have been accepted yet, or demo data was reset. Check your jobs list."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/jobs")}>
              View my jobs
            </Button>
          }
        />
      </div>
    );
  }

  const meta = statusMeta[load.status];
  const progress = load.progress ?? 0;
  const milestones = load.milestones ?? [];
  const payout = load.quote ?? load.payout;

  return (
    <div>
      <ScreenHeader
        title={load.id}
        subtitle={`${load.from} → ${load.to}`}
        action={<Badge tone={meta.tone}>{meta.label}</Badge>}
      />

      <div className="relative overflow-hidden rounded-card bg-brand p-4 text-brandInk shadow-lift">
        <div className="grain pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brandInk/70">
            Shipment tracking
          </p>
          <span className="rounded-full bg-brandInk/15 px-2.5 py-1 text-[10.5px] font-semibold">
            Simulated · no live GPS
          </span>
        </div>
        <div className="relative mt-3 rounded-2xl bg-brandInk/10 p-3.5">
          <RouteTrack from={load.from} to={load.to} progress={progress} />
          <div className="tnum mt-3 flex items-center justify-between text-[11.5px] font-medium text-brandInk/85">
            <span>{load.distanceKm} km route</span>
            <span className="font-bold text-brandInk">{progress}% complete</span>
          </div>
        </div>
        <div className="relative mt-3 flex items-center gap-3">
          <img
            src={cropImage(load.crop)}
            alt={load.crop}
            className="h-11 w-11 shrink-0 rounded-2xl object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-bold capitalize">
              {load.crop} · {formatQty(load.qtyQuintal)}
            </p>
            <p className="truncate text-[11.5px] text-brandInk/80">
              {load.vehicle ?? "Vehicle to assign"} · Payout {formatINR(payout)}
            </p>
          </div>
        </div>
      </div>

      <Card className="mt-3">
        <h2 className="text-[14px] font-bold">Milestones</h2>
        {milestones.length === 0 ? (
          <p className="mt-2 text-[12.5px] text-muted">
            Confirm pickup to start the trip timeline.
          </p>
        ) : (
          <ol className="mt-4 flex flex-col gap-4">
            {milestones.map((milestone, index) => (
              <li key={milestone.label} className="relative flex gap-3">
                {index < milestones.length - 1 ? (
                  <span
                    className={`absolute left-[11px] top-6 h-[calc(100%+0.35rem)] w-px ${
                      milestone.done ? "bg-brand/35" : "bg-line"
                    }`}
                  />
                ) : null}
                <span
                  className={`relative z-10 mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-bold ${
                    milestone.done
                      ? "bg-brand text-brandInk"
                      : "border border-line bg-surface2 text-muted"
                  }`}
                >
                  {milestone.done ? <BadgeCheck className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-[13px] font-semibold ${milestone.done ? "text-ink" : "text-muted"}`}
                  >
                    {milestone.label}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted">
                    <Clock className="h-3 w-3 shrink-0" /> {milestone.time}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <div className="mt-4 flex flex-col gap-2.5">
        {load.status === "accepted" ? (
          <Button
            full
            size="lg"
            onClick={() => {
              advanceLoad(load.id);
              toast("Pickup confirmed · trip started (simulated)");
            }}
          >
            <Truck className="h-4 w-4" /> Confirm pickup &amp; start trip
          </Button>
        ) : null}
        {load.status === "in_transit" ? (
          <>
            <Button
              full
              size="lg"
              onClick={() => {
                advanceLoad(load.id);
                toast("Delivery confirmed · POD uploaded (simulated)");
              }}
            >
              <BadgeCheck className="h-4 w-4" /> Confirm delivery
            </Button>
            <Button
              full
              variant="outline"
              onClick={() => toast("ETA shared with shipper (demo)", "info")}
            >
              <Share2 className="h-4 w-4" /> Share live ETA (demo)
            </Button>
          </>
        ) : null}
        {load.status === "delivered" ? (
          <>
            <div className="flex items-center gap-2.5 rounded-2xl bg-success/10 px-3.5 py-3 text-success">
              <BadgeCheck className="h-4 w-4 shrink-0" />
              <p className="text-[12px] font-semibold">
                Delivered · payout {formatINR(payout)} released (simulated)
              </p>
            </div>
            <Button
              full
              variant="outline"
              onClick={() => toast("Proof of delivery PDF is simulated in this demo", "info")}
            >
              Download proof of delivery
            </Button>
          </>
        ) : null}
      </div>

      <Card className="mt-3">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-medium text-muted">Trip progress</span>
          <span className="tnum text-[12px] font-bold">{progress}%</span>
        </div>
        <div className="mt-2">
          <Progress value={progress} />
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">
          Pickup scheduled {load.pickupDate.split("-").reverse().join("/")} · tracking on this
          screen is a frontend simulation for the demo.
        </p>
      </Card>
    </div>
  );
}
