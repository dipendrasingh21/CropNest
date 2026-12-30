"use client";

import {
  BadgeCheck,
  Ban,
  Building2,
  Eye,
  Pencil,
  PlayCircle,
  UsersRound,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { DirectoryPage } from "@/components/admin/directory";
import type { FormField } from "@/components/admin/record-form";
import type { Column, TableFilter } from "@/components/kit/data-table";
import { ConfirmDialog } from "@/components/kit/overlays";
import { StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { CROPS, STATES, type Fpo } from "@/lib/data";
import { formatDate, inrCompact, num } from "@/lib/format";
import { nextId } from "@/lib/ids";

const FPO_FIELDS: FormField[] = [
  {
    name: "name",
    label: "FPO name",
    required: true,
    placeholder: "e.g. Nashik Kisan Producer Company Ltd.",
    span: 2,
  },
  { name: "regNo", label: "Registration number", required: true, placeholder: "FPO-MH-1234" },
  {
    name: "contactPerson",
    label: "Contact person",
    required: true,
    placeholder: "e.g. Sunita Patil",
  },
  { name: "phone", label: "Phone", type: "tel", required: true, placeholder: "+91 98765 43210" },
  { name: "email", label: "Email", type: "email", required: true, placeholder: "fpo@example.com" },
  { name: "district", label: "District", required: true, placeholder: "e.g. Nashik" },
  { name: "state", label: "State", type: "select", options: STATES },
  {
    name: "members",
    label: "Member farmers",
    type: "number",
    required: true,
    placeholder: "240",
    validate: (v) =>
      Number(v) < 10 || Number(v) > 100000
        ? "Enter a member count between 10 and 100,000."
        : undefined,
  },
  { name: "primaryCrop", label: "Primary crop", type: "select", options: CROPS.map((c) => c.name) },
];

type ConfirmState = { type: "reject" | "suspend" | "reactivate"; fpo: Fpo } | null;

export default function FpoPage() {
  const router = useRouter();
  const { data, addRecord, patch, setEntityVerification, setAccountStatus } = useAdmin();
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const linkedFarmers = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of data.farmers) {
      if (f.fpoId) map.set(f.fpoId, (map.get(f.fpoId) ?? 0) + 1);
    }
    return map;
  }, [data.farmers]);

  const columns: Column<Fpo>[] = [
    {
      key: "name",
      header: "FPO",
      sortValue: (f) => f.name,
      cell: (f) => (
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
            <Building2 className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="max-w-64 truncate font-medium text-foreground">{f.name}</p>
            <p className="font-mono text-[11px] text-muted-foreground">{f.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: "regNo",
      header: "Registration",
      sortValue: (f) => f.regNo,
      cell: (f) => <span className="font-mono text-xs text-muted-foreground">{f.regNo}</span>,
    },
    {
      key: "location",
      header: "Location",
      sortValue: (f) => f.state + f.district,
      cell: (f) => (
        <div className="leading-tight">
          <p>{f.district}</p>
          <p className="text-[11px] text-muted-foreground">{f.state}</p>
        </div>
      ),
    },
    {
      key: "members",
      header: "Members",
      align: "right",
      sortValue: (f) => f.members,
      cell: (f) => (
        <div className="leading-tight">
          <p className="num font-medium">{num(f.members)}</p>
          <p className="num text-[11px] text-muted-foreground">
            {num(linkedFarmers.get(f.id) ?? 0)} on CropNest
          </p>
        </div>
      ),
    },
    {
      key: "turnover",
      header: "Turnover",
      align: "right",
      sortValue: (f) => f.turnover,
      cell: (f) => <span className="num font-medium">{inrCompact(f.turnover)}</span>,
    },
    {
      key: "registered",
      header: "Registered",
      sortValue: (f) => f.registeredOn,
      cell: (f) => <span className="num text-muted-foreground">{formatDate(f.registeredOn)}</span>,
    },
    {
      key: "verified",
      header: "Verification",
      sortValue: (f) => f.verified,
      cell: (f) => <StatusBadge status={f.verified} />,
    },
    {
      key: "account",
      header: "Account",
      sortValue: (f) => f.account,
      cell: (f) => <StatusBadge status={f.account} />,
    },
  ];

  const filters: TableFilter<Fpo>[] = [
    {
      id: "verified",
      label: "Verification",
      accessor: (f) => f.verified,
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

  const verified = data.fpos.filter((f) => f.verified === "Verified").length;
  const totalMembers = data.fpos.reduce((sum, f) => sum + f.members, 0);
  const platformFarmers = data.farmers.filter((f) => f.fpoId).length;

  return (
    <>
      <DirectoryPage<Fpo>
        title="FPO management"
        description="Farmer Producer Organisations aggregating smallholder produce — registration, member farmers, aggregation and trade."
        summary={[
          { label: "Registered FPOs", value: num(data.fpos.length), hint: "Spanning 16 districts" },
          {
            label: "Verified FPOs",
            value: num(verified),
            tone: "brand",
            hint: `${data.fpos.filter((f) => f.verified !== "Verified").length} pending or rejected`,
          },
          {
            label: "Declared members",
            value: num(totalMembers),
            tone: "info",
            hint: "Self-reported at registration",
          },
          {
            label: "Farmers mapped",
            value: num(platformFarmers),
            tone: "brand",
            hint: "Linked to an FPO on CropNest",
          },
        ]}
        rows={data.fpos}
        columns={columns}
        getRowId={(f) => f.id}
        searchText={(f) =>
          `${f.name} ${f.id} ${f.regNo} ${f.contactPerson} ${f.district} ${f.state}`
        }
        searchPlaceholder="Search FPO name, registration no.…"
        filters={filters}
        initialSort={{ key: "members", dir: "desc" }}
        exportFileName="cropnest-fpos.csv"
        exportRow={(f) => ({
          "FPO ID": f.id,
          Name: f.name,
          "Registration no.": f.regNo,
          "Contact person": f.contactPerson,
          Phone: f.phone,
          Email: f.email,
          District: f.district,
          State: f.state,
          "Declared members": f.members,
          "Farmers on CropNest": linkedFarmers.get(f.id) ?? 0,
          "Turnover (INR)": f.turnover,
          Verification: f.verified,
          Account: f.account,
        })}
        detailHref={(f) => `/fpos/${f.id}`}
        addLabel="Add FPO"
        add={{
          title: "Register a new FPO",
          description:
            "Add a producer company. Verification typically takes 2 working days after documents are uploaded.",
          fields: FPO_FIELDS,
          submitLabel: "Create FPO",
          onSubmit: (v) => {
            addRecord(
              "fpos",
              {
                id: nextId("CN-FP-", data.fpos),
                name: v.name.trim(),
                regNo: v.regNo.trim().toUpperCase(),
                district: v.district.trim(),
                state: v.state,
                contactPerson: v.contactPerson.trim(),
                phone: v.phone.trim(),
                email: v.email.trim(),
                members: Number(v.members),
                registeredOn: new Date().toISOString().slice(0, 10),
                verified: "Pending",
                account: "Pending",
                turnover: 0,
                crops: [v.primaryCrop],
              },
              {
                message: `${v.name.trim()} registered`,
                audit: { action: "Added FPO", module: "FPO Management" },
              },
            );
            return undefined;
          },
        }}
        edit={{
          title: (f) => `Edit ${f.name}`,
          fields: FPO_FIELDS,
          initialValues: (f) => ({
            name: f.name,
            regNo: f.regNo,
            contactPerson: f.contactPerson,
            phone: f.phone,
            email: f.email,
            district: f.district,
            state: f.state,
            members: String(f.members),
            primaryCrop: f.crops[0] ?? CROPS[0].name,
          }),
          onSubmit: (f, v) => {
            patch(
              "fpos",
              f.id,
              {
                name: v.name.trim(),
                regNo: v.regNo.trim().toUpperCase(),
                contactPerson: v.contactPerson.trim(),
                phone: v.phone.trim(),
                email: v.email.trim(),
                district: v.district.trim(),
                state: v.state,
                members: Number(v.members),
                crops: [v.primaryCrop],
              },
              {
                message: `${v.name.trim()} updated`,
                audit: { action: "Edited FPO", module: "FPO Management" },
              },
            );
            return undefined;
          },
        }}
        rowActions={(f, { edit, view }) => [
          { label: "View FPO", icon: <Eye />, onSelect: view },
          { label: "Edit details", icon: <Pencil />, onSelect: edit },
          {
            label: "Approve verification",
            icon: <BadgeCheck />,
            hidden: f.verified === "Verified",
            onSelect: () =>
              setEntityVerification({
                collection: "fpos",
                id: f.id,
                field: "verified",
                decision: "Approved",
                label: f.name,
                module: "FPO Management",
              }),
          },
          {
            label: "Reject verification",
            icon: <XCircle />,
            tone: "danger",
            hidden: f.verified === "Verified" || f.verified === "Rejected",
            onSelect: () => setConfirm({ type: "reject", fpo: f }),
          },
          {
            label: "Suspend organisation",
            icon: <Ban />,
            tone: "danger",
            hidden: f.account !== "Active",
            onSelect: () => setConfirm({ type: "suspend", fpo: f }),
          },
          {
            label: "Reactivate organisation",
            icon: <PlayCircle />,
            hidden: f.account === "Active",
            onSelect: () => setConfirm({ type: "reactivate", fpo: f }),
          },
          {
            label: "View associated farmers",
            icon: <UsersRound />,
            onSelect: () => router.push(`/fpos/${f.id}?tab=farmers`),
          },
        ]}
      />

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={
          confirm?.type === "reject"
            ? `Reject verification for ${confirm.fpo.name}?`
            : confirm?.type === "suspend"
              ? `Suspend ${confirm?.fpo.name ?? ""}?`
              : `Reactivate ${confirm?.fpo.name ?? ""}?`
        }
        description={
          confirm?.type === "reject"
            ? "The FPO cannot aggregate or sell produce on CropNest until the registration documents are re-submitted."
            : confirm?.type === "suspend"
              ? "Suspended FPOs cannot trade, and member farmers keep their individual accounts."
              : "The FPO can trade and manage members again."
        }
        confirmLabel={
          confirm?.type === "reject"
            ? "Reject verification"
            : confirm?.type === "suspend"
              ? "Suspend organisation"
              : "Reactivate organisation"
        }
        tone={confirm?.type === "reactivate" ? "default" : "danger"}
        requireReason={confirm?.type === "reject"}
        reasonLabel="Rejection reason"
        reasonPlaceholder="e.g. Board resolution missing authorised signatory."
        onConfirm={(reason) => {
          if (!confirm) return;
          if (confirm.type === "reject") {
            setEntityVerification({
              collection: "fpos",
              id: confirm.fpo.id,
              field: "verified",
              decision: "Rejected",
              label: confirm.fpo.name,
              module: "FPO Management",
              reason,
            });
          } else {
            setAccountStatus({
              collection: "fpos",
              id: confirm.fpo.id,
              account: confirm.type === "suspend" ? "Suspended" : "Active",
              label: confirm.fpo.name,
              module: "FPO Management",
            });
          }
          setConfirm(null);
        }}
      />
    </>
  );
}
