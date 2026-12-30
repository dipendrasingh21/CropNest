import {
  BadgeCheck,
  Building2,
  Mail,
  MapPin,
  Phone,
  Search,
  Star,
  Store,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { Badge, Button, Card, Chip, EmptyState, TextInput } from "../../components/ui";
import { crops } from "../../data/mock";
import { requirementStatusLabel, requirementStatusTone } from "../../lib/finance";
import { formatDate, formatINR, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import { InfoGrid } from "./Detail";
import { Page } from "./Page";

const buyerTypes = ["Miller", "Processor", "Retail Chain", "Exporter", "Trader"] as const;

export function BuyerDiscoveryScreen({ basePath }: { basePath: string }) {
  const navigate = useNavigate();
  const { buyerOrgs, update, toast } = useStore();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<string>("all");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return buyerOrgs.filter((org) => {
      const matchesType = type === "all" || org.type === type;
      const haystack =
        `${org.name} ${org.city} ${org.state} ${org.type} ${org.categories.join(" ")}`.toLowerCase();
      return matchesType && (!needle || haystack.includes(needle));
    });
  }, [buyerOrgs, query, type]);

  const togglePreferred = (id: string, name: string, current?: boolean) => {
    update("buyerOrgs", id, { preferredBuyer: !current });
    toast(
      current ? `${name} removed from preferred buyers` : `${name} added to preferred buyers`,
      "info",
    );
  };

  return (
    <Page
      title="Buyer discovery"
      subtitle="Verified mills, processors, retailers and exporters buying produce from Mathura, Agra and nearby mandis."
    >
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <TextInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search buyer, city or crop"
          aria-label="Search buyers"
          className="pl-10"
        />
      </div>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Chip active={type === "all"} onClick={() => setType("all")}>
          All buyers
        </Chip>
        {buyerTypes.map((item) => (
          <Chip key={item} active={type === item} onClick={() => setType(item)}>
            {item}
          </Chip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title="No buyers match"
          body="Try a different crop, city or buyer type to see verified buyers."
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setQuery("");
                setType("all");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((org) => (
            <Card key={org.id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-[14px] font-bold">{org.name}</h3>
                    <p className="text-[11.5px] font-medium text-muted">
                      {org.type} · since {org.since}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => togglePreferred(org.id, org.name, org.preferredBuyer)}
                  aria-pressed={Boolean(org.preferredBuyer)}
                  aria-label={
                    org.preferredBuyer
                      ? `Remove ${org.name} from preferred buyers`
                      : `Save ${org.name} as preferred buyer`
                  }
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                >
                  <Star
                    className={`h-4 w-4 ${org.preferredBuyer ? "fill-[rgb(var(--accent))] text-accent" : ""}`}
                  />
                </button>
              </div>

              <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted">
                <MapPin className="h-3.5 w-3.5" /> {org.city}, {org.state}
              </p>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {org.categories.map((crop) => (
                  <Badge key={crop} tone="neutral">
                    {crops[crop].label}
                  </Badge>
                ))}
              </div>

              <p className="mt-3 line-clamp-2 flex-1 text-[12px] leading-relaxed text-muted">
                {org.about}
              </p>

              <div className="mt-3 flex items-center justify-between gap-2 text-[12px]">
                <span className="inline-flex items-center gap-1 font-semibold text-ink">
                  <Star className="h-3.5 w-3.5 text-accent" /> {org.rating.toFixed(1)}
                </span>
                <span className="tnum text-muted">
                  {formatQty(org.monthlyNeedQuintal)}/month need
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
                {org.gstVerified ? (
                  <Badge tone="success">
                    <BadgeCheck className="h-3 w-3" /> GST verified
                  </Badge>
                ) : (
                  <Badge tone="warning">GST pending</Badge>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`${basePath}/buyers/${org.id}`)}
                >
                  View buyer
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}

export function BuyerDetailsScreen({ basePath }: { basePath: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { buyerOrgs, requirements, update, toast } = useStore();
  const org = buyerOrgs.find((item) => item.id === id);

  if (!org) {
    return (
      <Page
        title="Buyer not found"
        extraCrumbs={[{ label: "Buyer discovery", to: `${basePath}/buyers` }]}
      >
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title="We couldn't find that buyer"
          body="The buyer may have been removed from the directory."
          action={
            <Button size="sm" onClick={() => navigate(`${basePath}/buyers`)}>
              Back to buyer discovery
            </Button>
          }
        />
      </Page>
    );
  }

  const orgRequirements = requirements.filter((item) => item.org === org.name);

  return (
    <Page
      title={org.name}
      subtitle={`${org.type} · ${org.city}, ${org.state} · buying since ${org.since}`}
      extraCrumbs={[{ label: "Buyer discovery", to: `${basePath}/buyers` }, { label: org.name }]}
      action={
        <>
          <Button
            size="sm"
            variant={org.preferredBuyer ? "secondary" : "outline"}
            onClick={() => {
              update("buyerOrgs", org.id, { preferredBuyer: !org.preferredBuyer });
              toast(
                org.preferredBuyer ? "Removed from preferred buyers" : "Saved as preferred buyer",
                "info",
              );
            }}
          >
            <Star
              className={`h-4 w-4 ${org.preferredBuyer ? "fill-[rgb(var(--accent))] text-accent" : ""}`}
            />
            {org.preferredBuyer ? "Preferred buyer" : "Save buyer"}
          </Button>
          <a
            href={`tel:${org.phone.replace(/\s/g, "")}`}
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink hover:bg-surface2"
          >
            <Phone className="h-4 w-4" /> Call
          </a>
          <a
            href={`mailto:${org.email}`}
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full bg-brand px-3.5 text-[13px] font-semibold text-brandInk shadow-lift hover:brightness-110"
          >
            <Mail className="h-4 w-4" /> Email
          </a>
        </>
      }
    >
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
            <Building2 className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold">{org.name}</p>
            <p className="text-[12.5px] text-muted">Contact: {org.contactPerson}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone={org.gstVerified ? "success" : "warning"}>
              {org.gstVerified ? "GST verified" : "GST pending"}
            </Badge>
            <Badge tone="neutral">
              <Star className="h-3 w-3 text-accent" /> {org.rating.toFixed(1)}
            </Badge>
          </div>
        </div>
        <p className="mt-4 text-[13px] leading-relaxed text-muted">{org.about}</p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 font-display text-[15px] font-bold">Buyer profile</h2>
          <InfoGrid
            items={[
              { label: "Buyer type", value: org.type },
              { label: "Contact person", value: org.contactPerson },
              { label: "Phone", value: org.phone },
              { label: "Email", value: org.email },
              { label: "City", value: `${org.city}, ${org.state}` },
              { label: "GSTIN", value: org.gstin },
              { label: "Monthly requirement", value: formatQty(org.monthlyNeedQuintal) },
              { label: "Payment terms", value: org.paymentTerms },
            ]}
          />
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 font-display text-[15px] font-bold">Crops purchased</h2>
          <div className="flex flex-wrap gap-2">
            {org.categories.map((crop) => (
              <Badge key={crop} tone="brand">
                {crops[crop].label}
              </Badge>
            ))}
          </div>
          <div className="mt-4 flex items-start gap-3 rounded-2xl bg-surface2/70 p-3.5">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-brand dark:text-mintStrong" />
            <p className="text-[12px] leading-relaxed text-muted">
              {org.preferredBuyer
                ? "This buyer is saved to your preferred list and will be highlighted in bid alerts."
                : "Save this buyer to keep them in your preferred list for quick bids and quotes."}
            </p>
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-[15px] font-bold">Buyer requirements</h2>
          <span className="text-[12px] text-muted">{orgRequirements.length} posted</span>
        </div>
        {orgRequirements.length === 0 ? (
          <p className="rounded-2xl bg-surface2/70 px-4 py-3 text-[12.5px] text-muted">
            This buyer has no active requirements right now. You can still share lot availability by
            email.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {orgRequirements.map((requirement) => (
              <div
                key={requirement.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/70 p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold">{requirement.title}</p>
                  <p className="tnum mt-0.5 text-[11.5px] text-muted">
                    {formatQty(requirement.qtyQuintal)} · up to{" "}
                    {formatINR(requirement.maxPricePerQuintal)}/qtl · by{" "}
                    {formatDate(requirement.deliveryBy)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="brand">Grade {requirement.grade}</Badge>
                  <Badge tone={requirementStatusTone[requirement.status]}>
                    {requirementStatusLabel[requirement.status]}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
        {basePath === "/fpo" ? (
          <Link
            to="/fpo/requirements"
            className="mt-3 inline-block text-[12.5px] font-semibold text-brand dark:text-mintStrong"
          >
            See all buyer requirements
          </Link>
        ) : null}
      </Card>
    </Page>
  );
}
