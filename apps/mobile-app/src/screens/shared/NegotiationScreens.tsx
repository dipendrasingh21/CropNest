import { CheckCircle2, Handshake, Send, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
import { crops } from "../../data/mock";
import { formatINR, formatQty, gradeTone } from "../../lib/format";
import { useStore } from "../../store/store";
import type { Bid, BidMessage, BidStatus } from "../../types";
import { DetailSection, InfoGrid } from "./Detail";
import { Page } from "./Page";

type ViewerRole = "farmer" | "buyer" | "fpo";

const bidTone: Record<BidStatus, "warning" | "accent" | "success" | "danger"> = {
  pending: "warning",
  countered: "accent",
  accepted: "success",
  declined: "danger",
};

const bidLabel: Record<BidStatus, string> = {
  pending: "Awaiting response",
  countered: "Countered",
  accepted: "Accepted",
  declined: "Declined",
};

function threadFor(bid: Bid, viewer: ViewerRole): BidMessage[] {
  if (bid.thread && bid.thread.length > 0) return bid.thread;
  const viewerIsBuyer = viewer === "buyer";
  const messages: BidMessage[] = [
    {
      from: viewerIsBuyer ? "me" : "them",
      text: bid.message || "Interested in this lot.",
      price: bid.pricePerQuintal,
      time: bid.time,
    },
  ];
  if (bid.counterPrice) {
    messages.push({
      from: viewerIsBuyer ? "them" : "me",
      text: "Counter-offer sent",
      price: bid.counterPrice,
      time: "Counter-offer",
    });
  }
  if (bid.status === "accepted") {
    messages.push({
      from: viewerIsBuyer ? "them" : "me",
      text: "Offer accepted — order created.",
      time: "Accepted",
    });
  }
  if (bid.status === "declined") {
    messages.push({
      from: viewerIsBuyer ? "them" : "me",
      text: "Offer declined.",
      time: "Declined",
    });
  }
  return messages;
}

/* --------------------------------- Bid details -------------------------------- */

export function BidDetailsScreen({ viewer }: { viewer: ViewerRole }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { bids, lots, updateBid, acceptReceivedBid, acceptCounter, patch, toast } = useStore();
  const bid = bids.find((item) => item.id === id);
  const [counterOpen, setCounterOpen] = useState(false);
  const [counterPrice, setCounterPrice] = useState("");
  const [counterError, setCounterError] = useState("");

  if (!bid) {
    return (
      <Page title="Bid not found" extraCrumbs={[{ label: "Bids", to: `/${viewer}/bids` }]}>
        <EmptyState
          icon={<Handshake className="h-5 w-5" />}
          title="We couldn't find that bid"
          body="The bid may belong to a different workspace or have been withdrawn."
          action={
            <Button size="sm" onClick={() => navigate(`/${viewer}/bids`)}>
              Back to bids
            </Button>
          }
        />
      </Page>
    );
  }

  const lot = lots.find((item) => item.id === bid.lotId);
  const active = bid.status === "pending" || bid.status === "countered";
  const effectivePrice = bid.counterPrice ?? bid.pricePerQuintal;

  const append = (messages: BidMessage[]) => {
    patch("bids", bid.id, { thread: [...threadFor(bid, viewer), ...messages] });
  };

  const sendCounter = () => {
    const price = Number(counterPrice);
    if (!Number.isFinite(price) || price <= 0) {
      setCounterError("Enter a valid price per quintal");
      return;
    }
    updateBid(bid.id, "countered", price);
    append([{ from: "me", text: "Counter-offer sent", price, time: "Just now" }]);
    toast(`Counter-offer of ${formatINR(price)}/qtl sent`);
    setCounterOpen(false);
    setCounterPrice("");
  };

  const accept = () => {
    if (viewer === "buyer") {
      acceptCounter(bid.id);
      append([
        {
          from: "me",
          text: `Accepted ${formatINR(effectivePrice)}/qtl`,
          price: effectivePrice,
          time: "Just now",
        },
      ]);
      toast("Counter-offer accepted · order created");
    } else {
      acceptReceivedBid(bid.id);
      append([
        {
          from: "me",
          text: "Bid accepted · order created",
          price: bid.pricePerQuintal,
          time: "Just now",
        },
      ]);
      toast("Bid accepted · order created");
    }
  };

  const decline = () => {
    updateBid(bid.id, "declined");
    append([{ from: "me", text: "Offer declined.", time: "Just now" }]);
    toast("Bid declined", "info");
  };

  const revise = () => {
    const price = Number(counterPrice);
    if (!Number.isFinite(price) || price <= 0) {
      setCounterError("Enter a valid price per quintal");
      return;
    }
    patch("bids", bid.id, {
      pricePerQuintal: price,
      status: "pending",
      message: "Revised offer",
      time: "Just now",
    });
    append([{ from: "me", text: "Revised offer sent", price, time: "Just now" }]);
    toast(`Revised offer of ${formatINR(price)}/qtl sent`);
    setCounterOpen(false);
    setCounterPrice("");
  };

  return (
    <Page
      title={`Bid ${bid.id}`}
      subtitle={`${crops[bid.crop].label} · ${formatQty(bid.qtyQuintal)} · lot ${bid.lotId}`}
      extraCrumbs={[{ label: "Bids", to: `/${viewer}/bids` }, { label: bid.id }]}
      action={<Badge tone={bidTone[bid.status]}>{bidLabel[bid.status]}</Badge>}
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <DetailSection title="Bid summary">
          <InfoGrid
            items={[
              { label: "Produce", value: crops[bid.crop].label },
              { label: "Quantity", value: formatQty(bid.qtyQuintal) },
              { label: "Bid price", value: `${formatINR(bid.pricePerQuintal)} / qtl` },
              {
                label: "Counter price",
                value: bid.counterPrice ? `${formatINR(bid.counterPrice)} / qtl` : "Not countered",
              },
              { label: "Bid value", value: formatINR(effectivePrice * bid.qtyQuintal) },
              { label: "Buyer", value: `${bid.buyerOrg} · ${bid.buyerName}` },
              { label: "Location", value: bid.location },
              { label: "Received", value: bid.time },
            ]}
          />

          <div className="mt-4 rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] italic text-muted">
            &ldquo;{bid.message || "No message with this bid."}&rdquo;
          </div>

          {active ? (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
              {viewer === "buyer" ? (
                <>
                  {bid.status === "countered" ? (
                    <Button onClick={accept}>
                      <CheckCircle2 className="h-4 w-4" /> Accept counter at{" "}
                      {formatINR(bid.counterPrice ?? bid.pricePerQuintal)}
                    </Button>
                  ) : null}
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCounterPrice(String(bid.pricePerQuintal));
                      setCounterOpen(true);
                    }}
                  >
                    Revise offer
                  </Button>
                </>
              ) : (
                <>
                  {bid.status === "pending" ? (
                    <Button onClick={accept}>
                      <CheckCircle2 className="h-4 w-4" /> Accept bid at{" "}
                      {formatINR(bid.pricePerQuintal)}
                    </Button>
                  ) : null}
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCounterPrice(String(bid.counterPrice ?? bid.pricePerQuintal));
                      setCounterOpen(true);
                    }}
                  >
                    Counter-offer
                  </Button>
                </>
              )}
              <Button variant="danger" onClick={decline}>
                <XCircle className="h-4 w-4" /> Decline
              </Button>
              <Link
                to={`/${viewer}/negotiations/${bid.id}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-mint px-5 text-sm font-semibold text-brand transition hover:bg-mintStrong/70 dark:text-brandInk"
              >
                <Handshake className="h-4 w-4" /> Open negotiation
              </Link>
            </div>
          ) : bid.status === "accepted" ? (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-success/40 bg-success/10 p-3.5">
              <CheckCircle2 className="h-5 w-5 text-success" />
              <p className="flex-1 text-[12.5px] font-medium text-ink">
                Bid accepted and converted into an order.
              </p>
              <Button size="sm" onClick={() => navigate(`/${viewer}/orders`)}>
                View orders
              </Button>
            </div>
          ) : (
            <p className="mt-4 rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
              This bid was declined. You can place a fresh bid from the marketplace.
            </p>
          )}
        </DetailSection>

        <div className="flex flex-col gap-4">
          <DetailSection title="Produce lot">
            {lot ? (
              <>
                <InfoGrid
                  items={[
                    { label: "Lot", value: lot.id },
                    { label: "Variety", value: lot.variety },
                    {
                      label: "Grade",
                      value: <Badge tone={gradeTone[lot.grade]}>Grade {lot.grade}</Badge>,
                    },
                    { label: "Moisture", value: `${lot.moisturePct}%` },
                    { label: "Available", value: formatQty(lot.qtyQuintal) },
                    { label: "Asking price", value: `${formatINR(lot.pricePerQuintal)} / qtl` },
                    { label: "Origin", value: `${lot.village}, ${lot.district}` },
                    { label: "Seller", value: lot.ownerName },
                  ]}
                />
                <Link
                  to={`/${viewer}/lots/${lot.id}`}
                  className="mt-3 inline-block text-[12.5px] font-semibold text-brand dark:text-mintStrong"
                >
                  View lot details
                </Link>
              </>
            ) : (
              <p className="text-[12.5px] text-muted">
                Lot {bid.lotId} is no longer in the marketplace, but the bid record is kept for your
                history.
              </p>
            )}
          </DetailSection>

          <Card className="p-4">
            <p className="text-[12px] font-semibold text-muted">Next step</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              {active
                ? "Respond to this bid or continue the conversation in the negotiation screen."
                : "Closed bids stay visible for your records and invoices."}
            </p>
            {bid.status === "declined" && viewer === "buyer" ? (
              <Button
                size="sm"
                variant="secondary"
                className="mt-3"
                onClick={() => navigate("/buyer/market")}
              >
                Browse marketplace
              </Button>
            ) : null}
          </Card>
        </div>
      </div>

      <Sheet
        open={counterOpen}
        onClose={() => {
          setCounterOpen(false);
          setCounterError("");
        }}
        title={viewer === "buyer" ? "Revise your offer" : "Send a counter-offer"}
        subtitle={`${crops[bid.crop].label} · ${formatQty(bid.qtyQuintal)} · current bid ${formatINR(bid.pricePerQuintal)}/qtl`}
      >
        <div className="flex flex-col gap-3.5">
          <Field label="New price (₹ / qtl)" error={counterError}>
            <TextInput
              inputMode="numeric"
              value={counterPrice}
              onChange={(event) => {
                setCounterPrice(event.target.value);
                setCounterError("");
              }}
              placeholder="e.g. 2450"
            />
          </Field>
          <div className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12px] text-muted">
            Total value at this price:{" "}
            <span className="tnum font-bold text-ink">
              {formatINR((Number(counterPrice) || 0) * bid.qtyQuintal)}
            </span>
          </div>
          <Button full size="lg" onClick={viewer === "buyer" ? revise : sendCounter}>
            <Send className="h-4 w-4" />{" "}
            {viewer === "buyer" ? "Send revised offer" : "Send counter-offer"}
          </Button>
        </div>
      </Sheet>
    </Page>
  );
}

/* ------------------------------ Negotiation list ------------------------------ */

export function NegotiationListScreen({ role }: { role: "buyer" | "fpo" }) {
  const navigate = useNavigate();
  const { bids } = useStore();
  const [tab, setTab] = useState<"active" | "closed">("active");

  const scoped = useMemo(
    () => bids.filter((bid) => (role === "buyer" ? bid.myBid : !bid.myBid)),
    [bids, role],
  );

  const active = scoped.filter((bid) => bid.status === "pending" || bid.status === "countered");
  const closed = scoped.filter((bid) => bid.status === "accepted" || bid.status === "declined");
  const list = tab === "active" ? active : closed;

  const title = role === "buyer" ? "Negotiations" : "Negotiation management";
  const subtitle =
    role === "buyer"
      ? "Track every bid, counter-offer and response with sellers in one thread view."
      : "Respond to buyer bids on FPO lots, send counter-offers and close deals.";

  return (
    <Page
      title={title}
      subtitle={subtitle}
      action={
        <Button size="sm" variant="outline" onClick={() => navigate(`/${role}/bids`)}>
          All bids
        </Button>
      }
    >
      <Segmented
        options={[
          { value: "active", label: "Active", count: active.length },
          { value: "closed", label: "Closed", count: closed.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {list.length === 0 ? (
        <EmptyState
          icon={<Handshake className="h-5 w-5" />}
          title={tab === "active" ? "No open negotiations" : "No closed negotiations"}
          body={
            tab === "active"
              ? role === "buyer"
                ? "Place a bid on a marketplace lot to start a negotiation."
                : "When buyers bid on your lots, threads appear here."
              : "Accepted and declined bids will be listed here for your records."
          }
          action={
            role === "buyer" && tab === "active" ? (
              <Button size="sm" onClick={() => navigate("/buyer/market")}>
                Browse marketplace
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((bid) => (
            <Card key={bid.id} className="flex flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-bold">
                    {crops[bid.crop].label} · {formatQty(bid.qtyQuintal)}
                  </p>
                  <p className="tnum text-[11.5px] text-muted">
                    {bid.id} · lot {bid.lotId} · {bid.time}
                  </p>
                </div>
                <Badge tone={bidTone[bid.status]}>{bidLabel[bid.status]}</Badge>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-surface2/70 p-2.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                    {role === "buyer" ? "Your bid" : "Buyer bid"}
                  </p>
                  <p className="tnum mt-0.5 text-[14px] font-bold">
                    {formatINR(bid.pricePerQuintal)}/qtl
                  </p>
                </div>
                <div className="rounded-2xl bg-surface2/70 p-2.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                    Counter
                  </p>
                  <p className="tnum mt-0.5 text-[14px] font-bold">
                    {bid.counterPrice ? `${formatINR(bid.counterPrice)}/qtl` : "—"}
                  </p>
                </div>
              </div>

              <p className="line-clamp-2 text-[12px] leading-relaxed text-muted">
                {role === "buyer"
                  ? `Lot ${bid.lotId} · ${bid.location}`
                  : `${bid.buyerOrg} · ${bid.buyerName}`}
                {bid.message ? ` · "${bid.message}"` : ""}
              </p>

              <div className="flex items-center justify-between gap-2 border-t border-line/60 pt-3">
                <span className="tnum text-[12px] font-semibold text-muted">
                  Value at bid: {formatINR(bid.pricePerQuintal * bid.qtyQuintal)}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/${role}/negotiations/${bid.id}`)}
                >
                  <Handshake className="h-4 w-4" /> Open thread
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}

