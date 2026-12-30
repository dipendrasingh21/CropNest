"use client";

import { BadgeCheck, Ban, Eye, Pencil, PlayCircle, Warehouse, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { DirectoryPage } from "@/components/admin/directory";
import type { FormField } from "@/components/admin/record-form";
import { useQueryParam } from "@/components/admin/use-query-param";
import type { Column, TableFilter } from "@/components/kit/data-table";
import { ConfirmDialog } from "@/components/kit/overlays";
import { Avatar, InfoNote, StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { STATES, type StorageOwner } from "@/lib/data";
import { compactNumber, num } from "@/lib/format";
import { nextId } from "@/lib/ids";

const OWNER_FIELDS: FormField[] = [
  { name: "name", label: "Owner name", required: true, placeholder: "e.g. Ganesh Pawar" },
  {
    name: "company",
    label: "Company name",
    required: true,
    placeholder: "e.g. Sahyadri Cold Storage",
  },
  { name: "phone", label: "Phone", type: "tel", required: true, placeholder: "+91 98765 43210" },
  {
    name: "email",
    label: "Email",
    type: "email",
    required: true,
    placeholder: "owner@company.com",
  },
  { name: "city", label: "City / district", required: true, placeholder: "e.g. Nashik" },
  { name: "state", label: "State", type: "select", options: STATES },
  {
    name: "gstin",
    label: "GSTIN",
    required: true,
    placeholder: "27ABCDE1234E1Z5",
    hint: "15-character GST identification number",
    validate: (v) =>
      v.replace(/\s/g, "").length !== 15 ? "GSTIN must be exactly 15 characters." : undefined,
  },
];

type ConfirmState = { type: "reject" | "suspend" | "reactivate"; owner: StorageOwner } | null;

export default function StorageOwnersPage() {
  const router = useRouter();
  const { data, addRecord, patch, setEntityVerification, setAccountStatus } = useAdmin();
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [facilityParam] = useQueryParam("facility");

  const facilityStats = useMemo(() => {
    const map = new Map<string, { count: number; capacity: number; occupied: number }>();
    for (const f of data.facilities) {
      const row = map.get(f.ownerId) ?? { count: 0, capacity: 0, occupied: 0 };
      row.count += 1;
      row.capacity += f.totalMt;
      row.occupied += f.occupiedMt;
      map.set(f.ownerId, row);
    }
    return map;
  }, [data.facilities]);

  const facilityHealth = (ownerId: string) => {
    const owned = data.facilities.filter((f) => f.ownerId === ownerId);
    if (owned.some((f) => f.maintenance === "Under Maintenance")) return "Under maintenance";
    if (owned.some((f) => f.tempMonitoring !== "Online")) return "Monitoring alert";
    return "Healthy";
  };
  const facilityFilter =
    facilityParam === "Under maintenance" || facilityParam === "Monitoring alert"
      ? facilityParam
      : null;
  const visibleOwners = facilityFilter
    ? data.storageOwners.filter((o) => facilityHealth(o.id) === facilityFilter)
    : data.storageOwners;

  const columns: Column<StorageOwner>[] = [
    {
      key: "company",
      header: "Storage owner",
      sortValue: (o) => o.company,
      cell: (o) => (
        <div className="flex items-center gap-3">
          <Avatar name={o.company} size="sm" />
          <div className="min-w-0">
            <p className="max-w-56 truncate font-medium text-foreground">{o.company}</p>
            <p className="text-[11px] text-muted-foreground">
              {o.name} · <span className="font-mono">{o.id}</span>
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      cell: (o) => (
        <div className="leading-tight">
          <p className="num">{o.phone}</p>
          <p className="max-w-44 truncate text-[11px] text-muted-foreground">{o.email}</p>
        </div>
      ),
    },
    {
      key: "location",
      header: "Location",
      sortValue: (o) => o.state + o.city,
      cell: (o) => (
        <div className="leading-tight">
          <p>{o.city}</p>
          <p className="text-[11px] text-muted-foreground">{o.state}</p>
        </div>
      ),
    },
    {
      key: "facilities",
      header: "Facilities",
      align: "right",
      sortValue: (o) => facilityStats.get(o.id)?.count ?? 0,
      cell: (o) => (
        <span className="num font-medium">{num(facilityStats.get(o.id)?.count ?? 0)}</span>
      ),
    },
    {
      key: "capacity",
      header: "Capacity",
      align: "right",
      sortValue: (o) => facilityStats.get(o.id)?.capacity ?? 0,
      cell: (o) => (
        <div className="leading-tight">
          <p className="num font-medium">
            {compactNumber(facilityStats.get(o.id)?.capacity ?? 0)} MT
          </p>
          <p className="num text-[11px] text-muted-foreground">
            {Math.round(
              ((facilityStats.get(o.id)?.occupied ?? 0) /
                Math.max(1, facilityStats.get(o.id)?.capacity ?? 1)) *
                100,
            )}
            % occupied
          </p>
        </div>
      ),
    },
    {
      key: "verified",
      header: "Verification",
      sortValue: (o) => o.verified,
      cell: (o) => <StatusBadge status={o.verified} />,
    },
    {
      key: "account",
      header: "Account",
      sortValue: (o) => o.account,
      cell: (o) => <StatusBadge status={o.account} />,
    },
  ];

  const filters: TableFilter<StorageOwner>[] = [
    {
      id: "verified",
      label: "Verification",
      accessor: (o) => o.verified,
      options: ["Verified", "Pending", "In Review", "Rejected"],
    },
    {
      id: "account",
      label: "Account",
      accessor: (o) => o.account,
      options: ["Active", "Pending", "Suspended"],
    },
    { id: "state", label: "State", accessor: (o) => o.state, options: STATES },
    {
      id: "facility",
      label: "Facility health",
      accessor: (o) => facilityHealth(o.id),
      options: ["Under maintenance", "Monitoring alert", "Healthy"],
    },
  ];

  const verified = data.storageOwners.filter((o) => o.verified === "Verified").length;
  const awaiting = data.storageOwners.filter(
    (o) => o.verified === "Pending" || o.verified === "In Review",
  ).length;
  const totalCapacity = data.facilities.reduce((sum, f) => sum + f.totalMt, 0);
  const alerts = data.facilities.filter((f) => f.tempMonitoring !== "Online").length;

  return (
    <>
      <DirectoryPage<StorageOwner>
        title="Storage owner management"
        description="Cold storages, controlled-atmosphere units and warehouses — owner verification, facility capacity and monitoring health."
        summary={[
          {
            label: "Storage owners",
            value: num(data.storageOwners.length),
            hint: `${data.facilities.length} facilities listed`,
          },
          {
            label: "Verified owners",
            value: num(verified),
            tone: "brand",
            hint: `${awaiting} awaiting verification`,
          },
          {
            label: "Total capacity",
            value: `${compactNumber(totalCapacity)} MT`,
            tone: "info",
            hint: "Across all storage types",
          },
          {
            label: "Monitoring alerts",
            value: num(alerts),
            tone: alerts > 0 ? "warning" : "brand",
            hint: "Temperature sensors offline or alerting",
          },
        ]}
        note={
          facilityFilter ? (
            <InfoNote tone={facilityFilter === "Under maintenance" ? "warning" : "info"}>
              Showing {visibleOwners.length} storage{" "}
              {visibleOwners.length === 1 ? "owner" : "owners"} with facilities flagged “
              {facilityFilter}”.{" "}
              <Link
                href="/storage-owners"
                className="font-semibold underline underline-offset-4 hover:no-underline"
              >
                Clear filter
              </Link>
            </InfoNote>
          ) : undefined
        }
        rows={visibleOwners}
        columns={columns}
        getRowId={(o) => o.id}
        searchText={(o) =>
          `${o.company} ${o.name} ${o.id} ${o.phone} ${o.email} ${o.city} ${o.state} ${o.gstin}`
        }
        searchPlaceholder="Search company, owner, city…"
        filters={filters}
        initialSort={{ key: "capacity", dir: "desc" }}
        exportFileName="cropnest-storage-owners.csv"
        exportRow={(o) => ({
          "Owner ID": o.id,
          Owner: o.name,
          Company: o.company,
          Phone: o.phone,
          Email: o.email,
          City: o.city,
          State: o.state,
          GSTIN: o.gstin,
          Facilities: facilityStats.get(o.id)?.count ?? 0,
          "Capacity (MT)": facilityStats.get(o.id)?.capacity ?? 0,
          Verification: o.verified,
          Account: o.account,
        })}
        detailHref={(o) => `/storage-owners/${o.id}`}
        addLabel="Add storage owner"
        add={{
          title: "Add a storage owner",
          description:
            "Register a storage partner. Facilities can be attached after the owner record is verified.",
          fields: OWNER_FIELDS,
          submitLabel: "Create owner",
          onSubmit: (v) => {
            addRecord(
              "storageOwners",
              {
                id: nextId("CN-SO-", data.storageOwners),
                name: v.name.trim(),
                company: v.company.trim(),
                phone: v.phone.trim(),
                email: v.email.trim(),
                city: v.city.trim(),
                state: v.state,
                registeredOn: new Date().toISOString().slice(0, 10),
                verified: "Pending",
                account: "Pending",
                gstin: v.gstin.trim().toUpperCase(),
              },
              {
                message: `${v.company.trim()} added as a storage partner`,
                audit: { action: "Added storage owner", module: "Storage Owners" },
              },
            );
            return undefined;
          },
        }}
        edit={{
          title: (o) => `Edit ${o.company}`,
          fields: OWNER_FIELDS,
          initialValues: (o) => ({
            name: o.name,
            company: o.company,
            phone: o.phone,
            email: o.email,
            city: o.city,
            state: o.state,
            gstin: o.gstin,
          }),
          onSubmit: (o, v) => {
            patch(
              "storageOwners",
              o.id,
              {
                name: v.name.trim(),
                company: v.company.trim(),
                phone: v.phone.trim(),
                email: v.email.trim(),
                city: v.city.trim(),
                state: v.state,
                gstin: v.gstin.trim().toUpperCase(),
              },
              {
                message: `${v.company.trim()} updated`,
                audit: { action: "Edited storage owner", module: "Storage Owners" },
              },
            );
            return undefined;
          },
        }}
        rowActions={(o, { edit, view }) => [
          { label: "View owner", icon: <Eye />, onSelect: view },
          { label: "Edit details", icon: <Pencil />, onSelect: edit },
          {
            label: "Approve verification",
            icon: <BadgeCheck />,
            hidden: o.verified === "Verified",
            onSelect: () =>
              setEntityVerification({
                collection: "storageOwners",
                id: o.id,
                field: "verified",
                decision: "Approved",
                label: o.company,
                module: "Storage Owners",
              }),
          },
          {
            label: "Reject verification",
            icon: <XCircle />,
            tone: "danger",
            hidden: o.verified === "Verified" || o.verified === "Rejected",
            onSelect: () => setConfirm({ type: "reject", owner: o }),
          },
          {
            label: "Suspend account",
            icon: <Ban />,
            tone: "danger",
            hidden: o.account !== "Active",
            onSelect: () => setConfirm({ type: "suspend", owner: o }),
          },
          {
            label: "Reactivate account",
            icon: <PlayCircle />,
            hidden: o.account === "Active",
            onSelect: () => setConfirm({ type: "reactivate", owner: o }),
          },
          {
            label: "View facilities",
            icon: <Warehouse />,
            onSelect: () => router.push(`/storage-owners/${o.id}?tab=facilities`),
          },
        ]}
      />

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={
          confirm?.type === "reject"
            ? `Reject verification for ${confirm.owner.company}?`
            : confirm?.type === "suspend"
              ? `Suspend ${confirm?.owner.company ?? ""}?`
              : `Reactivate ${confirm?.owner.company ?? ""}?`
        }
        description={
          confirm?.type === "reject"
            ? "Facilities linked to this owner will be hidden from farmers until the documents are re-submitted."
            : confirm?.type === "suspend"
              ? "Suspended owners cannot accept new storage bookings and payouts are paused."
              : "The owner can accept bookings and receive payouts again."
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
        reasonPlaceholder="e.g. Fire safety NOC expired on 30 Nov 2026."
        onConfirm={(reason) => {
          if (!confirm) return;
          if (confirm.type === "reject") {
            setEntityVerification({
              collection: "storageOwners",
              id: confirm.owner.id,
              field: "verified",
              decision: "Rejected",
              label: confirm.owner.company,
              module: "Storage Owners",
              reason,
            });
          } else {
            setAccountStatus({
              collection: "storageOwners",
              id: confirm.owner.id,
              account: confirm.type === "suspend" ? "Suspended" : "Active",
              label: confirm.owner.company,
              module: "Storage Owners",
            });
          }
          setConfirm(null);
        }}
      />
    </>
  );
}
