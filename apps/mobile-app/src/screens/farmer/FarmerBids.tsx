import { useMemo, useState } from "react";
import { Gavel, MapPin, MessageSquare } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Segmented,
  Sheet,
  TextInput,
  type BadgeTone,
} from "../../components/ui";
import { cropImage, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type { Bid, BidStatus } from "../../types";

const bidMeta: Record<BidStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "New bid", tone: "accent" },
  countered: { label: "Countered", tone: "info" },
  accepted: { label: "Accepted", tone: "success" },
  declined: { label: "Declined", tone: "danger" },
};

type BidFilter = "all" | "pending" | "accepted" | "declined";

export function FarmerBids() {
  const { bids, lots, updateBid, acceptReceivedBid, toast } = useStore();
  const [filter, setFilter] = useState<BidFilter>("all");
  const [countering, setCountering] = useState<Bid | null>(null);
  const [counterPrice, setCounterPrice] = useState("");
  const [error, setError] = useState("");

  const received = useMemo(
    () => bids.filter((bid) => lots.some((lot) => lot.id === bid.lotId && lot.mine)),
    [bids, lots],
  );

  const filtered = received.filter((bid) => filter === "all" || bid.status === filter);
  const pendingCount = received.filter((bid) => bid.status === "pending").length;

  const openCounter = (bid: Bid) => {
    const lot = lots.find((item) => item.id === bid.lotId);
    setCountering(bid);
    setCounterPrice(
      String(Math.max(bid.pricePerQuintal + 20, lot?.pricePerQuintal ?? bid.pricePerQuintal)),
    );
    setError("");
  };

  const submitCounter = () => {
    if (!countering) return;
    const price = Number(counterPrice);
    if (!Number.isFinite(price) || price <= countering.pricePerQuintal) {
      setError(`Counter must be above their bid of ${formatINR(countering.pricePerQuintal)}`);
      return;
    }
    updateBid(countering.id, "countered", price);
    toast(`Counter-offer of ${formatINR(price)}/qtl sent to ${countering.buyerOrg}`);
    setCountering(null);
  };

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-[22px] font-bold tracking-tight">Bids &amp; offers</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          {pendingCount} new {pendingCount === 1 ? "offer" : "offers"} waiting for your reply
        </p>
      </div>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All", count: received.length },
          { value: "pending", label: "New" },
          { value: "accepted", label: "Accepted" },
          { value: "declined", label: "Declined" },
        ]}
      />

      {filtered.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<Gavel className="h-5 w-5" />}
            title="No bids in this view"
            body="Accept, counter or decline offers from buyers to keep your lots moving."
            action={
              <Button size="sm" variant="secondary" onClick={() => setFilter("all")}>
                Show all bids
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {filtered.map((bid) => {
            const lot = lots.find((item) => item.id === bid.lotId);
            const meta = bidMeta[bid.status];
            const aboveAsk = lot ? bid.pricePerQuintal >= lot.pricePerQuintal : false;
            return (
              <Card key={bid.id} className="p-4">
                <div className="flex items-center gap-3">
                  <img
                    src={cropImage(bid.crop)}
                    alt={bid.crop}
                    className="h-12 w-12 shrink-0 rounded-2xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold">{bid.buyerOrg}</p>
                    <p className="truncate text-[11.5px] text-muted">
                      {bid.buyerName} · {bid.location}
                    </p>
                  </div>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>

                <div className="mt-3 flex items-end justify-between gap-3">
                  <div>
                    <p className="tnum text-[19px] font-bold leading-none">
                      {formatINR(bid.pricePerQuintal)}
                      <span className="text-[11.5px] font-medium text-muted">/qtl</span>
                    </p>
                    <p className="tnum mt-1.5 text-[11.5px] font-medium text-muted">
                      {formatQty(bid.qtyQuintal)} ·{" "}
                      {formatINR(bid.qtyQuintal * bid.pricePerQuintal)}
                    </p>
                  </div>
                  {lot ? (
                    <div className="text-right">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                        Your ask
                      </p>
                      <p className="tnum text-[12.5px] font-bold">
                        {formatINR(lot.pricePerQuintal)}/qtl
                      </p>
                      <Badge tone={aboveAsk ? "success" : "neutral"} className="mt-1">
                        {aboveAsk ? "Above ask" : "Below ask"}
                      </Badge>
                    </div>
                  ) : null}
                </div>

                {bid.message ? (
                  <p className="mt-3 flex gap-1.5 rounded-2xl bg-surface2 px-3 py-2.5 text-[12px] leading-relaxed text-muted">
                    <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{bid.message}</span>
                  </p>
                ) : null}

                {bid.counterPrice ? (
                  <p className="tnum mt-2.5 rounded-2xl bg-info/10 px-3 py-2 text-[12px] font-semibold text-info">
                    You countered at {formatINR(bid.counterPrice)}/qtl
                  </p>
                ) : null}

                {bid.status === "pending" ? (
                  <div className="mt-3.5 grid grid-cols-3 gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        acceptReceivedBid(bid.id);
                        toast(`Bid accepted · order created for ${bid.buyerOrg}`);
                      }}
                    >
                      Accept
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openCounter(bid)}>
                      Counter
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        updateBid(bid.id, "declined");
                        toast("Bid declined", "info");
                      }}
                    >
                      Decline
                    </Button>
                  </div>
                ) : null}

                <p className="mt-3 flex items-center justify-between text-[11px] font-medium text-muted">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />{" "}
                    {lot ? `${lot.village}, ${lot.district}` : "Lot removed"}
                  </span>
                  <span>{bid.time}</span>
                </p>
              </Card>
            );
          })}
        </div>
      )}

      <Sheet
        open={countering !== null}
        onClose={() => setCountering(null)}
        title="Send a counter-offer"
        subtitle={
          countering
            ? `${countering.buyerOrg} bid ${formatINR(countering.pricePerQuintal)}/qtl for ${formatQty(countering.qtyQuintal)}.`
            : undefined
        }
      >
        {countering ? (
          <div className="flex flex-col gap-3.5">
            <Field label="Your counter price (₹/qtl)" error={error}>
              <TextInput
                value={counterPrice}
                onChange={(event) => {
                  setCounterPrice(event.target.value);
                  setError("");
                }}
                inputMode="numeric"
                autoFocus
              />
            </Field>
            <div className="flex items-center justify-between rounded-2xl bg-surface2 px-3.5 py-3 text-[12px] font-medium text-muted">
              <span>New order value</span>
              <span className="tnum text-[15px] font-bold text-ink">
                {formatINR((Number(counterPrice) || 0) * countering.qtyQuintal)}
              </span>
            </div>
            <Button full size="lg" onClick={submitCounter}>
              Send counter-offer
            </Button>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