/* ----------------------------- Negotiation detail ----------------------------- */

export function NegotiationDetailScreen({ role }: { role: "buyer" | "fpo" }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { bids, updateBid, acceptReceivedBid, acceptCounter, patch, toast } = useStore();
  const bid = bids.find((item) => item.id === id);
  const [message, setMessage] = useState("");
  const [price, setPrice] = useState("");

  if (!bid) {
    return (
      <Page
        title="Negotiation not found"
        extraCrumbs={[{ label: "Negotiations", to: `/${role}/negotiations` }]}
      >
        <EmptyState
          icon={<Handshake className="h-5 w-5" />}
          title="We couldn't find that negotiation"
          body="The bid may belong to another workspace."
          action={
            <Button size="sm" onClick={() => navigate(`/${role}/negotiations`)}>
              Back to negotiations
            </Button>
          }
        />
      </Page>
    );
  }

  const thread = threadFor(bid, role);
  const lastCounter = bid.counterPrice;
  const active = bid.status === "pending" || bid.status === "countered";
  const effectivePrice = lastCounter ?? bid.pricePerQuintal;
  const defaultPrice =
    role === "buyer" ? bid.pricePerQuintal : (lastCounter ?? bid.pricePerQuintal);

  const append = (entry: BidMessage) => {
    patch("bids", bid.id, { thread: [...threadFor(bid, role), entry] });
  };

  const sendCounter = () => {
    const value = Number(price || defaultPrice);
    if (!Number.isFinite(value) || value <= 0) {
      toast("Enter a valid price per quintal", "danger");
      return;
    }
    if (role === "buyer") {
      patch("bids", bid.id, {
        pricePerQuintal: value,
        status: "pending",
        message: message.trim() || "Revised offer",
        time: "Just now",
        thread: [
          ...threadFor(bid, role),
          {
            from: "me",
            text: message.trim() || "Revised offer sent",
            price: value,
            time: "Just now",
          },
        ],
      });
      toast(`Revised offer of ${formatINR(value)}/qtl sent`);
    } else {
      updateBid(bid.id, "countered", value);
      patch("bids", bid.id, {
        thread: [
          ...threadFor(bid, role),
          {
            from: "me",
            text: message.trim() || "Counter-offer sent",
            price: value,
            time: "Just now",
          },
        ],
      });
      toast(`Counter-offer of ${formatINR(value)}/qtl sent`);
    }
    setMessage("");
    setPrice("");
  };

  const accept = () => {
    if (role === "buyer") {
      acceptCounter(bid.id);
      append({
        from: "me",
        text: `Accepted counter at ${formatINR(effectivePrice)}/qtl`,
        price: effectivePrice,
        time: "Just now",
      });
      toast("Counter-offer accepted · order created");
    } else {
      acceptReceivedBid(bid.id);
      append({
        from: "me",
        text: `Bid accepted at ${formatINR(bid.pricePerQuintal)}/qtl`,
        price: bid.pricePerQuintal,
        time: "Just now",
      });
      toast("Bid accepted · order created");
    }
  };

  const decline = () => {
    updateBid(bid.id, "declined");
    append({ from: "me", text: "Offer declined.", time: "Just now" });
    toast("Negotiation closed", "info");
  };

  return (
    <Page
      title={`Negotiation · ${crops[bid.crop].label}`}
      subtitle={`${bid.id} · ${formatQty(bid.qtyQuintal)} · lot ${bid.lotId}`}
      extraCrumbs={[{ label: "Negotiations", to: `/${role}/negotiations` }, { label: bid.id }]}
      action={<Badge tone={bidTone[bid.status]}>{bidLabel[bid.status]}</Badge>}
    >
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="flex flex-col p-4 lg:p-5">
          <div className="flex items-center justify-between gap-2 border-b border-line/60 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
                <Handshake className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[13.5px] font-bold">
                  {role === "buyer" ? bid.buyerOrg : "Mathura Kisan Producer Co."}
                </p>
                <p className="text-[11.5px] text-muted">
                  {role === "buyer" ? "You (buyer)" : `${bid.buyerOrg} (buyer)`} · {bid.location}
                </p>
              </div>
            </div>
            <span className="tnum text-[11.5px] text-muted">{bid.time}</span>
          </div>

          <div className="flex flex-1 flex-col gap-3 py-4">
            {thread.map((entry, index) => (
              <div
                key={`${entry.time}-${index}`}
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                  entry.from === "me"
                    ? "self-end rounded-br-md bg-brand text-brandInk"
                    : "self-start rounded-bl-md border border-line bg-surface2/70 text-ink"
                }`}
              >
                <p>{entry.text}</p>
                {entry.price ? (
                  <p className="tnum mt-1 text-[12px] font-bold">
                    {formatINR(entry.price)}/qtl · total {formatINR(entry.price * bid.qtyQuintal)}
                  </p>
                ) : null}
                <p
                  className={`mt-1 text-[10.5px] ${entry.from === "me" ? "text-brandInk/70" : "text-muted"}`}
                >
                  {entry.time}
                </p>
              </div>
            ))}
          </div>

          {active ? (
            <div className="flex flex-col gap-2.5 border-t border-line/60 pt-3">
              <div className="grid gap-2.5 sm:grid-cols-[150px_1fr]">
                <Field label="Price (₹/qtl)">
                  <TextInput
                    inputMode="numeric"
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    placeholder={String(defaultPrice)}
                  />
                </Field>
                <Field label="Message">
                  <TextInput
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder={
                      role === "buyer" ? "Add a note for the seller" : "Add a note for the buyer"
                    }
                  />
                </Field>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={sendCounter}>
                  <Send className="h-4 w-4" />{" "}
                  {role === "buyer" ? "Send revised offer" : "Send counter-offer"}
                </Button>
                {role === "buyer" && bid.status === "countered" ? (
                  <Button variant="secondary" onClick={accept}>
                    <CheckCircle2 className="h-4 w-4" /> Accept counter
                  </Button>
                ) : null}
                {role === "fpo" && bid.status === "pending" ? (
                  <Button variant="secondary" onClick={accept}>
                    <CheckCircle2 className="h-4 w-4" /> Accept bid
                  </Button>
                ) : null}
                <Button variant="danger" onClick={decline}>
                  <XCircle className="h-4 w-4" /> Decline
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 border-t border-line/60 pt-3">
              <div
                className={`flex items-center gap-2.5 rounded-2xl p-3 text-[12.5px] font-medium ${
                  bid.status === "accepted"
                    ? "bg-success/10 text-success"
                    : "bg-surface2 text-muted"
                }`}
              >
                {bid.status === "accepted" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                {bid.status === "accepted"
                  ? "Deal closed. An order has been created for this negotiation."
                  : "This negotiation was declined and is closed."}
              </div>
              <div className="flex flex-wrap gap-2">
                {bid.status === "accepted" ? (
                  <Button size="sm" onClick={() => navigate(`/${role}/orders`)}>
                    View order
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/${role}/negotiations`)}
                >
                  Back to negotiations
                </Button>
              </div>
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <DetailSection title="Deal snapshot">
            <InfoGrid
              items={[
                { label: "Produce", value: crops[bid.crop].label },
                { label: "Quantity", value: formatQty(bid.qtyQuintal) },
                { label: "Original bid", value: `${formatINR(bid.pricePerQuintal)}/qtl` },
                {
                  label: "Latest counter",
                  value: bid.counterPrice ? `${formatINR(bid.counterPrice)}/qtl` : "—",
                },
                { label: "Effective price", value: `${formatINR(effectivePrice)}/qtl` },
                { label: "Deal value", value: formatINR(effectivePrice * bid.qtyQuintal) },
              ]}
            />
          </DetailSection>
          <DetailSection title="Buyer">
            <InfoGrid
              columns={1}
              items={[
                { label: "Organisation", value: bid.buyerOrg },
                { label: "Contact", value: bid.buyerName },
                { label: "Location", value: bid.location },
                { label: "Lot", value: bid.lotId },
              ]}
            />
            {role === "fpo" ? (
              <Link
                to={`/fpo/buyers`}
                className="mt-3 inline-block text-[12.5px] font-semibold text-brand dark:text-mintStrong"
              >
                View buyer directory
              </Link>
            ) : null}
          </DetailSection>
        </div>
      </div>
    </Page>
  );
}
