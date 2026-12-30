import {
  CalendarDays,
  Droplets,
  Gavel,
  MapPin,
  Package,
  Share2,
  Snowflake,
  Wallet,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { LotPassport } from "../../components/LotPassport";
import { Badge, Button, Card, EmptyState, Progress, ScreenHeader } from "../../components/ui";
import { cropImage, formatDate, formatINR, formatQty, gradeTone } from "../../lib/format";
import { useStore } from "../../store/store";

export function FarmerLotDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lots, bids, setLotStatus, toast } = useStore();
  const lot = lots.find((item) => item.id === id);

  if (!lot) {
    return (
      <div>
        <ScreenHeader title="Lot not found" />
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title="This lot is missing"
          body="Demo data may have been reset. Head back to your lots to continue."
          action={
            <Button size="sm" onClick={() => navigate("/farmer/lots")}>
              View lots
            </Button>
          }
        />
      </div>
    );
  }

  const lotBids = bids.filter((bid) => bid.lotId === lot.id && !bid.myBid);
  const value = lot.qtyQuintal * lot.pricePerQuintal;

  return (
    <div>
      <ScreenHeader
        title={lot.id}
        subtitle={`${lot.crop} · ${lot.variety}`}
        action={<Badge tone={gradeTone[lot.grade]}>Grade {lot.grade}</Badge>}
      />

      <div className="relative overflow-hidden rounded-card shadow-card">
        <img
          src={cropImage(lot.crop)}
          alt={`${lot.variety} ${lot.crop}`}
          className="h-44 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent" />
        <div className="absolute inset-x-4 bottom-3 text-white">
          <p className="text-[17px] font-bold capitalize">
            {lot.crop} · {lot.variety}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[12px] text-white/85">
            <MapPin className="h-3 w-3" /> {lot.village}, {lot.district}
          </p>
        </div>
        <Badge
          tone={lot.verified ? "success" : "warning"}
          className="absolute left-3 top-3 bg-surface/95"
        >
          {lot.verified ? "Verified lot" : "Verification pending"}
        </Badge>
      </div>

      {lot.status === "in_storage" ? (
        <div className="mt-3 flex items-center gap-2.5 rounded-2xl bg-info/10 px-3.5 py-3 text-info">
          <Snowflake className="h-4 w-4 shrink-0" />
          <p className="text-[12px] font-semibold">
            Stored at {lot.storageName} · {formatQty(lot.qtyQuintal)}
          </p>
        </div>
      ) : null}

      <LotPassport
        lot={lot}
        onCopy={() => {
          if (navigator.clipboard) void navigator.clipboard.writeText(lot.id);
          toast("Passport ID copied (demo)", "info");
        }}
      />

      <Card className="mt-3">
        <h2 className="text-[14px] font-bold">Lot quality &amp; value</h2>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <Droplets className="h-3 w-3" /> Moisture
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{lot.moisturePct}%</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <Package className="h-3 w-3" /> Quantity
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{formatQty(lot.qtyQuintal)}</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <CalendarDays className="h-3 w-3" /> Harvested
            </p>
            <p className="mt-1 text-[15px] font-bold">{formatDate(lot.harvestDate)}</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <Wallet className="h-3 w-3" /> Total value
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{formatINR(value)}</p>
          </div>
        </div>
        <div className="mt-4 border-t border-line pt-3">
          <div className="flex items-center justify-between text-[12px] font-medium text-muted">
            <span>Asking price</span>
            <span className="tnum text-[13px] font-bold text-ink">
              {formatINR(lot.pricePerQuintal)}/qtl
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[12px] font-medium text-muted">
            <span>Crop MSP (demo)</span>
            <span className="tnum text-[13px] font-bold text-ink">
              {formatINR(Math.round(lot.pricePerQuintal * 0.96))}/qtl
            </span>
          </div>
        </div>
      </Card>

      <Card className="mt-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-bold">Bids on this lot</h2>
          <Badge tone={lotBids.length > 0 ? "accent" : "neutral"}>
            {lotBids.length} {lotBids.length === 1 ? "bid" : "bids"}
          </Badge>
        </div>
        {lotBids.length === 0 ? (
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
            No bids yet. Share the lot passport with buyers or list it in the marketplace.
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            {lotBids.slice(0, 3).map((bid) => (
              <div key={bid.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold">{bid.buyerOrg}</p>
                  <p className="tnum text-[11.5px] text-muted">
                    {formatQty(bid.qtyQuintal)} · {formatINR(bid.pricePerQuintal)}/qtl
                  </p>
                </div>
                <Badge
                  tone={
                    bid.status === "accepted"
                      ? "success"
                      : bid.status === "declined"
                        ? "danger"
                        : bid.status === "countered"
                          ? "info"
                          : "accent"
                  }
                >
                  {bid.status}
                </Badge>
              </div>
            ))}
            <Button size="sm" variant="outline" full onClick={() => navigate("/farmer/bids")}>
              <Gavel className="h-4 w-4" /> Review all bids
            </Button>
          </div>
        )}
      </Card>

      <Card className="mt-3">
        <h2 className="text-[14px] font-bold">Lot readiness</h2>
        <div className="mt-3">
          <Progress
            value={
              lot.status === "listed"
                ? 100
                : lot.status === "in_storage"
                  ? 65
                  : lot.status === "sold"
                    ? 100
                    : 35
            }
          />
          <p className="mt-2 text-[11.5px] font-medium text-muted">
            {lot.status === "ready" && "Cleaned, weighed and ready to move."}
            {lot.status === "in_storage" && "Safe in storage — list any time to reach buyers."}
            {lot.status === "listed" && "Live in the buyer marketplace."}
            {lot.status === "sold" && "Sold — check orders for payment status."}
          </p>
        </div>
      </Card>

      <div className="mt-4 flex flex-col gap-2.5">
        {lot.status === "ready" ? (
          <>
            <Button full size="lg" onClick={() => navigate("/farmer/storage")}>
              <Snowflake className="h-4 w-4" /> Find storage nearby
            </Button>
            <Button
              full
              variant="outline"
              onClick={() => {
                setLotStatus(lot.id, "listed");
                toast(`${lot.id} is now listed in the marketplace`);
              }}
            >
              <Share2 className="h-4 w-4" /> List for sale
            </Button>
          </>
        ) : null}
        {lot.status === "in_storage" ? (
          <>
            <Button
              full
              size="lg"
              onClick={() => {
                setLotStatus(lot.id, "listed");
                toast(`${lot.id} is now listed in the marketplace`);
              }}
            >
              <Share2 className="h-4 w-4" /> List for sale
            </Button>
            <Button full variant="outline" onClick={() => navigate("/farmer/storage")}>
              <Snowflake className="h-4 w-4" /> Storage &amp; bookings
            </Button>
          </>
        ) : null}
        {lot.status === "listed" ? (
          <>
            <Button
              full
              size="lg"
              onClick={() => toast(`Passport link shared with 12 matching buyers (demo)`)}
            >
              <Share2 className="h-4 w-4" /> Share with buyers
            </Button>
            <Button
              full
              variant="outline"
              onClick={() => {
                setLotStatus(lot.id, "ready");
                toast(`${lot.id} removed from the marketplace`, "info");
              }}
            >
              Unlist lot
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
