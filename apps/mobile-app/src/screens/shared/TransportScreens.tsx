import { CheckCircle2, MapPin, Navigation, Plus, Route, Truck, User } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Badge, Button, Card, EmptyState, Progress, Sheet, StatTile } from "../../components/ui";
import { cropKeys, crops, TODAY } from "../../data/mock";
import { addDays, formatDate, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type { TransportRequest, TransportRequestStatus } from "../../types";
import { DataTable, type DataColumn } from "./DataTable";
import { DetailSection, InfoGrid, Timeline } from "./Detail";
import { FormFields, useForm, type FormField } from "./Form";
import { Page } from "./Page";

const requestTone: Record<
  TransportRequestStatus,
  "info" | "brand" | "accent" | "success" | "danger"
> = {
  open: "info",
  assigned: "brand",
  in_transit: "accent",
  delivered: "success",
  cancelled: "danger",
};

const requestLabel: Record<TransportRequestStatus, string> = {
  open: "Open",
  assigned: "Assigned",
  in_transit: "In transit",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const vehicleTypes: TransportRequest["vehicleType"][] = ["Truck", "Container", "Tempo", "Reefer"];

/* ------------------------------ Transport requests ----------------------------- */

export function TransportRequestsScreen({ basePath }: { basePath: string }) {
  const navigate = useNavigate();
  const { transportRequests, profile, role, create, makeId, toast } = useStore();
  const [open, setOpen] = useState(false);

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "crop",
        label: "Produce",
        type: "select",
        required: true,
        options: cropKeys.map((key) => ({ value: key, label: crops[key].label })),
      },
      {
        name: "vehicleType",
        label: "Vehicle type",
        type: "select",
        required: true,
        options: vehicleTypes.map((item) => ({ value: item, label: item })),
      },
      {
        name: "qtyQuintal",
        label: "Quantity (qtl)",
        type: "number",
        required: true,
        min: 1,
        placeholder: "e.g. 120",
      },
      {
        name: "distanceKm",
        label: "Distance (km)",
        type: "number",
        required: true,
        min: 1,
        placeholder: "e.g. 62",
      },
      {
        name: "pickup",
        label: "Pickup location",
        required: true,
        span: 2,
        placeholder: "e.g. Chhata, Mathura",
      },
      {
        name: "drop",
        label: "Drop location",
        required: true,
        span: 2,
        placeholder: "e.g. Agra Mandi",
      },
      { name: "pickupDate", label: "Pickup date", type: "date", required: true },
      { name: "deliveryDate", label: "Delivery date", type: "date", required: true },
      {
        name: "budget",
        label: "Budget (₹)",
        type: "number",
        required: true,
        span: 2,
        min: 500,
        placeholder: "e.g. 18000",
      },
    ],
    [],
  );

  const form = useForm(
    {
      crop: "wheat",
      vehicleType: "Truck",
      qtyQuintal: "",
      distanceKm: "",
      pickup: profile?.place ?? "",
      drop: "",
      pickupDate: addDays(TODAY, 3),
      deliveryDate: addDays(TODAY, 4),
      budget: "",
    },
    fields,
  );
  const [formError, setFormError] = useState("");

  const scoped = useMemo(
    () => transportRequests.filter((item) => item.requestedByRole === role),
    [transportRequests, role],
  );

  if (!role || !profile) return null;

  const submit = () => {
    setFormError("");
    if (!form.validate()) return;
    if (form.values.deliveryDate < form.values.pickupDate) {
      form.setErrors((current) => ({
        ...current,
        deliveryDate: "Delivery must be on or after pickup",
      }));
      return;
    }
    const id = makeId(
      "TR",
      transportRequests.map((item) => item.id),
    );
    const request: TransportRequest = {
      id,
      crop: form.values.crop as TransportRequest["crop"],
      qtyQuintal: Number(form.values.qtyQuintal),
      pickup: form.values.pickup.trim(),
      drop: form.values.drop.trim(),
      distanceKm: Number(form.values.distanceKm),
      pickupDate: form.values.pickupDate,
      deliveryDate: form.values.deliveryDate,
      vehicleType: form.values.vehicleType as TransportRequest["vehicleType"],
      budget: Number(form.values.budget),
      status: "open",
      requestedBy: profile.person,
      requestedByRole: role,
      progress: 0,
      mine: true,
      milestones: [
        { label: "Request posted", time: `${formatDate(TODAY)} · just now`, done: true },
        { label: "Waiting for transport quotes", time: "No offers yet", done: false },
      ],
    };
    create("transportRequests", request);
    toast(`Transport request ${id} posted`);
    setOpen(false);
    form.reset();
    navigate(`${basePath}/transport/${id}`);
  };

  const active = scoped.filter(
    (item) => item.status === "open" || item.status === "assigned" || item.status === "in_transit",
  );
  const inTransit = scoped.filter((item) => item.status === "in_transit").length;
  const openCount = scoped.filter((item) => item.status === "open").length;
  const totalBudget = scoped
    .filter((item) => item.status !== "cancelled")
    .reduce((sum, item) => sum + item.budget, 0);

  const columns: DataColumn<TransportRequest>[] = [
    {
      key: "route",
      header: "Route",
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold">
            {row.pickup} → {row.drop}
          </p>
          <p className="text-[11px] text-muted">
            {row.id} · {row.distanceKm} km · {row.vehicleType}
          </p>
        </div>
      ),
      sortValue: (row) => row.drop,
      csv: (row) => `${row.pickup} → ${row.drop}`,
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
      header: "Pickup",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.pickupDate)}</span>,
      sortValue: (row) => row.pickupDate,
    },
    {
      key: "budget",
      header: "Budget",
      render: (row) => <span className="tnum font-semibold">{formatINR(row.budget)}</span>,
      sortValue: (row) => row.budget,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <Badge tone={requestTone[row.status]}>{requestLabel[row.status]}</Badge>,
      sortValue: (row) => row.status,
    },
  ];

  return (
    <Page
      title="Transport requests"
      subtitle="Post loads, collect transporter quotes and track pickups and deliveries."
      action={
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> New request
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Active requests"
          value={String(active.length)}
          hint="Open, assigned or moving"
          icon={<Truck className="h-4 w-4" />}
        />
        <StatTile
          label="Open for quotes"
          value={String(openCount)}
          hint="Awaiting transporters"
          tone="accent"
          icon={<Route className="h-4 w-4" />}
        />
        <StatTile
          label="In transit"
          value={String(inTransit)}
          hint="On the road right now"
          tone="info"
          icon={<Navigation className="h-4 w-4" />}
        />
        <StatTile
          label="Committed budget"
          value={formatINR(totalBudget)}
          hint="Across all live requests"
          tone="success"
        />
      </div>

      <DataTable
        rows={scoped}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`${basePath}/transport/${row.id}`)}
        searchText={(row) =>
          `${row.id} ${row.pickup} ${row.drop} ${crops[row.crop].label} ${row.status}`
        }
        searchPlaceholder="Search route, ID or produce"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: (
              [
                "open",
                "assigned",
                "in_transit",
                "delivered",
                "cancelled",
              ] as TransportRequestStatus[]
            ).map((status) => ({ value: status, label: requestLabel[status] })),
            getValue: (row) => row.status,
          },
        ]}
        exportName={`${role}-transport-requests`}
        empty={{
          title: "No transport requests yet",
          body: "Post your first load with pickup, drop, dates and budget to receive transporter quotes.",
          action: (
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> New request
            </Button>
          ),
        }}
      />

      <Sheet
        open={open}
        onClose={() => {
          setOpen(false);
          setFormError("");
        }}
        title="New transport request"
        subtitle="Transporters will see this load and send quotes. Freight is simulated in this demo."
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
          />
          {formError ? (
            <p
              role="alert"
              className="rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12.5px] font-medium text-danger"
            >
              {formError}
            </p>
          ) : null}
          <Button type="submit" size="lg" full>
            Post request
          </Button>
        </form>
      </Sheet>
    </Page>
  );
}

