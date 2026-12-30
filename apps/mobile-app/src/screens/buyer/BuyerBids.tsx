import { useMemo, useState } from "react";
import { ArrowRight, Gavel } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Progress,
  Segmented,
  type BadgeTone,
} from "../../components/ui";
import { cropImage, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type { BidStatus } from "../../types";

const bidMeta: Record<BidStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Awaiting seller", tone: "accent" },
  countered: { label: "Counter received", tone: "info" },
  accepted: { label: "Accepted", tone: "success" },
  declined: { label: "Declined", tone: "danger" },
};

type BidFilter = "all" | "pending" | "countered" | "accepted";

export function BuyerBids() {
  const navigate = useNavigate();
  const { bids, acceptCounter, updateBid, toast } = useStore();
  const [filter, setFilter] = useState<BidFilter>("all");
  const [rejecting, setRejecting] = useState<string | null>(null);

  const myBids = useMemo(() => bids.filter((bid) => bid.myBid), [bids]);
  const filtered = myBids.filter((bid) => filter === "all" || bid.status === filter);
  const countered = myBids.filter((bid) => bid.status === "countered").length;

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-[22px] font-bold tracking-tight">My bids</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          {countered > 0
            ? `${countered} counter-offer${countered === 1 ? "" : "s"} need your response`
            : "All caught up on seller responses"}
        </p>
      </div>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All", count: myBids.length },
          { value: "pending", label: "Pending" },
          { value: "countered", label: "Countered" },
          { value: "accepted", label: "Accepted" },
        ]}
      />

      {filtered.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<Gavel className="h-5 w-5" />}
            title="No bids in this view"
            body="Browse the marketplace and place a bid on a lot that fits your requirement."
            action={
              <Button size="sm" onClick={() => navigate("/buyer/market")}>
                Browse marketplace
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {filtered.map((bid) => {
            const meta = bidMeta[bid.status];
            const counter = bid.counterPrice ?? 0;
            return (
              <Card key={bid.id} className="p-4">
                <div className="flex items-center gap-3">
                  <img
                    src={cropImage(bid.crop)}
                    alt={bid.crop}
                    className="h-11 w-11 shrink-0 rounded-2xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold capitalize">
                      {bid.crop} · {bid.lotId}
                    </p>
                    <p className="tnum text-[11.5px] text-muted">
                      {formatQty(bid.qtyQuintal)} · {bid.time}
                    </p>
                  </div>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>

                <div className="mt-3 flex items-end justify-between">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      Your bid
                    </p>
                    <p className="tnum mt-1 text-[17px] font-bold leading-none">
                      {formatINR(bid.pricePerQuintal)}
                      <span className="text-[11.5px] font-medium text-muted">/qtl</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      Bid value
                    </p>
                    <p className="tnum mt-1 text-[13.5px] font-bold">
                      {formatINR(bid.qtyQuintal * bid.pricePerQuintal)}
                    </p>
                  </div>
                </div>

                {bid.status === "countered" ? (
                  <div className="mt-3.5 rounded-2xl border border-info/20 bg-info/10 p-3.5">
                    <p className="text-[12px] font-semibold text-info">
                      Seller countered at {formatINR(counter)}/qtl
                    </p>
                    <div className="tnum mt-1.5 flex items-center justify-between text-[11.5px] font-medium text-ink/80">
                      <span>
                        {formatQty(bid.qtyQuintal)} · {formatINR(counter * bid.qtyQuintal)}
                      </span>
                      <span className="text-info">
                        +{formatINR(counter - bid.pricePerQuintal)}/qtl
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                      <Button
                        size="sm"
                        onClick={() => {
                          acceptCounter(bid.id);
                          toast("Counter accepted · order created", "success");
                          navigate("/buyer/orders");
                        }}
                      >
                        Accept counter
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={rejecting === bid.id}
                        onClick={() => {
                          setRejecting(bid.id);
                          updateBid(bid.id, "declined");
                          toast("Bid withdrawn", "info");
                          setRejecting(null);
                        }}
                      >
                        Decline
                      </Button>
                    </div>
                  </div>
                ) : null}

                {bid.status === "accepted" ? (
                  <div className="mt-3.5">
                    <Progress value={100} />
                    <Button
                      size="sm"
                      variant="secondary"
                      full
                      className="mt-3"
                      onClick={() => navigate("/buyer/orders")}
                    >
                      View purchase order <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : null}

                {bid.status === "pending" ? (
                  <div className="mt-3.5 flex items-center justify-between gap-2">
                    <p className="text-[11.5px] text-muted">Waiting for the farmer to respond.</p>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        updateBid(bid.id, "declined");
                        toast("Bid withdrawn", "info");
                      }}
                    >
                      Withdraw
                    </Button>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
