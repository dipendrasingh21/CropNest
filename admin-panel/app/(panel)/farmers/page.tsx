"use client";

import { BadgeCheck, Ban, Eye, Package, Pencil, PlayCircle, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { DirectoryPage } from "@/components/admin/directory";
import type { FormField } from "@/components/admin/record-form";
import type { Column, TableFilter } from "@/components/kit/data-table";
import { ConfirmDialog } from "@/components/kit/overlays";
import { Avatar, StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { CROPS, STATES, type Farmer } from "@/lib/data";
import { formatDate, num } from "@/lib/format";
import { nextId } from "@/lib/ids";

const FARMER_FIELDS: FormField[] = [
  { name: "name", label: "Full name", required: true, placeholder: "e.g. Ramesh Patil", span: 2 },
  {
    name: "mobile",
    label: "Mobile number",
    type: "tel",
    required: true,
    placeholder: "+91 98765 43210",
  },
  {
    name: "email",
    label: "Email address",
    type: "email",
    required: true,
    placeholder: "farmer@example.com",
  },
  { name: "village", label: "Village", required: true, placeholder: "e.g. Sinnar" },
  { name: "district", label: "District", required: true, placeholder: "e.g. Nashik" },
  { name: "state", label: "State", type: "select", options: STATES },
  {
    name: "landAcres",
    label: "Land holding (acres)",
    type: "number",
    required: true,
    placeholder: "4.5",
    validate: (v) =>
      Number(v) <= 0 || Number(v) > 500
        ? "Enter a land holding between 0.1 and 500 acres."
        : undefined,
  },
  { name: "primaryCrop", label: "Primary crop", type: "select", options: CROPS.map((c) => c.name) },
];

type ConfirmState = { type: "reject" | "suspend" | "reactivate"; farmer: Farmer } | null;

export default function FarmersPage() {
  const router = useRouter();
  const { data, addRecord, patch, setEntityVerification, setAccountStatus } = useAdmin();
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const lotCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const lot of data.lots) map.set(lot.farmerId, (map.get(lot.farmerId) ?? 0) + 1);
    return map;
  }, [data.lots]);

  const columns: Column<Farmer>[] = [
    {
      key: "name",
      header: "Farmer",
      sortValue: (f) => f.name,
      cell: (f) => (
        <div className="flex items-center gap-3">
          <Avatar name={f.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">{f.name}</p>
            <p className="font-mono text-[11px] text-muted-foreground">{f.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      cell: (f) => (
        <div className="leading-tight">
          <p className="num">{f.mobile}</p>
          <p className="max-w-44 truncate text-[11px] text-muted-foreground">{f.email}</p>
        </div>
      ),
    },
    {
      key: "location",
      header: "Location",
      sortValue: (f) => f.state + f.district,
      cell: (f) => (
        <div className="leading-tight">
          <p>{f.village}</p>
          <p className="text-[11px] text-muted-foreground">
            {f.district} · {f.state}
          </p>
        </div>
      ),
    },
    {
      key: "registered",
      header: "Registered",
      sortValue: (f) => f.registeredOn,
      cell: (f) => <span className="num text-muted-foreground">{formatDate(f.registeredOn)}</span>,
    },
    {
      key: "kyc",
      header: "KYC",
      sortValue: (f) => f.kyc,
      cell: (f) => <StatusBadge status={f.kyc} />,
    },
    {
      key: "account",
      header: "Account",
      sortValue: (f) => f.account,
      cell: (f) => <StatusBadge status={f.account} />,
    },
    {
      key: "lots",
      header: "Lots",
      align: "right",
      sortValue: (f) => lotCounts.get(f.id) ?? 0,
      cell: (f) => <span className="num font-medium">{num(lotCounts.get(f.id) ?? 0)}</span>,
    },
  ];

  const filters: TableFilter<Farmer>[] = [
    {
      id: "kyc",
      label: "KYC status",
      accessor: (f) => f.kyc,
      options: ["Verified", "Pending", "In Review", "Rejected"],
    },
    {
      id: "account",
      label: "Account",
      accessor: (f) => f.account,
      options: ["Active", "Pending", "Suspended"],
    },
    { id: "state", label: "State", accessor: (f) => f.state, options: STATES },
  ];

  const kycVerified = data.farmers.filter((f) => f.kyc === "Verified").length;
  const awaiting = data.farmers.filter((f) => f.kyc === "Pending" || f.kyc === "In Review").length;
  const suspended = data.farmers.filter((f) => f.account === "Suspended").length;

  return (
    <>
      <DirectoryPage<Farmer>
        title="Farmer management"
        description="Every registered farmer on CropNest — KYC verification, farm profile, produce activity and account controls."
        summary={[
          {
            label: "Registered farmers",
            value: num(data.farmers.length),
            hint: "Across 16 districts",
          },
          {
            label: "KYC verified",
            value: num(kycVerified),
            tone: "brand",
            hint: `${Math.round((kycVerified / data.farmers.length) * 100)}% of the network`,
          },
          {
            label: "Awaiting review",
            value: num(awaiting),
            tone: "warning",
            hint: "Submitted documents pending",
          },
          {
            label: "Suspended accounts",
            value: num(suspended),
            tone: "danger",
            hint: "Fraud checks or KYC rejection",
          },
        ]}
        rows={data.farmers}
        columns={columns}
        getRowId={(f) => f.id}
        searchText={(f) =>
          `${f.name} ${f.id} ${f.mobile} ${f.email} ${f.village} ${f.district} ${f.state}`
        }
        searchPlaceholder="Search name, ID, village…"
        filters={filters}
        initialSort={{ key: "registered", dir: "desc" }}
        exportFileName="cropnest-farmers.csv"
        exportRow={(f) => ({
          "Farmer ID": f.id,
          Name: f.name,
          Mobile: f.mobile,
          Email: f.email,
          Village: f.village,
          District: f.district,
          State: f.state,
          "Registered on": f.registeredOn,
          KYC: f.kyc,
          Account: f.account,
          "Land (acres)": f.landAcres,
          "Produce lots": lotCounts.get(f.id) ?? 0,
        })}
        detailHref={(f) => `/farmers/${f.id}`}
        addLabel="Add farmer"
        add={{
          title: "Add a new farmer",
          description:
            "Create a farmer record. The account starts in Pending until KYC documents are approved.",
          fields: FARMER_FIELDS,
          submitLabel: "Create farmer",
          onSubmit: (v) => {
            const id = nextId("CN-FR-", data.farmers);
            addRecord(
              "farmers",
              {
                id,
                name: v.name.trim(),
                mobile: v.mobile.trim(),
                email: v.email.trim(),
                village: v.village.trim(),
                district: v.district.trim(),
                state: v.state,
                registeredOn: new Date().toISOString().slice(0, 10),
                kyc: "Pending",
                account: "Pending",
                landAcres: Number(v.landAcres),
                irrigation: "Rain-fed",
                crops: [v.primaryCrop],
                bank: `${v.district.trim()} Gramin Bank`,
                language: "Hindi",
              },
              {
                message: `${v.name.trim()} added to the network`,
                audit: { action: "Added farmer", module: "Farmers" },
              },
            );
            return undefined;
          },
        }}
        edit={{
          title: (f) => `Edit ${f.name}`,
          fields: FARMER_FIELDS,
          initialValues: (f) => ({
            name: f.name,
            mobile: f.mobile,
            email: f.email,
            village: f.village,
            district: f.district,
            state: f.state,
            landAcres: String(f.landAcres),
            primaryCrop: f.crops[0] ?? CROPS[0].name,
          }),
          onSubmit: (f, v) => {
            patch(
              "farmers",
              f.id,
              {
                name: v.name.trim(),
                mobile: v.mobile.trim(),
                email: v.email.trim(),
                village: v.village.trim(),
                district: v.district.trim(),
                state: v.state,
                landAcres: Number(v.landAcres),
                crops: [v.primaryCrop],
              },
              {
                message: `${v.name.trim()} updated`,
                audit: { action: "Edited farmer", module: "Farmers" },
              },
            );
            return undefined;
          },
        }}
        rowActions={(f, { edit, view }) => [
          { label: "View profile", icon: <Eye />, onSelect: view },
          { label: "Edit details", icon: <Pencil />, onSelect: edit },
          {
            label: "Approve KYC",
            icon: <BadgeCheck />,
            hidden: f.kyc === "Verified",
            onSelect: () =>
              setEntityVerification({
                collection: "farmers",
                id: f.id,
                field: "kyc",
                decision: "Approved",
                label: f.name,
                module: "Farmers",
              }),
          },
          {
            label: "Reject KYC",
            icon: <XCircle />,
            tone: "danger",
            hidden: f.kyc === "Verified" || f.kyc === "Rejected",
            onSelect: () => setConfirm({ type: "reject", farmer: f }),
          },
          {
            label: "Suspend account",
            icon: <Ban />,
            tone: "danger",
            hidden: f.account !== "Active",
            onSelect: () => setConfirm({ type: "suspend", farmer: f }),
          },
          {
            label: "Reactivate account",
            icon: <PlayCircle />,
            hidden: f.account === "Active",
            onSelect: () => setConfirm({ type: "reactivate", farmer: f }),
          },
          {
            label: "View produce lots",
            icon: <Package />,
            onSelect: () => router.push(`/produce-lots?farmer=${f.id}`),
          },
        ]}
      />

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={
          confirm?.type === "reject"
            ? `Reject KYC for ${confirm.farmer.name}?`
            : confirm?.type === "suspend"
              ? `Suspend ${confirm?.farmer.name ?? ""}?`
              : `Reactivate ${confirm?.farmer.name ?? ""}?`
        }
        description={
          confirm?.type === "reject"
            ? "The farmer will be notified and must re-submit documents before selling produce."
            : confirm?.type === "suspend"
              ? "Suspended farmers cannot list produce, book storage or receive payouts."
              : "The account will regain access to listings, bookings and payouts."
        }
        confirmLabel={
          confirm?.type === "reject"
            ? "Reject KYC"
            : confirm?.type === "suspend"
              ? "Suspend account"
              : "Reactivate account"
        }
        tone={confirm?.type === "reactivate" ? "default" : "danger"}
        requireReason={confirm?.type === "reject"}
        reasonLabel="Rejection reason"
        reasonPlaceholder="e.g. Land record does not match the Aadhaar name."
        onConfirm={(reason) => {
          if (!confirm) return;
          if (confirm.type === "reject") {
            setEntityVerification({
              collection: "farmers",
              id: confirm.farmer.id,
              field: "kyc",
              decision: "Rejected",
              label: confirm.farmer.name,
              module: "Farmers",
              reason,
            });
          } else {
            setAccountStatus({
              collection: "farmers",
              id: confirm.farmer.id,
              account: confirm.type === "suspend" ? "Suspended" : "Active",
              label: confirm.farmer.name,
              module: "Farmers",
            });
          }
          setConfirm(null);
        }}
      />
    </>
  );
}
