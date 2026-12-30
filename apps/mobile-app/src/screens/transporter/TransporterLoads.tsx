import { useMemo, useState } from "react";
import { ArrowRight, Boxes, CalendarDays, MapPin, Weight } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Segmented,
  Sheet,
  TextInput,
} from "../../components/ui";
import { compactINR, cropImage, formatINR, formatQty, shortDate } from "../../lib/format";
import { useStore } from "../../store/store";
import type { TransportLoad } from "../../types";

type LoadFilter = "all" | "open" | "quoted";

export function TransporterLoads() {
  const { loads, sendQuote, toast } = useStore();
  const [filter, setFilter] = useState<LoadFilter>("all");
  const [quoting, setQuoting] = useState<TransportLoad | null>(null);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  const available = useMemo(
    () => loads.filter((load) => load.status === "open" || load.status === "quoted"),
    [loads],
  );
  const filtered = available.filter((load) => filter === "all" || load.status === filter);

  const openQuote = (load: TransportLoad) => {
    setQuoting(load);
    setAmount(String(load.payout));
    setError("");
  };

  const submitQuote = () => {
    if (!quoting) return;
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a freight amount above ₹0");
      return;
    }
    sendQuote(quoting.id, value);
    toast(`Quote of ${formatINR(value)} sent for ${quoting.id}`);
    setQuoting(null);
  };

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-[22px] font-bold tracking-tight">Available loads</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          {available.length} open loads around Mathura &amp; Agra
        </p>
      </div>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All", count: available.length },
          { value: "open", label: "Open" },
          { value: "quoted", label: "Quoted" },
        ]}
      />

      {filtered.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<Boxes className="h-5 w-5" />}
            title="No loads in this view"
            body="Switch the filter or check the jobs tab for trips you've already quoted on."
            action={
              <Button size="sm" variant="secondary" onClick={() => setFilter("all")}>
                Show all loads
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {filtered.map((load) => (
            <Card key={load.id} className="p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {load.id}
                </span>
                <Badge tone={load.status === "quoted" ? "info" : "accent"}>
                  {load.status === "quoted" ? `Quote ${compactINR(load.quote ?? 0)}` : "Open"}
                </Badge>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <img
                  src={cropImage(load.crop)}
                  alt={load.crop}
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[13px] font-bold">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-brand dark:text-mintStrong" />
                    <span className="truncate">{load.from}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[13px] font-bold">
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="truncate">{load.to}</span>
                  </p>
                  <p className="tnum mt-1.5 flex items-center gap-3 text-[11.5px] font-medium text-muted">
                    <span className="flex items-center gap-1">
                      <Weight className="h-3 w-3" /> {formatQty(load.qtyQuintal)}
                    </span>
                    <span>{load.distanceKm} km</span>
                  </p>
                </div>
              </div>

              <div className="mt-3.5 flex items-center justify-between rounded-2xl bg-surface2 px-3.5 py-3">
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                    Payout
                  </p>
                  <p className="tnum text-[16px] font-bold leading-tight">
                    {formatINR(load.payout)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="flex items-center justify-end gap-1 text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                    <CalendarDays className="h-3 w-3" /> Pickup
                  </p>
                  <p className="text-[13px] font-bold">{shortDate(load.pickupDate)}</p>
                </div>
              </div>

              <Button
                full
                size="sm"
                className="mt-3.5"
                variant={load.status === "quoted" ? "outline" : "primary"}
                onClick={() => openQuote(load)}
              >
                {load.status === "quoted" ? "Revise quote" : "Submit transport quote"}
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Sheet
        open={quoting !== null}
        onClose={() => setQuoting(null)}
        title="Submit transport quote"
        subtitle={
          quoting
            ? `${quoting.from} → ${quoting.to} · ${formatQty(quoting.qtyQuintal)} · ${quoting.distanceKm} km`
            : undefined
        }
      >
        {quoting ? (
          <div className="flex flex-col gap-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-surface2 p-3">
                <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                  Shipper payout
                </p>
                <p className="tnum mt-1 text-[15px] font-bold">{formatINR(quoting.payout)}</p>
              </div>
              <div className="rounded-2xl bg-surface2 p-3">
                <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                  Pickup date
                </p>
                <p className="mt-1 text-[15px] font-bold">{shortDate(quoting.pickupDate)}</p>
              </div>
            </div>
            <Field label="Your quote (₹)" hint="Freight + loading" error={error}>
              <TextInput
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setError("");
                }}
                inputMode="numeric"
                autoFocus
              />
            </Field>
            <p className="text-[11.5px] leading-relaxed text-muted">
              Quotes are simulated. The shipper sees your offer in their transport requests and can
              accept it to create a job.
            </p>
            <Button full size="lg" onClick={submitQuote}>
              Send quote
            </Button>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
