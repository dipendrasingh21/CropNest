import {
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  History,
  MapPin,
  PenLine,
  Plus,
  Route,
  Truck,
  User,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Progress,
  SelectInput,
  Sheet,
  StatTile,
  TextArea,
  TextInput,
} from "../../components/ui";
import { crops, TODAY } from "../../data/mock";
import { addDays, formatDate, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type {
  Driver,
  TransportDocument,
  TransportLoad,
  TransportOffer,
  Vehicle,
} from "../../types";
import { DataTable, type DataColumn } from "../shared/DataTable";
import { DetailSection, InfoGrid, Timeline } from "../shared/Detail";
import { FormFields, useForm, type FormField } from "../shared/Form";
import { Page } from "../shared/Page";

const loadTone: Record<
  TransportLoad["status"],
  "info" | "warning" | "brand" | "accent" | "success"
> = {
  open: "info",
  quoted: "warning",
  accepted: "brand",
  in_transit: "accent",
  delivered: "success",
};

const loadLabel: Record<TransportLoad["status"], string> = {
  open: "Open",
  quoted: "Quoted",
  accepted: "Accepted",
  in_transit: "In transit",
  delivered: "Delivered",
};

/* --------------------------------- Load details -------------------------------- */

export function TransporterLoadDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { loads, sendQuote, toast } = useStore();
  const load = loads.find((item) => item.id === id);
  const [amount, setAmount] = useState(
    load?.quote ? String(load.quote) : load ? String(load.payout) : "",
  );
  const [error, setError] = useState("");

  if (!load) {
    return (
      <Page
        title="Load not found"
        extraCrumbs={[{ label: "Transport requests", to: "/transporter/loads" }]}
      >
        <EmptyState
          icon={<Truck className="h-5 w-5" />}
          title="We couldn't find that load"
          body="The load may have been assigned to another transporter."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/loads")}>
              Back to loads
            </Button>
          }
        />
      </Page>
    );
  }

  const quote = () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a freight quote above ₹0");
      return;
    }
    sendQuote(load.id, value);
    toast(`Quote of ${formatINR(value)} sent for ${load.id}`);
  };

  return (
    <Page
      title={`Load ${load.id}`}
      subtitle={`${load.from} → ${load.to} · ${formatQty(load.qtyQuintal)} ${crops[load.crop].label}`}
      extraCrumbs={[{ label: "Transport requests", to: "/transporter/loads" }, { label: load.id }]}
      action={<Badge tone={loadTone[load.status]}>{loadLabel[load.status]}</Badge>}
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <DetailSection title="Load details">
          <InfoGrid
            items={[
              { label: "Produce", value: crops[load.crop].label },
              { label: "Quantity", value: formatQty(load.qtyQuintal) },
              { label: "Pickup", value: load.from },
              { label: "Drop", value: load.to },
              { label: "Distance", value: `${load.distanceKm} km` },
              { label: "Pickup date", value: formatDate(load.pickupDate) },
              { label: "Shipper payout", value: formatINR(load.payout) },
              { label: "Vehicle", value: load.vehicle ?? "Assign on acceptance" },
            ]}
          />
          {load.status === "open" ? (
            <div className="mt-4 flex flex-col gap-3 border-t border-line/60 pt-4 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Field label="Your freight quote (₹)" error={error}>
                  <TextInput
                    inputMode="numeric"
                    value={amount}
                    onChange={(event) => {
                      setAmount(event.target.value);
                      setError("");
                    }}
                    placeholder="e.g. 24500"
                  />
                </Field>
              </div>
              <Button onClick={quote} className="h-11">
                <CheckCircle2 className="h-4 w-4" /> Send quote
              </Button>
            </div>
          ) : load.status === "quoted" ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-mintStrong bg-mint/40 p-3.5">
              <div>
                <p className="text-[12.5px] font-bold">
                  Quote sent · {formatINR(load.quote ?? load.payout)}
                </p>
                <p className="text-[11.5px] text-muted">
                  Waiting for the shipper to accept your quote.
                </p>
              </div>
              <Badge tone="warning">Pending acceptance</Badge>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
              <Button size="sm" onClick={() => navigate(`/transporter/jobs/${load.id}`)}>
                <Route className="h-4 w-4" /> Open job
              </Button>
              <Link
                to="/transporter/offers"
                className="inline-flex h-9 items-center rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink hover:bg-surface2"
              >
                My offers
              </Link>
            </div>
          )}
        </DetailSection>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <p className="text-[13px] font-bold">Trip economics</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-surface2/70 p-3">
                <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                  Freight
                </p>
                <p className="tnum mt-1 text-[15px] font-bold">
                  {formatINR(load.quote ?? load.payout)}
                </p>
              </div>
              <div className="rounded-2xl bg-surface2/70 p-3">
                <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                  Per km
                </p>
                <p className="tnum mt-1 text-[15px] font-bold">
                  {formatINR(
                    Math.round((load.quote ?? load.payout) / Math.max(1, load.distanceKm)),
                  )}
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-[13px] font-bold">Before you quote</p>
            <ul className="mt-2 flex flex-col gap-1.5 text-[12px] leading-relaxed text-muted">
              <li>
                · Confirm a vehicle with at least {formatQty(load.qtyQuintal)} capacity is free.
              </li>
              <li>· Pickup is scheduled for {formatDate(load.pickupDate)}.</li>
              <li>· Freight is released after proof of delivery is signed.</li>
            </ul>
          </Card>
        </div>
      </div>
    </Page>
  );
}

/* ------------------------------ My transport offers ----------------------------- */

