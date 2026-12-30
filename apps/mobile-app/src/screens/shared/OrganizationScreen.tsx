import { BadgeCheck, Building2, MapPin, ShieldCheck, Users } from "lucide-react";
import { useMemo } from "react";
import { Badge, Button, Card, StatTile } from "../../components/ui";
import { crops } from "../../data/mock";
import { formatDate, formatQty } from "../../lib/format";
import { useStore } from "../../store/store";
import type { BuyerType } from "../../types";
import { DetailSection, InfoGrid } from "./Detail";
import { FormFields, useForm, type FormField } from "./Form";
import { Page } from "./Page";

const buyerTypeOptions: BuyerType[] = ["Miller", "Exporter", "Retail Chain", "Processor", "Trader"];

function BuyerOrganization() {
  const { buyerOrgs, profile, update, updateAccount, toast, sessionAccount } = useStore();
  const org = buyerOrgs.find((item) => item.name === profile?.org) ?? buyerOrgs[0];

  const fields = useMemo<FormField[]>(
    () => [
      { name: "name", label: "Organization name", required: true, span: 2 },
      {
        name: "type",
        label: "Buyer type",
        type: "select",
        required: true,
        options: buyerTypeOptions.map((item) => ({ value: item, label: item })),
      },
      { name: "contactPerson", label: "Primary contact", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "phone", label: "Phone", type: "tel", required: true },
      { name: "city", label: "City", required: true },
      { name: "state", label: "State", required: true },
      { name: "gstin", label: "GSTIN", hint: "Optional", placeholder: "15-character GSTIN" },
      {
        name: "monthlyNeedQuintal",
        label: "Monthly requirement (qtl)",
        type: "number",
        required: true,
        min: 1,
      },
      {
        name: "paymentTerms",
        label: "Payment terms",
        placeholder: "e.g. Escrow · 2 days after delivery",
      },
      { name: "about", label: "About the organization", type: "textarea", span: 2 },
    ],
    [],
  );

  const form = useForm(
    {
      name: org?.name ?? "",
      type: org?.type ?? "Miller",
      contactPerson: org?.contactPerson ?? "",
      email: org?.email ?? "",
      phone: org?.phone ?? "",
      city: org?.city ?? "",
      state: org?.state ?? "",
      gstin: org?.gstin ?? "",
      monthlyNeedQuintal: String(org?.monthlyNeedQuintal ?? ""),
      paymentTerms: org?.paymentTerms ?? "",
      about: org?.about ?? "",
    },
    fields,
  );

  if (!org || !profile) return null;

  const save = () => {
    if (!form.validate()) return;
    update("buyerOrgs", org.id, {
      name: form.values.name.trim(),
      type: form.values.type as BuyerType,
      contactPerson: form.values.contactPerson.trim(),
      email: form.values.email.trim(),
      phone: form.values.phone.trim(),
      city: form.values.city.trim(),
      state: form.values.state.trim(),
      gstin: form.values.gstin.trim(),
      monthlyNeedQuintal: Number(form.values.monthlyNeedQuintal),
      paymentTerms: form.values.paymentTerms.trim(),
      about: form.values.about.trim(),
    });
    if (sessionAccount?.role === "buyer") {
      updateAccount({
        org: form.values.name.trim(),
        place: `${form.values.city.trim()}, ${form.values.state.trim()}`,
      });
    }
    toast("Organization profile updated");
  };

  return (
    <Page
      title="Organization management"
      subtitle="Keep your buyer organization profile, GST details and procurement preferences up to date."
      action={
        <Badge tone={org.gstVerified ? "success" : "warning"}>
          {org.gstVerified ? "GST verified" : "GST pending"}
        </Badge>
      }
    >
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
            <Building2 className="h-7 w-7" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-bold">{org.name}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {org.city}, {org.state}
              </span>
              <span>·</span>
              <span>{org.type}</span>
              <span>·</span>
              <span>Buying since {org.since}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={org.gstVerified ? "outline" : "secondary"}
              onClick={() => {
                update("buyerOrgs", org.id, { gstVerified: !org.gstVerified });
                toast(
                  org.gstVerified ? "GST verification revoked" : "GST verified (simulated)",
                  "info",
                );
              }}
            >
              <ShieldCheck className="h-4 w-4" />{" "}
              {org.gstVerified ? "Revoke GST verification" : "Verify GST"}
            </Button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {org.categories.map((crop) => (
            <Badge key={crop} tone="brand">
              {crops[crop].label}
            </Badge>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <DetailSection title="Organization profile">
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <FormFields
              fields={fields}
              values={form.values}
              errors={form.errors}
              onChange={form.setValue}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Save organization</Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  form.reset({
                    name: org.name,
                    type: org.type,
                    contactPerson: org.contactPerson,
                    email: org.email,
                    phone: org.phone,
                    city: org.city,
                    state: org.state,
                    gstin: org.gstin,
                    monthlyNeedQuintal: String(org.monthlyNeedQuintal),
                    paymentTerms: org.paymentTerms,
                    about: org.about,
                  })
                }
              >
                Reset changes
              </Button>
            </div>
          </form>
        </DetailSection>

        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <StatTile
              label="GST status"
              value={org.gstVerified ? "Verified" : "Pending"}
              hint={org.gstin || "Not added"}
              tone={org.gstVerified ? "success" : "accent"}
              icon={<BadgeCheck className="h-4 w-4" />}
            />
            <StatTile label="Rating" value={org.rating.toFixed(1)} hint="From sellers & FPOs" />
          </div>
          <DetailSection title="Compliance snapshot">
            <InfoGrid
              columns={1}
              items={[
                { label: "Legal name", value: org.name },
                { label: "GSTIN", value: org.gstin || "Not provided" },
                { label: "Registered city", value: `${org.city}, ${org.state}` },
                { label: "Monthly requirement", value: formatQty(org.monthlyNeedQuintal) },
                { label: "Payment terms", value: org.paymentTerms || "Not set" },
              ]}
            />
          </DetailSection>
          <Card className="p-4">
            <p className="text-[12.5px] font-bold">Profile changes propagate</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Your organization name is used on requirements, bids, invoices and negotiations.
              Updates apply instantly across your buyer workspace.
            </p>
          </Card>
        </div>
      </div>
    </Page>
  );
}

function FpoOrganization() {
  const { fpoProfile, updateFpoProfile, updateAccount, sessionAccount, toast } = useStore();

  const fields = useMemo<FormField[]>(
    () => [
      { name: "name", label: "FPO name", required: true, span: 2 },
      { name: "registrationNo", label: "Registration number", required: true },
      { name: "ceo", label: "CEO / lead promoter", required: true },
      { name: "foundedOn", label: "Founded on", type: "date", required: true },
      { name: "memberCount", label: "Member count", type: "number", required: true, min: 1 },
      { name: "phone", label: "Phone", type: "tel", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "district", label: "District", required: true },
      { name: "state", label: "State", required: true },
      { name: "address", label: "Registered address", span: 2, required: true },
      {
        name: "godownCapacityQuintal",
        label: "Godown capacity (qtl)",
        type: "number",
        required: true,
        min: 1,
      },
      {
        name: "bankName",
        label: "Bank & branch",
        placeholder: "e.g. State Bank of India · Mathura",
      },
      { name: "accountLast4", label: "Account last 4 digits", placeholder: "7741" },
      { name: "ifsc", label: "IFSC code", placeholder: "SBIN0001234" },
      {
        name: "villages",
        label: "Member villages",
        type: "textarea",
        span: 2,
        hint: "Comma separated",
      },
      { name: "about", label: "About the FPO", type: "textarea", span: 2 },
    ],
    [],
  );

  const form = useForm(
    {
      name: fpoProfile.name,
      registrationNo: fpoProfile.registrationNo,
      ceo: fpoProfile.ceo,
      foundedOn: fpoProfile.foundedOn,
      memberCount: String(fpoProfile.memberCount),
      phone: fpoProfile.phone,
      email: fpoProfile.email,
      district: fpoProfile.district,
      state: fpoProfile.state,
      address: fpoProfile.address,
      godownCapacityQuintal: String(fpoProfile.godownCapacityQuintal),
      bankName: fpoProfile.bankName,
      accountLast4: fpoProfile.accountLast4,
      ifsc: fpoProfile.ifsc,
      villages: fpoProfile.villages.join(", "),
      about: fpoProfile.about,
    },
    fields,
  );

  const save = () => {
    if (!form.validate()) return;
    const villages = form.values.villages
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const patch = {
      name: form.values.name.trim(),
      registrationNo: form.values.registrationNo.trim(),
      ceo: form.values.ceo.trim(),
      foundedOn: form.values.foundedOn,
      memberCount: Number(form.values.memberCount),
      phone: form.values.phone.trim(),
      email: form.values.email.trim(),
      district: form.values.district.trim(),
      state: form.values.state.trim(),
      address: form.values.address.trim(),
      godownCapacityQuintal: Number(form.values.godownCapacityQuintal),
      bankName: form.values.bankName.trim(),
      accountLast4: form.values.accountLast4.trim().slice(-4),
      ifsc: form.values.ifsc.trim().toUpperCase(),
      villages: villages.length > 0 ? villages : fpoProfile.villages,
      about: form.values.about.trim(),
    };
    updateFpoProfile(patch);
    if (sessionAccount?.role === "fpo") {
      updateAccount({
        org: patch.name,
        place: `${patch.district}, ${patch.state}`,
        phone: patch.phone,
      });
    }
    toast("FPO organization updated");
  };

  return (
    <Page
      title="Organization management"
      subtitle="Manage your FPO's registration, leadership, bank details and member base."
      action={<Badge tone="brand">FPO · {fpoProfile.registrationNo}</Badge>}
    >
      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <DetailSection title="FPO profile">
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <FormFields
              fields={fields}
              values={form.values}
              errors={form.errors}
              onChange={form.setValue}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Save organization</Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  form.reset({
                    name: fpoProfile.name,
                    registrationNo: fpoProfile.registrationNo,
                    ceo: fpoProfile.ceo,
                    foundedOn: fpoProfile.foundedOn,
                    memberCount: String(fpoProfile.memberCount),
                    phone: fpoProfile.phone,
                    email: fpoProfile.email,
                    district: fpoProfile.district,
                    state: fpoProfile.state,
                    address: fpoProfile.address,
                    godownCapacityQuintal: String(fpoProfile.godownCapacityQuintal),
                    bankName: fpoProfile.bankName,
                    accountLast4: fpoProfile.accountLast4,
                    ifsc: fpoProfile.ifsc,
                    villages: fpoProfile.villages.join(", "),
                    about: fpoProfile.about,
                  })
                }
              >
                Reset changes
              </Button>
            </div>
          </form>
        </DetailSection>

        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <StatTile
              label="Members"
              value={String(fpoProfile.memberCount)}
              hint="Farmer shareholders"
              icon={<Users className="h-4 w-4" />}
            />
            <StatTile
              label="Villages"
              value={String(fpoProfile.villages.length)}
              hint="Coverage area"
              tone="info"
            />
            <StatTile
              label="Godown capacity"
              value={formatQty(fpoProfile.godownCapacityQuintal)}
              hint="Aggregation storage"
              tone="accent"
            />
            <StatTile
              label="Crops aggregated"
              value={String(fpoProfile.crops.length)}
              hint="Across pools"
              tone="success"
            />
          </div>
          <DetailSection title="Registration snapshot">
            <InfoGrid
              columns={1}
              items={[
                { label: "Registration no.", value: fpoProfile.registrationNo },
                { label: "CEO", value: fpoProfile.ceo },
                { label: "Founded", value: formatDate(fpoProfile.foundedOn) },
                { label: "District", value: `${fpoProfile.district}, ${fpoProfile.state}` },
                { label: "Bank", value: fpoProfile.bankName },
                { label: "Account", value: `XXXX XXXX ${fpoProfile.accountLast4}` },
                { label: "IFSC", value: fpoProfile.ifsc },
              ]}
            />
          </DetailSection>
          <Card className="p-4">
            <p className="text-[12.5px] font-bold">Member villages</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {fpoProfile.villages.map((village) => (
                <Badge key={village} tone="neutral">
                  {village}
                </Badge>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}

export function OrganizationScreen({ kind }: { kind: "buyer" | "fpo" }) {
  return kind === "fpo" ? <FpoOrganization /> : <BuyerOrganization />;
}
