import { useMemo, useState } from "react";
import { Route } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  Badge,
  Button,
  EmptyState,
  Progress,
  Segmented,
  type BadgeTone,
} from "../../components/ui";
import { cropImage, formatINR, formatQty, shortDate } from "../../lib/format";
import { useStore } from "../../store/store";
import type { LoadStatus } from "../../types";

const statusMeta: Partial<Record<LoadStatus, { label: string; tone: BadgeTone }>> = {
  accepted: { label: "Accepted", tone: "accent" },
  in_transit: { label: "In transit", tone: "info" },
  delivered: { label: "Delivered", tone: "success" },
};

type JobFilter = "active" | "delivered" | "all";

export function TransporterJobs() {
  const navigate = useNavigate();
  const { loads } = useStore();
  const [filter, setFilter] = useState<JobFilter>("all");

  const jobs = useMemo(
    () => loads.filter((load) => ["accepted", "in_transit", "delivered"].includes(load.status)),
    [loads],
  );

  const filtered = jobs.filter((job) => {
    if (filter === "active") return job.status !== "delivered";
    if (filter === "delivered") return job.status === "delivered";
    return true;
  });

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-[22px] font-bold tracking-tight">My transport jobs</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Accepted quotes, pickups and simulated delivery tracking
        </p>
      </div>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All", count: jobs.length },
          { value: "active", label: "Active" },
          { value: "delivered", label: "Completed" },
        ]}
      />

      {filtered.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<Route className="h-5 w-5" />}
            title="No jobs here yet"
            body="Quote on an open load and once the shipper accepts, your job and tracking appear here."
            action={
              filter !== "all" ? (
                <Button size="sm" variant="secondary" onClick={() => setFilter("all")}>
                  Show all jobs
                </Button>
              ) : (
                <Button size="sm" onClick={() => navigate("/transporter/loads")}>
                  Browse open loads
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {filtered.map((job) => {
            const meta = statusMeta[job.status] ?? {
              label: job.status,
              tone: "neutral" as BadgeTone,
            };
            return (
              <Link
                key={job.id}
                to={`/transporter/jobs/${job.id}`}
                className="block rounded-card border border-line/70 bg-surface p-4 shadow-card transition active:scale-[0.99]"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={cropImage(job.crop)}
                    alt={job.crop}
                    className="h-12 w-12 shrink-0 rounded-2xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold">
                      {job.from} → {job.to}
                    </p>
                    <p className="tnum truncate text-[11.5px] text-muted">
                      {job.id} · {formatQty(job.qtyQuintal)} · {shortDate(job.pickupDate)}
                    </p>
                  </div>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>
                <div className="mt-3">
                  <Progress value={job.progress ?? 0} />
                  <div className="tnum mt-2 flex items-center justify-between text-[11.5px] font-medium text-muted">
                    <span>{job.vehicle ?? "Vehicle to assign"}</span>
                    <span className="font-bold text-ink">{formatINR(job.quote ?? job.payout)}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