export function TransporterOffersScreen() {
  const navigate = useNavigate();
  const { transportOffers, transportRequests, profile } = useStore();
  const org = profile?.org ?? "Deepak Roadlines";

  const mine = useMemo(
    () => transportOffers.filter((offer) => offer.transporter === org),
    [transportOffers, org],
  );

  const pending = mine.filter((offer) => offer.status === "pending").length;
  const accepted = mine.filter((offer) => offer.status === "accepted").length;
  const pipeline = mine
    .filter((offer) => offer.status !== "declined")
    .reduce((sum, offer) => sum + offer.amount, 0);

  const columns: DataColumn<TransportOffer>[] = [
    {
      key: "requestId",
      header: "Request",
      primary: true,
      render: (row) => {
        const request = transportRequests.find((item) => item.id === row.requestId);
        return (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">
              {request ? `${request.pickup} → ${request.drop}` : row.requestId}
            </p>
            <p className="tnum text-[11px] text-muted">
              {row.id} ·{" "}
              {request
                ? `${crops[request.crop].label} · ${formatQty(request.qtyQuintal)}`
                : row.requestId}
            </p>
          </div>
        );
      },
      sortValue: (row) => row.requestId,
    },
    {
      key: "amount",
      header: "Quote",
      render: (row) => <span className="tnum font-semibold">{formatINR(row.amount)}</span>,
      sortValue: (row) => row.amount,
    },
    {
      key: "vehicleNumber",
      header: "Vehicle",
      render: (row) => <span className="tnum text-[12.5px]">{row.vehicleNumber}</span>,
      sortValue: (row) => row.vehicleNumber,
    },
    {
      key: "etaHours",
      header: "ETA",
      render: (row) => <span className="tnum text-[12.5px]">{row.etaHours} h</span>,
      sortValue: (row) => row.etaHours,
    },
    {
      key: "createdAt",
      header: "Sent on",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.createdAt)}</span>,
      sortValue: (row) => row.createdAt,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge
          tone={
            row.status === "accepted" ? "success" : row.status === "pending" ? "warning" : "danger"
          }
        >
          {row.status === "accepted"
            ? "Accepted"
            : row.status === "pending"
              ? "Pending"
              : "Declined"}
        </Badge>
      ),
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="My transport offers"
      subtitle="Every quote you have sent for open loads, with status and expected ETA."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/transporter/loads")}>
          Find loads
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Offers sent"
          value={String(mine.length)}
          hint="All time"
          icon={<Truck className="h-4 w-4" />}
        />
        <StatTile
          label="Awaiting response"
          value={String(pending)}
          hint="Pending shipper decision"
          tone="accent"
        />
        <StatTile label="Accepted" value={String(accepted)} hint="Won trips" tone="success" />
        <StatTile
          label="Pipeline value"
          value={formatINR(pipeline)}
          hint="Pending + accepted"
          tone="info"
        />
      </div>

      <DataTable
        rows={mine}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/transporter/offers/${row.id}`)}
        searchText={(row) => `${row.id} ${row.requestId} ${row.vehicleNumber} ${row.status}`}
        searchPlaceholder="Search offer, request or vehicle"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "pending", label: "Pending" },
              { value: "accepted", label: "Accepted" },
              { value: "declined", label: "Declined" },
            ],
            getValue: (row) => row.status,
          },
        ]}
        exportName="transporter-offers"
        empty={{
          title: "No offers sent yet",
          body: "Browse open transport requests and send your first freight quote.",
          action: (
            <Button size="sm" onClick={() => navigate("/transporter/loads")}>
              Find loads
            </Button>
          ),
        }}
      />
    </Page>
  );
}

export function TransporterOfferDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { transportOffers, transportRequests, update, toast } = useStore();
  const offer = transportOffers.find((item) => item.id === id);
  const request = offer ? transportRequests.find((item) => item.id === offer.requestId) : undefined;
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [amount, setAmount] = useState(offer ? String(offer.amount) : "");
  const [error, setError] = useState("");

  if (!offer) {
    return (
      <Page
        title="Offer not found"
        extraCrumbs={[{ label: "My transport offers", to: "/transporter/offers" }]}
      >
        <EmptyState
          icon={<Truck className="h-5 w-5" />}
          title="We couldn't find that offer"
          body="It may have been withdrawn."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/offers")}>
              Back to offers
            </Button>
          }
        />
      </Page>
    );
  }

  const updateQuote = () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a valid quote above ₹0");
      return;
    }
    update("transportOffers", offer.id, { amount: value });
    toast(`Quote updated to ${formatINR(value)}`);
    setQuoteOpen(false);
  };

  const startTrip = () => {
    if (!request) return;
    update("transportRequests", request.id, { status: "in_transit", progress: 55 });
    toast(`Trip started for ${request.id}`);
    navigate("/transporter/jobs");
  };

  return (
    <Page
      title={`Offer ${offer.id}`}
      subtitle={request ? `${request.pickup} → ${request.drop}` : offer.requestId}
      extraCrumbs={[
        { label: "My transport offers", to: "/transporter/offers" },
        { label: offer.id },
      ]}
      action={
        <Badge
          tone={
            offer.status === "accepted"
              ? "success"
              : offer.status === "pending"
                ? "warning"
                : "danger"
          }
        >
          {offer.status === "accepted"
            ? "Accepted"
            : offer.status === "pending"
              ? "Pending"
              : "Declined"}
        </Badge>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <DetailSection title="Offer details">
          <InfoGrid
            items={[
              { label: "Transporter", value: offer.transporter },
              { label: "Vehicle", value: offer.vehicleNumber },
              { label: "Quote", value: `${formatINR(offer.amount)}` },
              { label: "ETA", value: `${offer.etaHours} hours` },
              { label: "Sent on", value: formatDate(offer.createdAt) },
              { label: "Note", value: offer.note ?? "—" },
              { label: "Request", value: offer.requestId },
              { label: "Request status", value: request ? request.status.replace("_", " ") : "—" },
            ]}
          />
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
            {offer.status === "pending" ? (
              <>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setAmount(String(offer.amount));
                    setQuoteOpen(true);
                  }}
                >
                  <PenLine className="h-4 w-4" /> Update quote
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    update("transportOffers", offer.id, { status: "declined" });
                    toast("Offer withdrawn", "info");
                  }}
                >
                  Withdraw offer
                </Button>
              </>
            ) : null}
            {offer.status === "accepted" && request?.status === "assigned" ? (
              <Button onClick={startTrip}>
                <Truck className="h-4 w-4" /> Start trip · mark picked up
              </Button>
            ) : null}
            {request ? (
              <Button
                variant="outline"
                onClick={() => navigate(`/transporter/loads/${request.id}`)}
              >
                View request
              </Button>
            ) : null}
          </div>
        </DetailSection>

        <div className="flex flex-col gap-4">
          {request ? (
            <DetailSection title="Request summary">
              <InfoGrid
                items={[
                  { label: "Produce", value: crops[request.crop].label },
                  { label: "Quantity", value: formatQty(request.qtyQuintal) },
                  { label: "Pickup", value: request.pickup },
                  { label: "Drop", value: request.drop },
                  { label: "Distance", value: `${request.distanceKm} km` },
                  { label: "Pickup date", value: formatDate(request.pickupDate) },
                  { label: "Shipper budget", value: formatINR(request.budget) },
                  { label: "Shipper", value: request.requestedBy },
                ]}
              />
            </DetailSection>
          ) : null}
          <Card className="p-5">
            <p className="text-[13px] font-bold">Payout</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
              Freight of <span className="tnum font-bold text-ink">{formatINR(offer.amount)}</span>{" "}
              is released to your wallet once proof of delivery is signed at the drop point.
            </p>
          </Card>
        </div>
      </div>

      <Sheet
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        title="Update freight quote"
        subtitle={offer.requestId}
      >
        <div className="flex flex-col gap-3.5">
          <Field label="New quote (₹)" error={error}>
            <TextInput
              inputMode="numeric"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value);
                setError("");
              }}
            />
          </Field>
          <Button full size="lg" onClick={updateQuote}>
            Save new quote
          </Button>
        </div>
      </Sheet>
    </Page>
  );
}

/* ------------------------------ Schedule screens ------------------------------ */

export function PickupScheduleScreen() {
  const navigate = useNavigate();
  const { loads, advanceLoad, toast } = useStore();
  const pickups = useMemo(
    () =>
      loads
        .filter((load) => load.status === "accepted")
        .sort((a, b) => a.pickupDate.localeCompare(b.pickupDate)),
    [loads],
  );
  const totalQty = pickups.reduce((sum, load) => sum + load.qtyQuintal, 0);

  return (
    <Page
      title="Pickup schedule"
      subtitle="Confirmed trips waiting for pickup. Mark a load picked up to start the journey timeline."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/transporter/jobs")}>
          All jobs
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Scheduled pickups"
          value={String(pickups.length)}
          hint="Accepted and waiting"
          icon={<CalendarDays className="h-4 w-4" />}
        />
        <StatTile
          label="Quantity to pick"
          value={formatQty(totalQty)}
          hint="Across pickups"
          tone="info"
        />
        <StatTile
          label="Freight committed"
          value={formatINR(pickups.reduce((sum, load) => sum + (load.quote ?? load.payout), 0))}
          hint="Expected earnings"
          tone="success"
        />
        <StatTile
          label="Next pickup"
          value={pickups[0] ? formatDate(pickups[0].pickupDate) : "—"}
          hint={pickups[0] ? `${pickups[0].from} → ${pickups[0].to}` : "Nothing scheduled"}
          tone="accent"
        />
      </div>

      {pickups.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-5 w-5" />}
          title="No pickups scheduled"
          body="When a shipper accepts your quote, the trip appears here with its pickup date."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/loads")}>
              Find loads
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {pickups.map((load) => (
            <Card key={load.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
                <span className="tnum text-[18px] font-extrabold leading-none">
                  {load.pickupDate.slice(8, 10)}
                </span>
                <span className="text-[10px] font-semibold uppercase">
                  {formatDate(load.pickupDate).slice(3, 6)}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold">
                  {load.from} → {load.to}
                </p>
                <p className="tnum text-[11.5px] text-muted">
                  {load.id} · {crops[load.crop].label} {formatQty(load.qtyQuintal)} ·{" "}
                  {load.distanceKm} km · {formatINR(load.quote ?? load.payout)} ·{" "}
                  {load.vehicle ?? "Truck"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/transporter/jobs/${load.id}`)}
                >
                  Job details
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    advanceLoad(load.id);
                    toast(`${load.id} picked up · now in transit`);
                    navigate("/transporter/deliveries");
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" /> Confirm pickup
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}