/* ------------------------------ Transport tracking ----------------------------- */

export function TransportTrackingScreen({ basePath }: { basePath: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { transportRequests, transportOffers, update, toast } = useStore();
  const request = transportRequests.find((item) => item.id === id);

  if (!request) {
    return (
      <Page
        title="Request not found"
        extraCrumbs={[{ label: "Transport", to: `${basePath}/transport` }]}
      >
        <EmptyState
          icon={<Truck className="h-5 w-5" />}
          title="We couldn't find that transport request"
          body="It may have been removed or belongs to a different workspace."
          action={
            <Button size="sm" onClick={() => navigate(`${basePath}/transport`)}>
              Back to transport
            </Button>
          }
        />
      </Page>
    );
  }

  const offers = transportOffers.filter((offer) => offer.requestId === request.id);
  const steps = request.milestones ?? [];

  const acceptOffer = (offerId: string) => {
    const offer = offers.find((item) => item.id === offerId);
    if (!offer) return;
    update("transportRequests", request.id, {
      status: "assigned",
      budget: offer.amount,
      progress: 10,
      driverName: offer.transporter,
      vehicleNumber: offer.vehicleNumber,
      milestones: [
        { label: "Request posted", time: formatDate(request.pickupDate), done: true },
        {
          label: "Transporter assigned",
          time: `${offer.transporter} · ₹${offer.amount.toLocaleString("en-IN")}`,
          done: true,
        },
        { label: "Picked up", time: `Scheduled ${formatDate(request.pickupDate)}`, done: false },
        { label: "Delivered", time: `ETA ${formatDate(request.deliveryDate)}`, done: false },
      ],
    });
    update("transportOffers", offer.id, { status: "accepted" });
    offers
      .filter((item) => item.id !== offer.id && item.status === "pending")
      .forEach((item) => update("transportOffers", item.id, { status: "declined" }));
    toast(`Quote from ${offer.transporter} accepted`);
  };

  const advance = () => {
    if (request.status === "assigned") {
      update("transportRequests", request.id, {
        status: "in_transit",
        progress: 55,
        milestones: steps.map((step, index) => ({
          ...step,
          done: index <= 2,
          time: index === 2 ? "Picked up · just now" : step.time,
        })),
      });
      toast("Load marked as picked up · in transit");
      return;
    }
    if (request.status === "in_transit") {
      update("transportRequests", request.id, {
        status: "delivered",
        progress: 100,
        milestones: steps.map((step) => ({ ...step, done: true })),
      });
      toast(`${request.id} delivered`);
    }
  };

  return (
    <Page
      title={`Tracking ${request.id}`}
      subtitle={`${request.pickup} → ${request.drop} · ${formatQty(request.qtyQuintal)} ${crops[request.crop].label}`}
      extraCrumbs={[{ label: "Transport", to: `${basePath}/transport` }, { label: request.id }]}
      action={<Badge tone={requestTone[request.status]}>{requestLabel[request.status]}</Badge>}
    >
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Route
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-[15px] font-bold">
                  {request.pickup}{" "}
                  <Navigation className="h-4 w-4 text-brand dark:text-mintStrong" /> {request.drop}
                </p>
                <p className="tnum mt-1 text-[12px] text-muted">
                  {request.distanceKm} km · {request.vehicleType} · {formatINR(request.budget)}{" "}
                  budget
                </p>
              </div>
              <Badge tone="brand">{request.vehicleType}</Badge>
            </div>

            {request.status !== "open" && request.status !== "cancelled" ? (
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-muted">
                  <span>Journey progress</span>
                  <span className="tnum font-semibold text-ink">{request.progress ?? 0}%</span>
                </div>
                <Progress
                  value={request.progress ?? 0}
                  tone={request.status === "delivered" ? "brand" : "accent"}
                />
              </div>
            ) : null}

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-surface2/70 p-4 text-[12.5px]">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  <MapPin className="h-3.5 w-3.5" /> Pickup
                </p>
                <p className="mt-1 font-semibold">{formatDate(request.pickupDate)}</p>
                <p className="text-muted">{request.pickup}</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  <MapPin className="h-3.5 w-3.5" /> Delivery
                </p>
                <p className="mt-1 font-semibold">{formatDate(request.deliveryDate)}</p>
                <p className="text-muted">{request.drop}</p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {request.status === "assigned" ? (
                <Button onClick={advance}>
                  <CheckCircle2 className="h-4 w-4" /> Mark picked up
                </Button>
              ) : null}
              {request.status === "in_transit" ? (
                <Button onClick={advance}>
                  <CheckCircle2 className="h-4 w-4" /> Mark delivered
                </Button>
              ) : null}
              {request.status === "open" ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    update("transportRequests", request.id, { status: "cancelled" });
                    toast(`${request.id} cancelled`, "info");
                  }}
                >
                  Cancel request
                </Button>
              ) : null}
            </div>
          </Card>

          {request.status === "open" ? (
            <DetailSection
              title={`Transporter quotes (${offers.filter((offer) => offer.status === "pending").length})`}
            >
              {offers.filter((offer) => offer.status === "pending").length === 0 ? (
                <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
                  No quotes yet. Transporters nearby will see this load and respond. You can also
                  check back shortly.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {offers
                    .filter((offer) => offer.status === "pending")
                    .map((offer) => (
                      <div
                        key={offer.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/70 p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold">{offer.transporter}</p>
                          <p className="tnum text-[11.5px] text-muted">
                            {offer.vehicleNumber} · ETA {offer.etaHours} h
                            {offer.note ? ` · ${offer.note}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="tnum text-[15px] font-bold">
                            {formatINR(offer.amount)}
                          </span>
                          <Button size="sm" onClick={() => acceptOffer(offer.id)}>
                            Accept quote
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </DetailSection>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          {request.status !== "open" && request.status !== "cancelled" ? (
            <DetailSection title="Assigned transporter">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
                  <User className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-bold">
                    {request.driverName ?? "Transporter assigned"}
                  </p>
                  <p className="tnum truncate text-[12px] text-muted">
                    {request.vehicleNumber ?? "Vehicle details pending"}
                  </p>
                </div>
              </div>
              <div className="mt-3">
                <InfoGrid
                  items={[
                    { label: "Agreed freight", value: formatINR(request.budget) },
                    {
                      label: "Load",
                      value: `${crops[request.crop].label} · ${formatQty(request.qtyQuintal)}`,
                    },
                  ]}
                />
              </div>
            </DetailSection>
          ) : null}

          <DetailSection title="Milestones">
            {steps.length > 0 ? (
              <Timeline steps={steps} />
            ) : (
              <p className="text-[12.5px] text-muted">
                Milestones appear once a transporter is assigned.
              </p>
            )}
          </DetailSection>
        </div>
      </div>
    </Page>
  );
}
