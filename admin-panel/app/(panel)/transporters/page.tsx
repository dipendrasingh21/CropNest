"use client";

import { BadgeCheck, Ban, Eye, Pencil, PlayCircle, Truck, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { DirectoryPage } from "@/components/admin/directory";
import type { FormField } from "@/components/admin/record-form";
import type { Column, TableFilter } from "@/components/kit/data-table";
import { ConfirmDialog } from "@/components/kit/overlays";
import { Avatar, StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { STATES, type Transporter } from "@/lib/data";
import { num } from "@/lib/format";
import { nextId } from "@/lib/ids";

const TRANSPORTER_FIELDS: FormField[] = [
  { name: "name", label: "Contact person", required: true, placeholder: "e.g. Kiran Gaikwad" },
  { name: "company", label: "Company name", required: true, placeholder: "e.g. Sai Roadlines" },
  { name: "phone", label: "Phone", type: "tel", required: true, placeholder: "+91 98765 43210" },
  {
    name: "email",
    label: "Email",
    type: "email",
    required: true,
    placeholder: "ops@transporter.com",
  },
  { name: "city", label: "Base city / district", required: true, placeholder: "e.g. Nashik" },
  { name: "state", label: "State", type: "select", options: STATES },
];

type ConfirmState = { type: "reject" | "suspend" | "reactivate"; transporter: Transporter } | null;

export default function TransportersPage() {
  const router = useRouter();
  const { data, addRecord, patch, setEntityVerification, setAccountStatus } = useAdmin();
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const fleetStats = useMemo(() => {
    const map = new Map<string, { vehicles: number; onTrip: number; categories: string[] }>();
    for (const v of data.vehicles) {
      const row = map.get(v.transporterId) ?? { vehicles: 0, onTrip: 0, categories: [] };
      row.vehicles += 1;
      if (v.status === "On Trip") row.onTrip += 1;
      if (!row.categories.includes(v.category)) row.categories.push(v.category);
      map.set(v.transporterId, row);
    }
    return map;
  }, [data.vehicles]);

  const columns: Column<Transporter>[] = [
    {
      key: "company",
      header: "Transporter",
      sortValue: (t) => t.company,
      cell: (t) => (
        <div className="flex items-center gap-3">
          <Avatar name={t.company} size="sm" />
          <div className="min-w-0">
            <p className="max-w-52 truncate font-medium text-foreground">{t.company}</p>
            <p className="text-[11px] text-muted-foreground">
              {t.name} · <span className="font-mono">{t.id}</span>
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      cell: (t) => (
        <div className="leading-tight">
          <p className="num">{t.phone}</p>
          <p className="max-w-44 truncate text-[11px] text-muted-foreground">{t.email}</p>
        </div>
      ),
    },
    {
      key: "location",
      header: "Operating in",
      sortValue: (t) => t.state + t.city,
      cell: (t) => (
        <div className="leading-tight">
          <p>{t.city}</p>
          <p className="max-w-44 truncate text-[11px] text-muted-foreground">
            {t.operatingIn.join(" · ")}
          </p>
        </div>
      ),
    },
    {
      key: "vehicles",
      header: "Fleet",
      align: "right",
      sortValue: (t) => fleetStats.get(t.id)?.vehicles ?? 0,
      cell: (t) => {
        const stats = fleetStats.get(t.id);
        return (
          <div className="leading-tight">
            <p className="num font-medium">{num(stats?.vehicles ?? 0)} vehicles</p>
            <p className="text-[11px] text-muted-foreground">
              {stats?.categories.slice(0, 2).join(", ") || "—"}
              {stats && stats.categories.length > 2 ? ` +${stats.categories.length - 2}` : ""}
            </p>
          </div>
        );
      },
    },
    {
      key: "verified",
      header: "Verification",
      sortValue: (t) => t.verified,
      cell: (t) => <StatusBadge status={t.verified} />,
    },
    {
      key: "account",
      header: "Account",
      sortValue: (t) => t.account,
      cell: (t) => <StatusBadge status={t.account} />,
    },
  ];

  const filters: TableFilter<Transporter>[] = [
    {
      id: "verified",
      label: "Verification",
      accessor: (t) => t.verified,
      options: ["Verified", "Pending", "In Review", "Rejected"],
    },
    {
      id: "account",
      label: "Account",
      accessor: (t) => t.account,
      options: ["Active", "Pending", "Suspended"],
    },
    { id: "state", label: "State", accessor: (t) => t.state, options: STATES },
  ];

  const verified = data.transporters.filter((t) => t.verified === "Verified").length;
  const awaiting = data.transporters.filter(
    (t) => t.verified === "Pending" || t.verified === "In Review",
  ).length;
  const onTrip = data.vehicles.filter((v) => v.status === "On Trip").length;

  return (
    <>
      <DirectoryPage<Transporter>
        title="Transporter management"
        description="Fleet partners moving produce between farms, storage facilities and buyers — verification, vehicles, drivers and trip history."
        summary={[
          {
            label: "Transporters",
            value: num(data.transporters.length),
            hint: `${num(data.vehicles.length)} vehicles registered`,
          },
          {
            label: "Verified partners",
            value: num(verified),
            tone: "brand",
            hint: `${awaiting} awaiting document review`,
          },
          {
            label: "Vehicles on trip",
            value: num(onTrip),
            tone: "info",
            hint: `${num(data.vehicles.length - onTrip - data.vehicles.filter((v) => v.status === "Maintenance").length)} available now`,
          },
          {
            label: "Drivers onboarded",
            value: num(data.drivers.length),
            hint: `${data.drivers.filter((d) => d.status === "On Duty").length} currently on duty`,
          },
        ]}
        rows={data.transporters}
        columns={columns}
        getRowId={(t) => t.id}
        searchText={(t) =>
          `${t.company} ${t.name} ${t.id} ${t.phone} ${t.email} ${t.city} ${t.state}`
        }
        searchPlaceholder="Search company, driver, city…"
        filters={filters}
        initialSort={{ key: "vehicles", dir: "desc" }}
        exportFileName="cropnest-transporters.csv"
        exportRow={(t) => ({
          "Transporter ID": t.id,
          Company: t.company,
          "Contact person": t.name,
          Phone: t.phone,
          Email: t.email,
          City: t.city,
          State: t.state,
          Vehicles: fleetStats.get(t.id)?.vehicles ?? 0,
          "Operating in": t.operatingIn.join("; "),
          Verification: t.verified,
          Account: t.account,
        })}
        detailHref={(t) => `/transporters/${t.id}`}
        addLabel="Add transporter"
        add={{
          title: "Add a transporter",
          description:
            "Register a fleet partner. Vehicles and drivers can be added after onboarding.",
          fields: TRANSPORTER_FIELDS,
          submitLabel: "Create transporter",
          onSubmit: (v) => {
            addRecord(
              "transporters",
              {
                id: nextId("CN-TR-", data.transporters),
                name: v.name.trim(),
                company: v.company.trim(),
                phone: v.phone.trim(),
                email: v.email.trim(),
                city: v.city.trim(),
                state: v.state,
                registeredOn: new Date().toISOString().slice(0, 10),
                verified: "Pending",
                account: "Pending",
                operatingIn: [v.state],
              },
              {
                message: `${v.company.trim()} added as a transporter`,
                audit: { action: "Added transporter", module: "Transporters" },
              },
            );
            return undefined;
          },
        }}
        edit={{
          title: (t) => `Edit ${t.company}`,
          fields: TRANSPORTER_FIELDS,
          initialValues: (t) => ({
            name: t.name,
            company: t.company,
            phone: t.phone,
            email: t.email,
            city: t.city,
            state: t.state,
          }),
          onSubmit: (t, v) => {
            patch(
              "transporters",
              t.id,
              {
                name: v.name.trim(),
                company: v.company.trim(),
                phone: v.phone.trim(),
                email: v.email.trim(),
                city: v.city.trim(),
                state: v.state,
              },
              {
                message: `${v.company.trim()} updated`,
                audit: { action: "Edited transporter", module: "Transporters" },
              },
            );
            return undefined;
          },
        }}
        rowActions={(t, { edit, view }) => [
          { label: "View transporter", icon: <Eye />, onSelect: view },
          { label: "Edit details", icon: <Pencil />, onSelect: edit },
          {
            label: "Approve verification",
            icon: <BadgeCheck />,
            hidden: t.verified === "Verified",
            onSelect: () =>
              setEntityVerification({
                collection: "transporters",
                id: t.id,
                field: "verified",
                decision: "Approved",
                label: t.company,
                module: "Transporters",
              }),
          },
          {
            label: "Reject verification",
            icon: <XCircle />,
            tone: "danger",
            hidden: t.verified === "Verified" || t.verified === "Rejected",
            onSelect: () => setConfirm({ type: "reject", transporter: t }),
          },
          {
            label: "Suspend account",
            icon: <Ban />,
            tone: "danger",
            hidden: t.account !== "Active",
            onSelect: () => setConfirm({ type: "suspend", transporter: t }),
          },
          {
            label: "Reactivate account",
            icon: <PlayCircle />,
            hidden: t.account === "Active",
            onSelect: () => setConfirm({ type: "reactivate", transporter: t }),
          },
          {
            label: "View vehicles",
            icon: <Truck />,
            onSelect: () => router.push(`/transporters/${t.id}?tab=vehicles`),
          },
        ]}
      />

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={
          confirm?.type === "reject"
            ? `Reject verification for ${confirm.transporter.company}?`
            : confirm?.type === "suspend"
              ? `Suspend ${confirm?.transporter.company ?? ""}?`
              : `Reactivate ${confirm?.transporter.company ?? ""}?`
        }
        description={
          confirm?.type === "reject"
            ? "The partner will be removed from dispatch allocation until documents are re-submitted."
            : confirm?.type === "suspend"
              ? "Suspended transporters are not assigned new consignments and trip payouts are held."
              : "The partner can be assigned consignments and receive trip payouts again."
        }
        confirmLabel={
          confirm?.type === "reject"
            ? "Reject verification"
            : confirm?.type === "suspend"
              ? "Suspend account"
              : "Reactivate account"
        }
        tone={confirm?.type === "reactivate" ? "default" : "danger"}
        requireReason={confirm?.type === "reject"}
        reasonLabel="Rejection reason"
        reasonPlaceholder="e.g. Vehicle RC for two trucks is expired."
        onConfirm={(reason) => {
          if (!confirm) return;
          if (confirm.type === "reject") {
            setEntityVerification({
              collection: "transporters",
              id: confirm.transporter.id,
              field: "verified",
              decision: "Rejected",
              label: confirm.transporter.company,
              module: "Transporters",
              reason,
            });
          } else {
            setAccountStatus({
              collection: "transporters",
              id: confirm.transporter.id,
              account: confirm.type === "suspend" ? "Suspended" : "Active",
              label: confirm.transporter.company,
              module: "Transporters",
            });
          }
          setConfirm(null);
        }}
      />
    </>
  );
}