export function DeliveryScheduleScreen() {
  const navigate = useNavigate();
  const { loads, advanceLoad } = useStore();
  const deliveries = useMemo(() => loads.filter((load) => load.status === "in_transit"), [loads]);

  return (
    <Page
      title="Delivery schedule"
      subtitle="Loads on the road and their expected delivery windows. Capture proof of delivery on arrival."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/transporter/pickups")}>
          Pickup schedule
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="In transit"
          value={String(deliveries.length)}
          hint="Moving right now"
          tone="accent"
          icon={<Truck className="h-4 w-4" />}
        />
        <StatTile
          label="Quantity on road"
          value={formatQty(deliveries.reduce((sum, load) => sum + load.qtyQuintal, 0))}
          hint="Across trips"
          tone="info"
        />
        <StatTile
          label="Next delivery"
          value={deliveries[0] ? formatDate(addDays(deliveries[0].pickupDate, 1)) : "—"}
          hint={deliveries[0] ? deliveries[0].to : "Nothing in transit"}
        />
        <StatTile
          label="Awaiting POD"
          value={String(deliveries.length)}
          hint="Proof of delivery pending"
          tone="success"
          icon={<ClipboardCheck className="h-4 w-4" />}
        />
      </div>

      {deliveries.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-5 w-5" />}
          title="Nothing in transit"
          body="Confirm a pickup from the pickup schedule to move a load into transit."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/pickups")}>
              Open pickup schedule
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {deliveries.map((load) => (
            <Card key={load.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13.5px] font-bold">
                    {load.from} → {load.to}
                  </p>
                  <Badge tone="accent">In transit</Badge>
                </div>
                <p className="tnum mt-0.5 text-[11.5px] text-muted">
                  {load.id} · ETA {formatDate(addDays(load.pickupDate, 1))} ·{" "}
                  {load.vehicle ?? "Truck"} · {crops[load.crop].label} {formatQty(load.qtyQuintal)}
                </p>
                <div className="mt-2 max-w-sm">
                  <Progress value={load.progress ?? 45} tone="accent" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/transporter/tracking/${load.id}`)}
                >
                  Track
                </Button>
                <Button size="sm" variant="secondary" onClick={() => advanceLoad(load.id)}>
                  Mark delivered
                </Button>
                <Button size="sm" onClick={() => navigate(`/transporter/pod/${load.id}`)}>
                  <ClipboardCheck className="h-4 w-4" /> Capture POD
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}

export function TripHistoryScreen() {
  const navigate = useNavigate();
  const { loads } = useStore();
  const delivered = useMemo(() => loads.filter((load) => load.status === "delivered"), [loads]);
  const earnings = delivered.reduce((sum, load) => sum + (load.quote ?? load.payout), 0);
  const totalKm = delivered.reduce((sum, load) => sum + load.distanceKm, 0);

  const columns: DataColumn<TransportLoad>[] = [
    {
      key: "from",
      header: "Trip",
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold">
            {row.from} → {row.to}
          </p>
          <p className="tnum text-[11px] text-muted">
            {row.id} · {row.distanceKm} km · {row.vehicle ?? "Truck"}
          </p>
        </div>
      ),
      sortValue: (row) => row.to,
    },
    {
      key: "crop",
      header: "Load",
      render: (row) => (
        <span className="text-[12.5px]">
          {crops[row.crop].label} · {formatQty(row.qtyQuintal)}
        </span>
      ),
      sortValue: (row) => crops[row.crop].label,
    },
    {
      key: "pickupDate",
      header: "Trip date",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.pickupDate)}</span>,
      sortValue: (row) => row.pickupDate,
    },
    {
      key: "payout",
      header: "Freight",
      render: (row) => (
        <span className="tnum font-semibold">{formatINR(row.quote ?? row.payout)}</span>
      ),
      sortValue: (row) => row.quote ?? row.payout,
    },
    {
      key: "pod",
      header: "POD",
      render: (row) =>
        row.pod ? (
          <Badge tone="success">Signed · {row.pod.condition}</Badge>
        ) : (
          <Badge tone="warning">Pending</Badge>
        ),
      sortValue: (row) => (row.pod ? "signed" : "pending"),
    },
  ];

  return (
    <Page
      title="Trip history"
      subtitle="Completed trips with freight earned and proof-of-delivery status."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/transporter/reports")}>
          Reports
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Completed trips"
          value={String(delivered.length)}
          hint="Delivered loads"
          icon={<History className="h-4 w-4" />}
        />
        <StatTile
          label="Freight earned"
          value={formatINR(earnings)}
          hint="From delivered trips"
          tone="success"
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatTile
          label="Distance covered"
          value={`${totalKm} km`}
          hint="Across completed trips"
          tone="info"
        />
        <StatTile
          label="PODs captured"
          value={String(delivered.filter((load) => load.pod).length)}
          hint="Signed delivery proofs"
          tone="accent"
        />
      </div>

      <DataTable
        rows={delivered}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/transporter/jobs/${row.id}`)}
        searchText={(row) => `${row.id} ${row.from} ${row.to} ${crops[row.crop].label}`}
        searchPlaceholder="Search route, trip or produce"
        exportName="transporter-trip-history"
        empty={{
          title: "No completed trips yet",
          body: "Trips appear here once you mark them delivered and capture proof of delivery.",
          action: (
            <Button size="sm" onClick={() => navigate("/transporter/deliveries")}>
              Open delivery schedule
            </Button>
          ),
        }}
      />
    </Page>
  );
}

/* ------------------------------ Proof of delivery ------------------------------ */

export function ProofOfDeliveryListScreen() {
  const navigate = useNavigate();
  const { loads } = useStore();
  const relevant = loads.filter(
    (load) => load.status === "in_transit" || load.status === "delivered",
  );

  return (
    <Page
      title="Proof of delivery"
      subtitle="Sign delivery confirmations with receiver name, delivered quantity and condition."
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Awaiting POD"
          value={String(loads.filter((load) => load.status === "in_transit").length)}
          hint="In transit loads"
          tone="accent"
          icon={<ClipboardCheck className="h-4 w-4" />}
        />
        <StatTile
          label="POD signed"
          value={String(loads.filter((load) => load.pod).length)}
          hint="Delivered with proof"
          tone="success"
        />
        <StatTile
          label="Delivered"
          value={String(loads.filter((load) => load.status === "delivered").length)}
          hint="All delivered loads"
          tone="info"
        />
        <StatTile label="Total trips" value={String(loads.length)} hint="Assigned or completed" />
      </div>

      {relevant.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-5 w-5" />}
          title="No deliveries to confirm"
          body="Once you mark a pickup, the load appears here for proof of delivery."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/pickups")}>
              Pickup schedule
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {relevant.map((load) => (
            <Card key={load.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold">
                  {load.from} → {load.to}
                </p>
                <p className="tnum text-[11.5px] text-muted">
                  {load.id} · {crops[load.crop].label} {formatQty(load.qtyQuintal)} ·{" "}
                  {load.vehicle ?? "Truck"}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge tone={loadTone[load.status]}>{loadLabel[load.status]}</Badge>
                  {load.pod ? (
                    <Badge tone="success">POD · {load.pod.condition}</Badge>
                  ) : (
                    <Badge tone="warning">POD pending</Badge>
                  )}
                </div>
              </div>
              <Button
                size="sm"
                variant={load.pod ? "outline" : "primary"}
                onClick={() => navigate(`/transporter/pod/${load.id}`)}
              >
                <ClipboardCheck className="h-4 w-4" /> {load.pod ? "View POD" : "Capture POD"}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}

export function ProofOfDeliveryScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { loads, updateLoad, create, makeId, payments, toast } = useStore();
  const load = loads.find((item) => item.id === id);
  const [receiverName, setReceiverName] = useState(load?.pod?.receiverName ?? "");
  const [deliveredQty, setDeliveredQty] = useState(
    load?.pod ? String(load.pod.deliveredQty) : load ? String(load.qtyQuintal) : "",
  );
  const [condition, setCondition] = useState<NonNullable<TransportLoad["pod"]>["condition"]>(
    load?.pod?.condition ?? "Good",
  );
  const [notes, setNotes] = useState(load?.pod?.notes ?? "");
  const [signature, setSignature] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!load) {
    return (
      <Page
        title="Load not found"
        extraCrumbs={[{ label: "Proof of delivery", to: "/transporter/pod" }]}
      >
        <EmptyState
          icon={<ClipboardCheck className="h-5 w-5" />}
          title="We couldn't find that delivery"
          body="The load may not be assigned to you."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/pod")}>
              Back to POD list
            </Button>
          }
        />
      </Page>
    );
  }

  if (load.pod) {
    const pod = load.pod;
    return (
      <Page
        title={`Proof of delivery · ${load.id}`}
        subtitle={`${load.from} → ${load.to}`}
        extraCrumbs={[{ label: "Proof of delivery", to: "/transporter/pod" }, { label: load.id }]}
        action={<Badge tone="success">Signed</Badge>}
      >
        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <DetailSection title="Signed POD">
            <InfoGrid
              items={[
                { label: "Receiver", value: pod.receiverName },
                { label: "Delivered quantity", value: formatQty(pod.deliveredQty) },
                { label: "Condition", value: pod.condition },
                { label: "Signed on", value: formatDate(pod.signedAt) },
                {
                  label: "Load",
                  value: `${crops[load.crop].label} · ${formatQty(load.qtyQuintal)}`,
                },
                { label: "Vehicle", value: load.vehicle ?? "Truck" },
              ]}
            />
            {pod.notes ? (
              <p className="mt-4 rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
                {pod.notes}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => navigate("/transporter/payments")}>
                View payment history
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate("/transporter/history")}>
                Trip history
              </Button>
            </div>
          </DetailSection>
          <DetailSection title="Trip summary">
            <InfoGrid
              columns={1}
              items={[
                { label: "Trip", value: `${load.from} → ${load.to}` },
                { label: "Distance", value: `${load.distanceKm} km` },
                { label: "Freight", value: formatINR(load.quote ?? load.payout) },
                { label: "Status", value: loadLabel[load.status] },
              ]}
            />
          </DetailSection>
        </div>
      </Page>
    );
  }

  const submit = () => {
    const next: Record<string, string> = {};
    const qty = Number(deliveredQty);
    if (!receiverName.trim()) next.receiverName = "Enter the receiver's name";
    if (!Number.isFinite(qty) || qty <= 0) next.deliveredQty = "Enter delivered quantity above 0";
    if (!signature.trim()) next.signature = "Type the receiver's name to sign";
    else if (signature.trim().toLowerCase() !== receiverName.trim().toLowerCase())
      next.signature = "Signature must match the receiver name";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    updateLoad(load.id, {
      status: "delivered",
      progress: 100,
      pod: {
        receiverName: receiverName.trim(),
        deliveredQty: qty,
        condition,
        notes: notes.trim(),
        signedAt: TODAY,
      },
      milestones: (load.milestones ?? []).map((milestone) => ({ ...milestone, done: true })),
    });

    if (
      !payments.some((payment) => payment.reference === load.id && payment.role === "transporter")
    ) {
      create("payments", {
        id: makeId(
          "PAY",
          payments.map((item) => item.id),
        ),
        role: "transporter",
        party: "CropNest escrow",
        direction: "incoming",
        amount: load.quote ?? load.payout,
        method: "Escrow",
        status: "pending",
        reference: load.id,
        dueDate: addDays(TODAY, 7),
        note: `Freight · ${load.from} → ${load.to}`,
      });
    }
    toast(`POD signed for ${load.id} · freight payment raised`);
    navigate("/transporter/pod", { replace: true });
  };

  return (
    <Page
      title={`Proof of delivery · ${load.id}`}
      subtitle={`${load.from} → ${load.to} · ${crops[load.crop].label} ${formatQty(load.qtyQuintal)}`}
      extraCrumbs={[{ label: "Proof of delivery", to: "/transporter/pod" }, { label: load.id }]}
    >
      <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <Card className="p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
              <ClipboardCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[14px] font-bold">Delivery confirmation</p>
              <p className="text-[11.5px] text-muted">
                Collect the receiver&apos;s details at the drop point.
              </p>
            </div>
          </div>

          <form
            className="mt-4 flex flex-col gap-3.5"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field label="Receiver name" error={errors.receiverName}>
                <TextInput
                  value={receiverName}
                  onChange={(event) => {
                    setReceiverName(event.target.value);
                    setErrors((current) => {
                      const next = { ...current };
                      delete next.receiverName;
                      delete next.signature;
                      return next;
                    });
                  }}
                  placeholder="e.g. Anil Sharma"
                />
              </Field>
              <Field label="Delivered quantity (qtl)" error={errors.deliveredQty}>
                <TextInput
                  inputMode="decimal"
                  value={deliveredQty}
                  onChange={(event) => setDeliveredQty(event.target.value)}
                />
              </Field>
            </div>
            <Field label="Condition of produce">
              <SelectInput
                value={condition}
                onChange={(event) =>
                  setCondition(event.target.value as NonNullable<TransportLoad["pod"]>["condition"])
                }
              >
                <option value="Good">Good · accepted by receiver</option>
                <option value="Short">Short · quantity mismatch</option>
                <option value="Damaged">Damaged · reported at delivery</option>
              </SelectInput>
            </Field>
            <Field label="Notes" hint="Optional">
              <TextArea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Seal number, unloading time, remarks…"
              />
            </Field>
            <Field label="Receiver signature" error={errors.signature} hint="Type full name">
              <TextInput
                value={signature}
                onChange={(event) => {
                  setSignature(event.target.value);
                  setErrors((current) => {
                    const next = { ...current };
                    delete next.signature;
                    return next;
                  });
                }}
                placeholder={receiverName || "Receiver's full name"}
                className="font-serif italic"
              />
            </Field>
            <Button type="submit" size="lg" full>
              <PenLine className="h-4 w-4" /> Sign &amp; complete delivery
            </Button>
          </form>
        </Card>

        <div className="flex flex-col gap-4">
          <DetailSection title="Trip summary">
            <InfoGrid
              items={[
                {
                  label: "Load",
                  value: `${crops[load.crop].label} · ${formatQty(load.qtyQuintal)}`,
                },
                { label: "Route", value: `${load.from} → ${load.to}` },
                { label: "Distance", value: `${load.distanceKm} km` },
                { label: "Vehicle", value: load.vehicle ?? "Truck" },
                { label: "Freight", value: formatINR(load.quote ?? load.payout) },
                {
                  label: "Status",
                  value: <Badge tone={loadTone[load.status]}>{loadLabel[load.status]}</Badge>,
                },
              ]}
            />
          </DetailSection>
          <Card className="p-5">
            <p className="text-[13px] font-bold">What happens next</p>
            <ul className="mt-2 flex flex-col gap-1.5 text-[12px] leading-relaxed text-muted">
              <li>· This load is marked delivered and moves to Trip History.</li>
              <li>
                · A freight payment of {formatINR(load.quote ?? load.payout)} is raised in your
                Payment History.
              </li>
              <li>· The shipper can view your POD and release the simulated escrow payout.</li>
            </ul>
          </Card>
        </div>
      </div>
    </Page>
  );
}

/* ----------------------------------- Drivers ----------------------------------- */

export function DriverManagementScreen() {
  const navigate = useNavigate();
  const { drivers, vehicles } = useStore();
  const available = drivers.filter((driver) => driver.status === "available").length;
  const onTrip = drivers.filter((driver) => driver.status === "on_trip").length;

  const columns: DataColumn<Driver>[] = [
    {
      key: "name",
      header: "Driver",
      primary: true,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mint text-brand dark:text-mintStrong">
            <User className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{row.name}</p>
            <p className="tnum text-[11px] text-muted">
              {row.id} · {row.phone}
            </p>
          </div>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      key: "licenceNo",
      header: "Licence",
      render: (row) => (
        <div>
          <p className="tnum text-[12px] font-medium">{row.licenceNo}</p>
          <p className="text-[11px] text-muted">Valid till {formatDate(row.licenceExpiry)}</p>
        </div>
      ),
      sortValue: (row) => row.licenceNo,
    },
    {
      key: "vehicleId",
      header: "Vehicle",
      render: (row) => {
        const vehicle = vehicles.find((item) => item.id === row.vehicleId);
        return (
          <span className="tnum text-[12.5px]">
            {vehicle ? `${vehicle.number} · ${vehicle.model}` : "Unassigned"}
          </span>
        );
      },
      sortValue: (row) => row.vehicleId ?? "",
    },
    {
      key: "experienceYears",
      header: "Experience",
      render: (row) => <span className="tnum text-[12.5px]">{row.experienceYears} yrs</span>,
      sortValue: (row) => row.experienceYears,
    },
    {
      key: "trips",
      header: "Trips",
      render: (row) => <span className="tnum">{row.trips}</span>,
      sortValue: (row) => row.trips,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge
          tone={
            row.status === "available" ? "success" : row.status === "on_trip" ? "info" : "neutral"
          }
        >
          {row.status === "available"
            ? "Available"
            : row.status === "on_trip"
              ? "On trip"
              : "Off duty"}
        </Badge>
      ),
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="Driver management"
      subtitle="Your driving team with licence validity, assigned vehicle and trip record."
      action={
        <Button size="sm" onClick={() => navigate("/transporter/drivers/new")}>
          <Plus className="h-4 w-4" /> Add driver
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Drivers"
          value={String(drivers.length)}
          hint="On your team"
          icon={<User className="h-4 w-4" />}
        />
        <StatTile
          label="Available"
          value={String(available)}
          hint="Ready for pickup"
          tone="success"
        />
        <StatTile label="On trip" value={String(onTrip)} hint="Currently driving" tone="info" />
        <StatTile
          label="Avg rating"
          value={(
            drivers.reduce((sum, driver) => sum + driver.rating, 0) / Math.max(1, drivers.length)
          ).toFixed(1)}
          hint="From shippers"
          tone="accent"
        />
      </div>

      <DataTable
        rows={drivers}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/transporter/drivers/${row.id}`)}
        searchText={(row) => `${row.name} ${row.phone} ${row.licenceNo} ${row.status}`}
        searchPlaceholder="Search driver, phone or licence"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "available", label: "Available" },
              { value: "on_trip", label: "On trip" },
              { value: "off_duty", label: "Off duty" },
            ],
            getValue: (row) => row.status,
          },
        ]}
        exportName="transporter-drivers"
        empty={{
          title: "No drivers yet",
          body: "Add your first driver with licence details to assign them to vehicles and trips.",
          action: (
            <Button size="sm" onClick={() => navigate("/transporter/drivers/new")}>
              <Plus className="h-4 w-4" /> Add driver
            </Button>
          ),
        }}
      />
    </Page>
  );
}

export function AddDriverScreen() {
  const navigate = useNavigate();
  const { drivers, vehicles, create, makeId, toast } = useStore();

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "name",
        label: "Driver name",
        required: true,
        span: 2,
        placeholder: "e.g. Ravi Kumar",
      },
      {
        name: "phone",
        label: "Phone",
        type: "tel",
        required: true,
        placeholder: "+91 98765 12001",
      },
      {
        name: "licenceNo",
        label: "Licence number",
        required: true,
        placeholder: "e.g. UP85 2022 001234",
      },
      { name: "licenceExpiry", label: "Licence valid till", type: "date", required: true },
      {
        name: "experienceYears",
        label: "Experience (years)",
        type: "number",
        required: true,
        min: 0,
        max: 60,
      },
      {
        name: "vehicleId",
        label: "Assign vehicle",
        type: "select",
        options: [
          { value: "", label: "None" },
          ...vehicles.map((vehicle) => ({
            value: vehicle.id,
            label: `${vehicle.number} · ${vehicle.model}`,
          })),
        ],
        span: 2,
      },
    ],
    [vehicles],
  );

  const form = useForm(
    {
      name: "",
      phone: "",
      licenceNo: "",
      licenceExpiry: addDays(TODAY, 365),
      experienceYears: "",
      vehicleId: "",
    },
    fields,
  );

  const submit = () => {
    if (!form.validate()) return;
    if (form.values.licenceExpiry <= TODAY) {
      form.setErrors((current) => ({
        ...current,
        licenceExpiry: "Licence expiry must be in the future",
      }));
      return;
    }
    const driver: Driver = {
      id: makeId(
        "DRV",
        drivers.map((item) => item.id),
      ),
      name: form.values.name.trim(),
      phone: form.values.phone.trim(),
      licenceNo: form.values.licenceNo.trim(),
      licenceExpiry: form.values.licenceExpiry,
      experienceYears: Number(form.values.experienceYears),
      vehicleId: form.values.vehicleId || undefined,
      status: "available",
      rating: 4.5,
      trips: 0,
      joinedOn: TODAY,
    };
    create("drivers", driver);
    toast(`${driver.name} added to your driver team`);
    navigate("/transporter/drivers");
  };

  return (
    <Page
      title="Add driver"
      subtitle="Register a driver with licence details and optionally assign them to a vehicle."
      extraCrumbs={[
        { label: "Driver management", to: "/transporter/drivers" },
        { label: "Add driver" },
      ]}
    >
      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <FormFields
            fields={fields}
            values={form.values}
            errors={form.errors}
            onChange={form.setValue}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg">
              Add driver
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => navigate("/transporter/drivers")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}

export function DriverDetailsScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { drivers, vehicles, update, remove, toast } = useStore();
  const driver = drivers.find((item) => item.id === id);
  const vehicle = driver?.vehicleId
    ? vehicles.find((item) => item.id === driver.vehicleId)
    : undefined;
  const [editOpen, setEditOpen] = useState(false);

  const fields = useMemo<FormField[]>(
    () => [
      { name: "name", label: "Driver name", required: true, span: 2 },
      { name: "phone", label: "Phone", type: "tel", required: true },
      { name: "licenceNo", label: "Licence number", required: true },
      { name: "licenceExpiry", label: "Licence valid till", type: "date", required: true },
      {
        name: "experienceYears",
        label: "Experience (years)",
        type: "number",
        required: true,
        min: 0,
        max: 60,
      },
    ],
    [],
  );

  const form = useForm(
    {
      name: driver?.name ?? "",
      phone: driver?.phone ?? "",
      licenceNo: driver?.licenceNo ?? "",
      licenceExpiry: driver?.licenceExpiry ?? TODAY,
      experienceYears: driver ? String(driver.experienceYears) : "",
    },
    fields,
  );

  if (!driver) {
    return (
      <Page
        title="Driver not found"
        extraCrumbs={[{ label: "Driver management", to: "/transporter/drivers" }]}
      >
        <EmptyState
          icon={<User className="h-5 w-5" />}
          title="We couldn't find that driver"
          body="The driver may have been removed from your team."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/drivers")}>
              Back to drivers
            </Button>
          }
        />
      </Page>
    );
  }

  const saveEdit = () => {
    if (!form.validate()) return;
    update("drivers", driver.id, {
      name: form.values.name.trim(),
      phone: form.values.phone.trim(),
      licenceNo: form.values.licenceNo.trim(),
      licenceExpiry: form.values.licenceExpiry,
      experienceYears: Number(form.values.experienceYears),
    });
    toast("Driver details updated");
    setEditOpen(false);
  };

  return (
    <Page
      title={driver.name}
      subtitle={`Driver ${driver.id} · ${driver.experienceYears} years experience`}
      extraCrumbs={[
        { label: "Driver management", to: "/transporter/drivers" },
        { label: driver.name },
      ]}
      action={
        <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
          <PenLine className="h-4 w-4" /> Edit driver
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <DetailSection title="Driver profile">
          <InfoGrid
            items={[
              { label: "Phone", value: driver.phone },
              { label: "Licence", value: driver.licenceNo },
              { label: "Licence expiry", value: formatDate(driver.licenceExpiry) },
              { label: "Experience", value: `${driver.experienceYears} years` },
              { label: "Joined", value: formatDate(driver.joinedOn) },
              { label: "Rating", value: driver.rating.toFixed(1) },
              { label: "Trips completed", value: String(driver.trips) },
              {
                label: "Status",
                value: (
                  <Badge
                    tone={
                      driver.status === "available"
                        ? "success"
                        : driver.status === "on_trip"
                          ? "info"
                          : "neutral"
                    }
                  >
                    {driver.status === "available"
                      ? "Available"
                      : driver.status === "on_trip"
                        ? "On trip"
                        : "Off duty"}
                  </Badge>
                ),
              },
            ]}
          />

          <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
            {(["available", "off_duty", "on_trip"] as Driver["status"][]).map((status) => (
              <Button
                key={status}
                size="sm"
                variant={driver.status === status ? "primary" : "outline"}
                disabled={driver.status === status}
                onClick={() => {
                  update("drivers", driver.id, { status });
                  toast(`${driver.name} marked as ${status.replace("_", " ")}`);
                }}
              >
                {status === "available"
                  ? "Set available"
                  : status === "on_trip"
                    ? "Set on trip"
                    : "Set off duty"}
              </Button>
            ))}
          </div>
        </DetailSection>

        <div className="flex flex-col gap-4">
          <DetailSection title="Assigned vehicle">
            {vehicle ? (
              <>
                <InfoGrid
                  columns={1}
                  items={[
                    { label: "Vehicle", value: vehicle.number },
                    { label: "Model", value: vehicle.model },
                    { label: "Capacity", value: formatQty(vehicle.capacityQuintal) },
                  ]}
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() => navigate(`/transporter/fleet/${vehicle.id}`)}
                >
                  View vehicle
                </Button>
              </>
            ) : (
              <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
                No vehicle assigned yet. Choose one below to assign this driver.
              </p>
            )}
            <div className="mt-3">
              <Field label="Assign vehicle">
                <SelectInput
                  value={driver.vehicleId ?? ""}
                  onChange={(event) => {
                    update("drivers", driver.id, { vehicleId: event.target.value || undefined });
                    toast(event.target.value ? "Vehicle assigned" : "Vehicle unassigned", "info");
                  }}
                >
                  <option value="">Unassigned</option>
                  {vehicles.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.number} · {item.model}
                    </option>
                  ))}
                </SelectInput>
              </Field>
            </div>
          </DetailSection>
          <Card className="p-4">
            <p className="text-[13px] font-bold">Remove from team</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Removing a driver keeps their past trips in your records but frees the assigned
              vehicle.
            </p>
            <Button
              size="sm"
              variant="danger"
              className="mt-3"
              onClick={() => {
                remove("drivers", driver.id);
                toast(`${driver.name} removed from team`, "info");
                navigate("/transporter/drivers");
              }}
            >
              Remove driver
            </Button>
          </Card>
        </div>
      </div>

      <Sheet
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit driver"
        subtitle={driver.name}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            saveEdit();
          }}
        >
          <FormFields
            fields={fields}
            values={form.values}
            errors={form.errors}
            onChange={form.setValue}
          />
          <Button type="submit" full size="lg">
            Save driver details
          </Button>
        </form>
      </Sheet>
    </Page>
  );
}

/* ------------------------------------ Fleet ------------------------------------ */

export function AddVehicleScreen() {
  const navigate = useNavigate();
  const { addVehicle, toast } = useStore();

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "number",
        label: "Vehicle number",
        required: true,
        span: 2,
        placeholder: "e.g. UP-85 AT 4412",
      },
      {
        name: "model",
        label: "Make & model",
        required: true,
        span: 2,
        placeholder: "e.g. Tata 407 Gold",
      },
      {
        name: "capacityQuintal",
        label: "Capacity (qtl)",
        type: "number",
        required: true,
        min: 1,
        span: 2,
        placeholder: "e.g. 90",
      },
    ],
    [],
  );

  const form = useForm({ number: "", model: "", capacityQuintal: "" }, fields);

  const submit = () => {
    if (!form.validate()) return;
    addVehicle({
      number: form.values.number.trim().toUpperCase(),
      model: form.values.model.trim(),
      capacityQuintal: Number(form.values.capacityQuintal),
    });
    toast(`${form.values.number.trim().toUpperCase()} added to fleet`);
    navigate("/transporter/fleet");
  };

  return (
    <Page
      title="Add vehicle"
      subtitle="Register a truck with its number, model and carrying capacity to start accepting loads."
      extraCrumbs={[{ label: "Fleet", to: "/transporter/fleet" }, { label: "Add vehicle" }]}
    >
      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <FormFields
            fields={fields}
            values={form.values}
            errors={form.errors}
            onChange={form.setValue}
            columns={1}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg">
              Add vehicle
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => navigate("/transporter/fleet")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}

export function EditVehicleScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { vehicles, updateVehicle, toast } = useStore();
  const vehicle = vehicles.find((item) => item.id === id);

  const fields = useMemo<FormField[]>(
    () => [
      { name: "number", label: "Vehicle number", required: true, span: 2 },
      { name: "model", label: "Make & model", required: true, span: 2 },
      {
        name: "capacityQuintal",
        label: "Capacity (qtl)",
        type: "number",
        required: true,
        min: 1,
        span: 2,
      },
    ],
    [],
  );

  const form = useForm(
    {
      number: vehicle?.number ?? "",
      model: vehicle?.model ?? "",
      capacityQuintal: vehicle ? String(vehicle.capacityQuintal) : "",
    },
    fields,
  );

  if (!vehicle) {
    return (
      <Page title="Vehicle not found" extraCrumbs={[{ label: "Fleet", to: "/transporter/fleet" }]}>
        <EmptyState
          icon={<Truck className="h-5 w-5" />}
          title="We couldn't find that vehicle"
          body="It may have been removed from your fleet."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/fleet")}>
              Back to fleet
            </Button>
          }
        />
      </Page>
    );
  }

  const submit = () => {
    if (!form.validate()) return;
    updateVehicle(vehicle.id, {
      number: form.values.number.trim().toUpperCase(),
      model: form.values.model.trim(),
      capacityQuintal: Number(form.values.capacityQuintal),
    });
    toast(`${form.values.number.trim().toUpperCase()} updated`);
    navigate(`/transporter/fleet/${vehicle.id}`);
  };

  return (
    <Page
      title={`Edit vehicle · ${vehicle.number}`}
      subtitle="Update the registration number, model or carrying capacity."
      extraCrumbs={[
        { label: "Fleet", to: "/transporter/fleet" },
        { label: vehicle.number, to: `/transporter/fleet/${vehicle.id}` },
        { label: "Edit" },
      ]}
    >
      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <FormFields
            fields={fields}
            values={form.values}
            errors={form.errors}
            onChange={form.setValue}
            columns={1}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg">
              Save vehicle
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => navigate(`/transporter/fleet/${vehicle.id}`)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}

export function VehicleDetailsScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { vehicles, drivers, setVehicleStatus, toast } = useStore();
  const vehicle = vehicles.find((item) => item.id === id);

  if (!vehicle) {
    return (
      <Page title="Vehicle not found" extraCrumbs={[{ label: "Fleet", to: "/transporter/fleet" }]}>
        <EmptyState
          icon={<Truck className="h-5 w-5" />}
          title="We couldn't find that vehicle"
          body="It may have been removed from your fleet."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/fleet")}>
              Back to fleet
            </Button>
          }
        />
      </Page>
    );
  }

  const assignedDriver = drivers.find((driver) => driver.vehicleId === vehicle.id);
  const statusLabel =
    vehicle.status === "available"
      ? "Available"
      : vehicle.status === "on_trip"
        ? "On trip"
        : "In maintenance";

  return (
    <Page
      title={vehicle.number}
      subtitle={`${vehicle.model} · ${formatQty(vehicle.capacityQuintal)} capacity`}
      extraCrumbs={[{ label: "Fleet", to: "/transporter/fleet" }, { label: vehicle.number }]}
      action={
        <>
          <Badge
            tone={
              vehicle.status === "available"
                ? "success"
                : vehicle.status === "on_trip"
                  ? "info"
                  : "warning"
            }
          >
            {statusLabel}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate(`/transporter/fleet/${vehicle.id}/edit`)}
          >
            <PenLine className="h-4 w-4" /> Edit vehicle
          </Button>
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <DetailSection title="Vehicle details">
          <InfoGrid
            items={[
              { label: "Registration number", value: vehicle.number },
              { label: "Make & model", value: vehicle.model },
              { label: "Capacity", value: formatQty(vehicle.capacityQuintal) },
              { label: "Status", value: statusLabel },
              {
                label: "Assigned driver",
                value: assignedDriver ? assignedDriver.name : "Unassigned",
              },
              { label: "Vehicle ID", value: vehicle.id },
            ]}
          />
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
            {(["available", "maintenance", "on_trip"] as Vehicle["status"][]).map((status) => (
              <Button
                key={status}
                size="sm"
                variant={vehicle.status === status ? "primary" : "outline"}
                disabled={vehicle.status === status}
                onClick={() => {
                  setVehicleStatus(vehicle.id, status);
                  toast(`${vehicle.number} marked as ${status.replace("_", " ")}`);
                }}
              >
                {status === "available"
                  ? "Available"
                  : status === "maintenance"
                    ? "In maintenance"
                    : "On trip"}
              </Button>
            ))}
          </div>
        </DetailSection>

        <div className="flex flex-col gap-4">
          <DetailSection title="Driver">
            {assignedDriver ? (
              <>
                <InfoGrid
                  columns={1}
                  items={[
                    { label: "Name", value: assignedDriver.name },
                    { label: "Phone", value: assignedDriver.phone },
                    { label: "Licence", value: assignedDriver.licenceNo },
                  ]}
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() => navigate(`/transporter/drivers/${assignedDriver.id}`)}
                >
                  View driver
                </Button>
              </>
            ) : (
              <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
                No driver assigned. Assign one from the Driver Management screen.
              </p>
            )}
          </DetailSection>
          <Card className="p-4">
            <p className="text-[13px] font-bold">Capacity planning</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Loads up to {formatQty(vehicle.capacityQuintal)} can be assigned to this vehicle.
              Check{" "}
              <Link
                to="/transporter/loads"
                className="font-semibold text-brand dark:text-mintStrong"
              >
                open loads
              </Link>{" "}
              that match.
            </p>
          </Card>
        </div>
      </div>
    </Page>
  );
}

/* -------------------------------- Payment details ------------------------------ */

export function TransporterPaymentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { payments, transactions, update, create, makeId, toast } = useStore();
  const payment = payments.find((item) => item.id === id && item.role === "transporter");

  if (!payment) {
    return (
      <Page
        title="Payment not found"
        extraCrumbs={[{ label: "Payment history", to: "/transporter/payments" }]}
      >
        <EmptyState
          icon={<Wallet className="h-5 w-5" />}
          title="We couldn't find that payment"
          body="It may belong to another workspace."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/payments")}>
              Back to payments
            </Button>
          }
        />
      </Page>
    );
  }

  const markReceived = () => {
    update("payments", payment.id, { status: "paid", paidOn: TODAY });
    const latestBalance = transactions.find((item) => item.role === "transporter")?.balance ?? 0;
    create("transactions", {
      id: makeId(
        "TXN",
        transactions.map((item) => item.id),
      ),
      role: "transporter",
      date: TODAY,
      description: `Received from ${payment.party}`,
      reference: payment.reference,
      direction: "credit",
      amount: payment.amount,
      balance: latestBalance + payment.amount,
      status: "completed",
    });
    toast(`Payment ${payment.id} marked as received`);
  };

  return (
    <Page
      title={`Freight payment ${payment.id}`}
      subtitle={payment.note}
      extraCrumbs={[
        { label: "Payment history", to: "/transporter/payments" },
        { label: payment.id },
      ]}
      action={
        <Badge
          tone={
            payment.status === "paid"
              ? "success"
              : payment.status === "failed"
                ? "danger"
                : "warning"
          }
        >
          {payment.status === "paid"
            ? "Paid"
            : payment.status === "processing"
              ? "Processing"
              : payment.status === "failed"
                ? "Failed"
                : "Pending"}
        </Badge>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <DetailSection title="Payment details">
          <InfoGrid
            items={[
              { label: "Party", value: payment.party },
              { label: "Amount", value: formatINR(payment.amount) },
              { label: "Method", value: payment.method },
              { label: "Reference", value: payment.reference },
              { label: "Due date", value: formatDate(payment.dueDate) },
              {
                label: "Settled on",
                value: payment.paidOn ? formatDate(payment.paidOn) : "Not settled yet",
              },
            ]}
          />
          {payment.status === "pending" || payment.status === "processing" ? (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
              <Button onClick={markReceived}>
                <CheckCircle2 className="h-4 w-4" /> Mark as received
              </Button>
              <Button variant="outline" onClick={() => navigate("/transporter/payments")}>
                All payments
              </Button>
            </div>
          ) : null}
        </DetailSection>
        <DetailSection title="Linked trip">
          <InfoGrid
            columns={1}
            items={[
              { label: "Load / request", value: payment.reference },
              { label: "Note", value: payment.note },
              {
                label: "Direction",
                value: payment.direction === "incoming" ? "Incoming freight" : "Outgoing expense",
              },
            ]}
          />
          <Link
            to="/transporter/history"
            className="mt-3 inline-block text-[12.5px] font-semibold text-brand dark:text-mintStrong"
          >
            View trip history
          </Link>
        </DetailSection>
      </div>
    </Page>
  );
}

/* ---------------------------------- Documents ---------------------------------- */

function documentStatus(expiresOn: string): TransportDocument["status"] {
  if (expiresOn < TODAY) return "expired";
  if (expiresOn <= addDays(TODAY, 45)) return "expiring";
  return "valid";
}

export function DocumentsScreen() {
  const { documents, create, makeId, toast } = useStore();
  const [open, setOpen] = useState(false);

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "title",
        label: "Document title",
        required: true,
        span: 2,
        placeholder: "e.g. Vehicle insurance · UP-85 AT 4412",
      },
      {
        name: "owner",
        label: "Vehicle or driver",
        required: true,
        span: 2,
        placeholder: "e.g. Tata 407 Gold",
      },
      {
        name: "number",
        label: "Document number",
        required: true,
        span: 2,
        placeholder: "e.g. POL-88213-2026",
      },
      { name: "expiresOn", label: "Valid till", type: "date", required: true, span: 2 },
    ],
    [],
  );

  const form = useForm(
    { title: "", owner: "", number: "", expiresOn: addDays(TODAY, 365) },
    fields,
  );

  const valid = documents.filter((doc) => documentStatus(doc.expiresOn) === "valid").length;
  const expiring = documents.filter((doc) => documentStatus(doc.expiresOn) === "expiring").length;
  const expired = documents.filter((doc) => documentStatus(doc.expiresOn) === "expired").length;

  const submit = () => {
    if (!form.validate()) return;
    const doc: TransportDocument = {
      id: makeId(
        "DOC",
        documents.map((item) => item.id),
      ),
      title: form.values.title.trim(),
      owner: form.values.owner.trim(),
      number: form.values.number.trim(),
      expiresOn: form.values.expiresOn,
      status: documentStatus(form.values.expiresOn),
    };
    create("documents", doc);
    toast(`${doc.title} added to documents`);
    setOpen(false);
    form.reset();
  };

  const columns: DataColumn<TransportDocument>[] = [
    {
      key: "title",
      header: "Document",
      primary: true,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mint text-brand dark:text-mintStrong">
            <FileText className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{row.title}</p>
            <p className="tnum text-[11px] text-muted">{row.number}</p>
          </div>
        </div>
      ),
      sortValue: (row) => row.title,
    },
    {
      key: "owner",
      header: "Vehicle / driver",
      render: (row) => <span className="text-[12.5px]">{row.owner}</span>,
      sortValue: (row) => row.owner,
    },
    {
      key: "expiresOn",
      header: "Valid till",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.expiresOn)}</span>,
      sortValue: (row) => row.expiresOn,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const status = documentStatus(row.expiresOn);
        return (
          <Badge
            tone={status === "valid" ? "success" : status === "expiring" ? "warning" : "danger"}
          >
            {status === "valid" ? "Valid" : status === "expiring" ? "Expiring soon" : "Expired"}
          </Badge>
        );
      },
      sortValue: (row) => documentStatus(row.expiresOn),
    },
  ];

  return (
    <Page
      title="Documents & compliance"
      subtitle="Vehicle and driver documents with expiry reminders so every trip stays compliant."
      action={
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Add document
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Documents"
          value={String(documents.length)}
          hint="On file"
          icon={<FileText className="h-4 w-4" />}
        />
        <StatTile label="Valid" value={String(valid)} hint="No action needed" tone="success" />
        <StatTile
          label="Expiring soon"
          value={String(expiring)}
          hint="Within 45 days"
          tone="accent"
        />
        <StatTile
          label="Expired"
          value={String(expired)}
          hint="Renew before next trip"
          tone="info"
        />
      </div>

      <DataTable
        rows={documents}
        columns={columns}
        rowKey={(row) => row.id}
        searchText={(row) => `${row.title} ${row.owner} ${row.number}`}
        searchPlaceholder="Search document, vehicle or number"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: [
              { value: "valid", label: "Valid" },
              { value: "expiring", label: "Expiring soon" },
              { value: "expired", label: "Expired" },
            ],
            getValue: (row) => documentStatus(row.expiresOn),
          },
        ]}
        exportName="transporter-documents"
        empty={{
          title: "No documents on file",
          body: "Add RC, insurance, permit, fitness and licence documents to track expiries.",
          action: (
            <Button size="sm" onClick={() => setOpen(true)}>
              Add document
            </Button>
          ),
        }}
      />

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Add document"
        subtitle="Document status is calculated from the expiry date."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <FormFields
            fields={fields}
            values={form.values}
            errors={form.errors}
            onChange={form.setValue}
            columns={1}
          />
          <Button type="submit" full size="lg">
            Save document
          </Button>
        </form>
      </Sheet>
    </Page>
  );
}

/* ------------------------------- Live trip tracking ------------------------------ */

export function LiveTripTrackingScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { loads, advanceLoad, toast } = useStore();
  const load = loads.find((item) => item.id === id);

  if (!load) {
    return (
      <Page
        title="Trip not found"
        extraCrumbs={[{ label: "Delivery schedule", to: "/transporter/deliveries" }]}
      >
        <EmptyState
          icon={<Route className="h-5 w-5" />}
          title="We couldn't find that trip"
          body="The load may not be assigned to your fleet."
          action={
            <Button size="sm" onClick={() => navigate("/transporter/deliveries")}>
              Back to deliveries
            </Button>
          }
        />
      </Page>
    );
  }

  const steps =
    load.milestones && load.milestones.length > 0
      ? load.milestones
      : [
          {
            label: "Trip accepted",
            time: formatDate(load.pickupDate),
            done: load.status !== "open" && load.status !== "quoted",
          },
          {
            label: "Picked up",
            time: load.pickupDate,
            done: load.status === "in_transit" || load.status === "delivered",
          },
          {
            label: "In transit",
            time: "Live GPS simulated",
            done: load.status === "in_transit" || load.status === "delivered",
          },
          { label: "Delivered", time: "Proof of delivery", done: load.status === "delivered" },
        ];

  const nextAction =
    load.status === "accepted"
      ? "Confirm pickup"
      : load.status === "in_transit"
        ? "Mark delivered"
        : null;

  return (
    <Page
      title={`Live tracking · ${load.id}`}
      subtitle={`${load.from} → ${load.to} · ${crops[load.crop].label} ${formatQty(load.qtyQuintal)}`}
      extraCrumbs={[
        { label: "Delivery schedule", to: "/transporter/deliveries" },
        { label: load.id },
        { label: "Tracking" },
      ]}
      action={<Badge tone={loadTone[load.status]}>{loadLabel[load.status]}</Badge>}
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                Current position
              </p>
              <p className="mt-1 text-[15px] font-bold">
                {load.status === "delivered"
                  ? `Delivered at ${load.to}`
                  : load.status === "in_transit"
                    ? `On the way to ${load.to}`
                    : `Pickup at ${load.from}`}
              </p>
              <p className="tnum mt-1 text-[12px] text-muted">
                {load.distanceKm} km · {load.vehicle ?? "Truck"} ·{" "}
                {formatINR(load.quote ?? load.payout)} freight
              </p>
            </div>
            <Badge tone={loadTone[load.status]}>{loadLabel[load.status]}</Badge>
          </div>
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-muted">
              <span>Progress</span>
              <span className="tnum font-semibold text-ink">{load.progress ?? 0}%</span>
            </div>
            <Progress
              value={load.progress ?? 0}
              tone={load.status === "delivered" ? "brand" : "accent"}
            />
          </div>

          <div className="mt-5 flex items-center gap-3 rounded-2xl bg-surface2/70 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-brand shadow-card dark:text-mintStrong">
              <MapPin className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold">
                {load.from} → {load.to}
              </p>
              <p className="tnum text-[11.5px] text-muted">
                Pickup {formatDate(load.pickupDate)} · Delivery ETA{" "}
                {formatDate(addDays(load.pickupDate, 1))}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {nextAction ? (
              <Button
                onClick={() => {
                  advanceLoad(load.id);
                  toast(
                    nextAction === "Confirm pickup"
                      ? `${load.id} picked up · now in transit`
                      : `${load.id} marked delivered`,
                  );
                }}
              >
                <CheckCircle2 className="h-4 w-4" /> {nextAction}
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => navigate(`/transporter/jobs/${load.id}`)}>
              Job details
            </Button>
            {load.status === "in_transit" ? (
              <Button variant="secondary" onClick={() => navigate(`/transporter/pod/${load.id}`)}>
                <ClipboardCheck className="h-4 w-4" /> Capture POD
              </Button>
            ) : null}
          </div>
        </Card>

        <DetailSection title="Trip milestones">
          <Timeline steps={steps} />
        </DetailSection>
      </div>
    </Page>
  );
}
