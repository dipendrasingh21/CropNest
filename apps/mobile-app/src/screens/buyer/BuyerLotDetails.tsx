import { useState } from "react";
import {
  CalendarDays,
  Droplets,
  Heart,
  MapPin,
  MessageSquare,
  Package,
  ShieldCheck,
  Snowflake,
  Sprout,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { LotPassport } from "../../components/LotPassport";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  ScreenHeader,
  Sheet,
  TextArea,
  TextInput,
} from "../../components/ui";
import { cropImage, formatDate, formatINR, formatQty, gradeTone } from "../../lib/format";
import { useStore } from "../../store/store";

export function BuyerLotDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lots, savedLotIds, toggleSaved, placeBid, toast } = useStore();
  const lot = lots.find((item) => item.id === id);

  const [bidOpen, setBidOpen] = useState(false);
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<{ qty?: string; price?: string }>({});

  if (!lot) {
    return (
      <div>
        <ScreenHeader title="Lot not found" />
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title="This lot is no longer listed"
          body="It may have been sold or removed in a demo reset. Browse the marketplace for fresh lots."
          action={
            <Button size="sm" onClick={() => navigate("/buyer/market")}>
              Back to marketplace
            </Button>
          }
        />
      </div>
    );
  }

  const saved = savedLotIds.includes(lot.id);
  const totalValue = lot.qtyQuintal * lot.pricePerQuintal;
  const bidQty = Number(qty);
  const bidPrice = Number(price);

  const openBidSheet = () => {
    setQty(String(lot.qtyQuintal));
    setPrice(String(lot.pricePerQuintal));
    setMessage("");
    setErrors({});
    setBidOpen(true);
  };

  const submitBid = () => {
    const nextErrors: { qty?: string; price?: string } = {};
    if (!Number.isFinite(bidQty) || bidQty <= 0) nextErrors.qty = "Enter a quantity above 0 qtl";
    if (Number.isFinite(bidQty) && bidQty > lot.qtyQuintal)
      nextErrors.qty = `Only ${formatQty(lot.qtyQuintal)} is available in this lot`;
    if (!Number.isFinite(bidPrice) || bidPrice <= 0)
      nextErrors.price = "Enter your price per quintal";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    placeBid({
      lotId: lot.id,
      qtyQuintal: bidQty,
      pricePerQuintal: bidPrice,
      message: message.trim() || "Interested in this lot for our next requirement.",
    });
    toast(`Bid placed on ${lot.id} · awaiting farmer response`);
    setBidOpen(false);
  };

  return (
    <div>
      <ScreenHeader
        title={lot.id}
        subtitle={`${lot.crop} · ${lot.variety}`}
        action={
          <IconButton
            label={saved ? "Remove from saved lots" : "Save this lot"}
            onClick={() => {
              toggleSaved(lot.id);
              toast(saved ? "Removed from saved lots" : "Saved to your shortlist", "info");
            }}
          >
            <Heart className={`h-[18px] w-[18px] ${saved ? "fill-danger text-danger" : ""}`} />
          </IconButton>
        }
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
        <Badge tone={gradeTone[lot.grade]} className="absolute left-3 top-3">
          Grade {lot.grade}
        </Badge>
      </div>

      <Card className="mt-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Asking price
            </p>
            <p className="tnum mt-1 text-[24px] font-bold leading-none">
              {formatINR(lot.pricePerQuintal)}
              <span className="text-[12px] font-medium text-muted">/qtl</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Lot value
            </p>
            <p className="tnum mt-1 text-[16px] font-bold">{formatINR(totalValue)}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-line pt-4">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <Package className="h-3 w-3" /> Quantity
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{formatQty(lot.qtyQuintal)}</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <Droplets className="h-3 w-3" /> Moisture
            </p>
            <p className="tnum mt-1 text-[15px] font-bold">{lot.moisturePct}%</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <CalendarDays className="h-3 w-3" /> Harvested
            </p>
            <p className="mt-1 text-[15px] font-bold">{formatDate(lot.harvestDate)}</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <Snowflake className="h-3 w-3" /> Storage
            </p>
            <p className="mt-1 truncate text-[15px] font-bold">{lot.storageName ?? "Farm gate"}</p>
          </div>
        </div>
      </Card>

      <LotPassport
        lot={lot}
        onCopy={() => {
          if (navigator.clipboard) void navigator.clipboard.writeText(lot.id);
          toast("Passport ID copied (demo)", "info");
        }}
      />

      <Card className="mt-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-brand dark:text-brandInk">
            <Sprout className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-bold">{lot.ownerName}</p>
            <p className="truncate text-[11.5px] text-muted">
              {lot.ownerType === "fpo" ? "Farmer Producer Company" : "Farmer"} · {lot.village},{" "}
              {lot.district}
            </p>
          </div>
          <Badge tone={lot.verified ? "success" : "warning"}>
            <ShieldCheck className="h-3 w-3" /> {lot.verified ? "Verified" : "Pending"}
          </Badge>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => toast(`Message sent to ${lot.ownerName} (demo)`, "info")}
          >
            <MessageSquare className="h-4 w-4" /> Message
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => toast(`Sample request sent for ${lot.id} (demo)`, "info")}
          >
            Request sample
          </Button>
        </div>
      </Card>

      <div className="mt-4 flex flex-col gap-2.5">
        <Button full size="lg" onClick={openBidSheet}>
          Place a bid
        </Button>
        <Button
          full
          variant="outline"
          onClick={() => {
            toggleSaved(lot.id);
            toast(saved ? "Removed from saved lots" : "Saved to your shortlist", "info");
          }}
        >
          <Heart className={`h-4 w-4 ${saved ? "fill-danger text-danger" : ""}`} />
          {saved ? "Saved to shortlist" : "Save to shortlist"}
        </Button>
      </div>
      <p className="mt-2.5 text-center text-[11px] text-muted">
        Bids, payments and logistics are simulated in this demo build.
      </p>

      <Sheet
        open={bidOpen}
        onClose={() => setBidOpen(false)}
        title={`Bid on ${lot.id}`}
        subtitle={`${lot.crop} · ${lot.variety} from ${lot.ownerName}, ${lot.village}`}
      >
        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity (qtl)" hint={`max ${lot.qtyQuintal}`} error={errors.qty}>
              <TextInput
                value={qty}
                onChange={(event) => {
                  setQty(event.target.value);
                  setErrors((current) => ({ ...current, qty: undefined }));
                }}
                inputMode="numeric"
              />
            </Field>
            <Field label="Your price (₹/qtl)" error={errors.price}>
              <TextInput
                value={price}
                onChange={(event) => {
                  setPrice(event.target.value);
                  setErrors((current) => ({ ...current, price: undefined }));
                }}
                inputMode="numeric"
              />
            </Field>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-surface2 px-3.5 py-3">
            <span className="text-[12px] font-medium text-muted">Bid value</span>
            <span className="tnum text-[17px] font-bold">
              {formatINR(
                (Number.isFinite(bidQty) ? bidQty : 0) * (Number.isFinite(bidPrice) ? bidPrice : 0),
              )}
            </span>
          </div>

          <Field label="Message to seller" hint="Optional">
            <TextArea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Delivery window, payment terms, lot pickup…"
            />
          </Field>

          <Button full size="lg" onClick={submitBid}>
            Send bid
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
