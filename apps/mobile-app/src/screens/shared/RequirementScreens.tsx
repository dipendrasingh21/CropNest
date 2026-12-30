import { CheckCircle2, ClipboardList, Plus, Search, Send } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Sheet,
  StatTile,
  TextInput,
} from "../../components/ui";
import { cropKeys, crops, TODAY } from "../../data/mock";
import { requirementStatusLabel, requirementStatusTone } from "../../lib/finance";
import { addDays, formatDate, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type { CropKey, Requirement } from "../../types";
import { DataTable, type DataColumn } from "./DataTable";
import { DetailSection, InfoGrid } from "./Detail";
import { FormFields, useForm, type FormField } from "./Form";
import { Page } from "./Page";

const cropOptions = cropKeys.map((key) => ({ value: key, label: crops[key].label }));
const gradeOptions = ["A+", "A", "B", "C"].map((grade) => ({
  value: grade,
  label: `Grade ${grade}`,
}));

/* ------------------------- My requirements (buyer) ------------------------- */

export function RequirementsListScreen() {
  const navigate = useNavigate();
  const { requirements, profile } = useStore();
  const mine = requirements.filter((item) => item.org === profile?.org);

  const statuses = ["open", "in_negotiation", "fulfilled", "closed"] as Requirement["status"][];

  const columns: DataColumn<Requirement>[] = [
    {
      key: "title",
      header: "Requirement",
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="text-[13px] font-semibold">{row.title}</p>
          <p className="text-[11px] text-muted">
            {row.id} · created {formatDate(row.createdAt)}
          </p>
        </div>
      ),
      sortValue: (row) => row.title,
    },
    {
      key: "crop",
      header: "Produce",
      render: (row) => (
        <span className="text-[12.5px]">
          {crops[row.crop].label} · {row.variety}
        </span>
      ),
      sortValue: (row) => crops[row.crop].label,
    },
    {
      key: "qtyQuintal",
      header: "Quantity",
      render: (row) => <span className="tnum">{formatQty(row.qtyQuintal)}</span>,
      sortValue: (row) => row.qtyQuintal,
    },
    {
      key: "maxPricePerQuintal",
      header: "Max price",
      render: (row) => <span className="tnum">{formatINR(row.maxPricePerQuintal)}/qtl</span>,
      sortValue: (row) => row.maxPricePerQuintal,
    },
    {
      key: "deliveryBy",
      header: "Delivery by",
      render: (row) => <span className="tnum text-[12.5px]">{formatDate(row.deliveryBy)}</span>,
      sortValue: (row) => row.deliveryBy,
    },
    {
      key: "bidsCount",
      header: "Quotes",
      render: (row) => <span className="tnum">{row.bidsCount}</span>,
      sortValue: (row) => row.bidsCount,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={requirementStatusTone[row.status]}>{requirementStatusLabel[row.status]}</Badge>
      ),
      sortValue: (row) => row.status,
    },
  ];

  if (!profile) return null;

  const open = mine.filter((item) => item.status === "open" || item.status === "in_negotiation");
  const totalQty = open.reduce((sum, item) => sum + item.qtyQuintal, 0);
  const quotes = mine.reduce((sum, item) => sum + item.bidsCount, 0);

  return (
    <Page
      title="My purchase requirements"
      subtitle="Post what you need and let verified farmers and FPOs send quotes."
      action={
        <Button size="sm" onClick={() => navigate("/buyer/requirements/new")}>
          <Plus className="h-4 w-4" /> New requirement
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Active requirements"
          value={String(open.length)}
          hint="Open or in negotiation"
        />
        <StatTile
          label="Total quantity"
          value={formatQty(totalQty)}
          hint="Across active requirements"
          tone="info"
        />
        <StatTile
          label="Quotes received"
          value={String(quotes)}
          hint="From farmers & FPOs"
          tone="accent"
        />
        <StatTile
          label="Fulfilled"
          value={String(mine.filter((item) => item.status === "fulfilled").length)}
          hint="Converted into orders"
          tone="success"
        />
      </div>

      <DataTable
        rows={mine}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/buyer/requirements/${row.id}`)}
        searchText={(row) => `${row.id} ${row.title} ${row.crop} ${row.variety} ${row.status}`}
        searchPlaceholder="Search requirement or produce"
        filters={[
          {
            key: "status",
            label: "statuses",
            options: statuses.map((status) => ({
              value: status,
              label: requirementStatusLabel[status],
            })),
            getValue: (row) => row.status,
          },
        ]}
        exportName="buyer-requirements"
        empty={{
          title: "No requirements yet",
          body: "Create a purchase requirement with quantity, grade and delivery window to start receiving quotes.",
          action: (
            <Button size="sm" onClick={() => navigate("/buyer/requirements/new")}>
              <Plus className="h-4 w-4" /> New requirement
            </Button>
          ),
        }}
      />
    </Page>
  );
}

/* --------------------------- Create requirement --------------------------- */

export function CreateRequirementScreen() {
  const navigate = useNavigate();
  const { create, makeId, requirements, profile, toast } = useStore();

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: "title",
        label: "Requirement title",
        required: true,
        span: 2,
        placeholder: "e.g. Sharbati wheat · 300 qtl for April milling",
      },
      { name: "crop", label: "Produce", type: "select", required: true, options: cropOptions },
      { name: "variety", label: "Variety", required: true, placeholder: "e.g. Sharbati" },
      {
        name: "grade",
        label: "Minimum grade",
        type: "select",
        required: true,
        options: gradeOptions,
      },
      {
        name: "qtyQuintal",
        label: "Quantity (qtl)",
        type: "number",
        required: true,
        min: 1,
        placeholder: "e.g. 300",
      },
      {
        name: "maxPricePerQuintal",
        label: "Max price (₹ / qtl)",
        type: "number",
        required: true,
        min: 1,
        placeholder: "e.g. 2480",
      },
      {
        name: "moistureMaxPct",
        label: "Max moisture (%)",
        type: "number",
        required: true,
        min: 1,
        max: 30,
        placeholder: "12",
      },
      { name: "deliveryBy", label: "Delivery by", type: "date", required: true },
      {
        name: "deliveryLocation",
        label: "Delivery location",
        required: true,
        placeholder: "e.g. Sharma Flour Mills, Agra",
      },
      {
        name: "notes",
        label: "Notes for sellers",
        type: "textarea",
        span: 2,
        placeholder: "Quality preferences, packaging, payment terms…",
      },
    ],
    [],
  );

  const form = useForm(
    {
      title: "",
      crop: "wheat",
      variety: crops.wheat.variety,
      grade: "A+",
      qtyQuintal: "",
      maxPricePerQuintal: "",
      moistureMaxPct: "12",
      deliveryBy: addDays(TODAY, 14),
      deliveryLocation: profile?.place ?? "",
      notes: "",
    },
    fields,
  );
  const [formError, setFormError] = useState("");

  if (!profile) return null;

  const submit = () => {
    setFormError("");
    if (!form.validate()) return;
    const id = makeId(
      "REQ",
      requirements.map((item) => item.id),
    );
    const requirement: Requirement = {
      id,
      title: form.values.title.trim(),
      crop: form.values.crop as CropKey,
      variety: form.values.variety.trim(),
      grade: form.values.grade as Requirement["grade"],
      qtyQuintal: Number(form.values.qtyQuintal),
      maxPricePerQuintal: Number(form.values.maxPricePerQuintal),
      moistureMaxPct: Number(form.values.moistureMaxPct),
      deliveryBy: form.values.deliveryBy,
      deliveryLocation: form.values.deliveryLocation.trim(),
      status: "open",
      bidsCount: 0,
      createdAt: TODAY,
      org: profile.org,
      notes: form.values.notes.trim() || undefined,
    };
    create("requirements", requirement);
    toast(`Requirement ${id} published`);
    navigate(`/buyer/requirements/${id}`, { replace: true });
  };

  return (
    <Page
      title="Create purchase requirement"
      subtitle="Describe what you need — farmers and FPOs matching your crop, grade and delivery window can quote."
      extraCrumbs={[{ label: "My requirements", to: "/buyer/requirements" }, { label: "New" }]}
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
          {formError ? (
            <p
              role="alert"
              className="rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12.5px] font-medium text-danger"
            >
              {formError}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg">
              Publish requirement
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => navigate("/buyer/requirements")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}

/* --------------------------- Requirement details --------------------------- */

export function RequirementDetailsScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { requirements, bids, update, toast } = useStore();
  const requirement = requirements.find((item) => item.id === id);

  if (!requirement) {
    return (
      <Page
        title="Requirement not found"
        extraCrumbs={[{ label: "My requirements", to: "/buyer/requirements" }]}
      >
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" />}
          title="We couldn't find that requirement"
          body="It may have been removed or belongs to a different buyer."
          action={
            <Button size="sm" onClick={() => navigate("/buyer/requirements")}>
              Back to requirements
            </Button>
          }
        />
      </Page>
    );
  }

  const relatedBids = bids.filter((bid) => bid.crop === requirement.crop).slice(0, 4);
  const active = requirement.status === "open" || requirement.status === "in_negotiation";

  return (
    <Page
      title={requirement.title}
      subtitle={`${requirement.id} · posted ${formatDate(requirement.createdAt)}`}
      extraCrumbs={[
        { label: "My requirements", to: "/buyer/requirements" },
        { label: requirement.id },
      ]}
      action={
        <Badge tone={requirementStatusTone[requirement.status]}>
          {requirementStatusLabel[requirement.status]}
        </Badge>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <DetailSection title="Requirement details">
          <InfoGrid
            items={[
              { label: "Produce", value: crops[requirement.crop].label },
              { label: "Variety", value: requirement.variety },
              { label: "Minimum grade", value: `Grade ${requirement.grade}` },
              { label: "Quantity", value: formatQty(requirement.qtyQuintal) },
              { label: "Max price", value: `${formatINR(requirement.maxPricePerQuintal)} / qtl` },
              {
                label: "Estimated budget",
                value: formatINR(requirement.maxPricePerQuintal * requirement.qtyQuintal),
              },
              { label: "Max moisture", value: `${requirement.moistureMaxPct}%` },
              { label: "Delivery by", value: formatDate(requirement.deliveryBy) },
              { label: "Delivery location", value: requirement.deliveryLocation },
              { label: "Quotes received", value: String(requirement.bidsCount) },
              { label: "Buyer", value: requirement.org },
              { label: "Status", value: requirementStatusLabel[requirement.status] },
            ]}
          />
          {requirement.notes ? (
            <p className="mt-4 rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
              {requirement.notes}
            </p>
          ) : null}

          {active ? (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
              {requirement.status === "open" ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    update("requirements", requirement.id, { status: "in_negotiation" });
                    toast("Requirement marked as in negotiation");
                  }}
                >
                  Move to negotiation
                </Button>
              ) : null}
              <Button
                onClick={() => {
                  update("requirements", requirement.id, { status: "fulfilled" });
                  toast("Requirement marked as fulfilled");
                }}
              >
                <CheckCircle2 className="h-4 w-4" /> Mark fulfilled
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  update("requirements", requirement.id, { status: "closed" });
                  toast("Requirement closed", "info");
                }}
              >
                Close requirement
              </Button>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-surface2/70 p-3.5">
              <p className="flex-1 text-[12.5px] text-muted">
                This requirement is {requirementStatusLabel[requirement.status].toLowerCase()}.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  update("requirements", requirement.id, { status: "open" });
                  toast("Requirement re-opened");
                }}
              >
                Re-open
              </Button>
            </div>
          )}
        </DetailSection>

        <div className="flex flex-col gap-4">
          <DetailSection title="Buyer">
            <InfoGrid
              columns={1}
              items={[
                { label: "Organisation", value: requirement.org },
                { label: "Delivery location", value: requirement.deliveryLocation },
                { label: "Created", value: formatDate(requirement.createdAt) },
              ]}
            />
          </DetailSection>

          <DetailSection
            title="Related bids in your account"
            action={
              <Link
                to="/buyer/bids"
                className="text-[12px] font-semibold text-brand dark:text-mintStrong"
              >
                All bids
              </Link>
            }
          >
            {relatedBids.length === 0 ? (
              <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
                No bids yet on {crops[requirement.crop].label}. Quotes from sellers will show up
                here and in Negotiations.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {relatedBids.map((bid) => (
                  <Link
                    key={bid.id}
                    to={`/buyer/bids/${bid.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 p-3 transition hover:bg-surface2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold">
                        {bid.buyerOrg} · {formatINR(bid.pricePerQuintal)}/qtl
                      </p>
                      <p className="tnum text-[11px] text-muted">
                        {formatQty(bid.qtyQuintal)} · {bid.status}
                      </p>
                    </div>
                    <Badge tone="neutral">{bid.id}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </DetailSection>
        </div>
      </div>
    </Page>
  );
}

/* --------------------- Buyer requirements (FPO view) --------------------- */

export function BuyerRequirementsScreen() {
  const navigate = useNavigate();
  const { requirements, buyerOrgs, profile, update, addBid, makeId, bids, toast } = useStore();
  const [query, setQuery] = useState("");
  const [cropFilter, setCropFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const selected = requirements.find((item) => item.id === selectedId) ?? null;

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return requirements.filter((item) => {
      const matchesCrop = cropFilter === "all" || item.crop === cropFilter;
      const matchesStatus = item.status === "open" || item.status === "in_negotiation";
      const haystack =
        `${item.title} ${item.org} ${item.variety} ${item.deliveryLocation}`.toLowerCase();
      return matchesCrop && matchesStatus && (!needle || haystack.includes(needle));
    });
  }, [requirements, query, cropFilter]);

  const submitQuote = () => {
    setError("");
    if (!selected || !profile) return;
    const value = Number(price);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a quote price per quintal");
      return;
    }
    if (value > selected.maxPricePerQuintal) {
      setError(
        `Buyer's maximum price is ${formatINR(selected.maxPricePerQuintal)}/qtl. Enter a value within that.`,
      );
      return;
    }
    update("requirements", selected.id, {
      bidsCount: selected.bidsCount + 1,
      status: selected.status === "open" ? "in_negotiation" : selected.status,
    });
    addBid({
      id: makeId(
        "BID",
        bids.map((item) => item.id),
      ),
      lotId: selected.id,
      crop: selected.crop,
      qtyQuintal: selected.qtyQuintal,
      pricePerQuintal: value,
      buyerName: profile.person,
      buyerOrg: selected.org,
      location: selected.deliveryLocation,
      status: "pending",
      message: message.trim() || "Quote submitted against your requirement.",
      time: "Just now",
      myBid: false,
    });
    toast(`Quote of ${formatINR(value)}/qtl sent to ${selected.org}`);
    setSelectedId(null);
    setPrice("");
    setMessage("");
    navigate("/fpo/negotiations");
  };

  return (
    <Page
      title="Buyer requirements"
      subtitle="Live purchase requirements from verified buyers. Submit a quote for produce you can aggregate."
      action={
        <Button size="sm" variant="outline" onClick={() => navigate("/fpo/negotiations")}>
          Negotiations
        </Button>
      }
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <TextInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search buyer, variety or location"
            aria-label="Search buyer requirements"
            className="pl-10"
          />
        </div>
      </div>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Chip active={cropFilter === "all"} onClick={() => setCropFilter("all")}>
          All crops
        </Chip>
        {cropKeys.map((key) => (
          <Chip key={key} active={cropFilter === key} onClick={() => setCropFilter(key)}>
            {crops[key].label}
          </Chip>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" />}
          title="No open requirements match"
          body="Try a different crop or search term. New buyer requirements appear here as soon as they are posted."
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCropFilter("all");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((requirement) => {
            const buyer = buyerOrgs.find((org) => org.name === requirement.org);
            return (
              <Card key={requirement.id} className="flex flex-col p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold">{requirement.title}</p>
                    <p className="text-[11.5px] text-muted">
                      {requirement.org} · {requirement.deliveryLocation}
                    </p>
                  </div>
                  <Badge tone={requirementStatusTone[requirement.status]}>
                    {requirementStatusLabel[requirement.status]}
                  </Badge>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="rounded-2xl bg-surface2/70 p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      Quantity
                    </p>
                    <p className="tnum mt-0.5 text-[13px] font-bold">
                      {formatQty(requirement.qtyQuintal)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-surface2/70 p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      Max price
                    </p>
                    <p className="tnum mt-0.5 text-[13px] font-bold">
                      {formatINR(requirement.maxPricePerQuintal)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-surface2/70 p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      Grade
                    </p>
                    <p className="mt-0.5 text-[13px] font-bold">{requirement.grade}</p>
                  </div>
                </div>

                <p className="mt-3 flex-1 text-[12px] leading-relaxed text-muted">
                  {crops[requirement.crop].label} · {requirement.variety} · moisture ≤{" "}
                  {requirement.moistureMaxPct}% · deliver by {formatDate(requirement.deliveryBy)}
                  {buyer ? ` · buyer rating ${buyer.rating.toFixed(1)}` : ""}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
                  <span className="tnum text-[11.5px] text-muted">
                    {requirement.bidsCount} quotes so far
                  </span>
                  <Button
                    size="sm"
                    onClick={() => {
                      setSelectedId(requirement.id);
                      setPrice(String(Math.max(1, requirement.maxPricePerQuintal - 40)));
                      setMessage("");
                      setError("");
                    }}
                  >
                    <Send className="h-3.5 w-3.5" /> Submit quote
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Quote for ${selected.org}` : "Submit quote"}
        subtitle={
          selected
            ? `${selected.title} · max ${formatINR(selected.maxPricePerQuintal)}/qtl`
            : undefined
        }
      >
        {selected ? (
          <div className="flex flex-col gap-3.5">
            <Field label="Quote price (₹ / qtl)" error={error}>
              <TextInput
                inputMode="numeric"
                value={price}
                onChange={(event) => {
                  setPrice(event.target.value);
                  setError("");
                }}
                placeholder={`Up to ${selected.maxPricePerQuintal}`}
              />
            </Field>
            <Field label="Message to buyer" hint="Optional">
              <TextInput
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="e.g. Grade A+ wheat available from 5 member farms"
              />
            </Field>
            <div className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12px] text-muted">
              Quote value:{" "}
              <span className="tnum font-bold text-ink">
                {formatINR((Number(price) || 0) * selected.qtyQuintal)}
              </span>{" "}
              for {formatQty(selected.qtyQuintal)}
            </div>
            <Button full size="lg" onClick={submitQuote}>
              <Send className="h-4 w-4" /> Send quote &amp; open negotiation
            </Button>
          </div>
        ) : null}
      </Sheet>
    </Page>
  );
}
