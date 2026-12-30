"use client";

import type { Lookups } from "@/components/admin/lookups";
import {
  bookingColumns,
  bookingExportRow,
  chamberColumns,
  facilityColumns,
  facilityExportRow,
  TabTable,
  transactionColumns,
  transactionExportRow,
} from "@/components/admin/profile/tab-tables";
import {
  buildDocuments,
  DefinitionGrid,
  DocumentsTab,
  SectionCard,
  Timeline,
  type TimelineItem,
} from "@/components/admin/profile/profile-sections";
import { SummaryStrip } from "@/components/admin/directory";
import type { ProfileModel } from "@/components/admin/profile/types";
import { ComparisonBars, GaugeRing } from "@/components/kit/charts";
import { ProgressBar, StatusBadge } from "@/components/kit/primitives";
import type { AdminData, StorageOwner } from "@/lib/data";
import { compactNumber, formatDate, inr, inrCompact, num } from "@/lib/format";

function seedOf(id: string) {
  return Number(id.replace(/\D/g, "")) || 1;
}

export function buildStorageOwnerProfile(
  data: AdminData,
  owner: StorageOwner,
  lookups: Lookups,
): ProfileModel {
  const seed = seedOf(owner.id);
  const facilities = data.facilities.filter((f) => f.ownerId === owner.id);
  const facilityIds = new Set(facilities.map((f) => f.id));
  const ownerChambers = data.chambers.filter((c) => facilityIds.has(c.facilityId));
  const bookings = data.bookings.filter((b) => facilityIds.has(b.facilityId));
  const transactions = data.transactions.filter((t) => t.userId === owner.id);
  const documents = buildDocuments(seed, owner.verified, owner.registeredOn, [
    ["GST Certificate", "Tax registration"],
    ["Warehouse Licence", "Licensing"],
    ["Property Documents", "Ownership"],
    ["Insurance Policy", "Compliance"],
  ]);

  const totalMt = facilities.reduce((sum, f) => sum + f.totalMt, 0);
  const occupiedMt = facilities.reduce((sum, f) => sum + f.occupiedMt, 0);
  const utilisation = totalMt ? (occupiedMt / totalMt) * 100 : 0;
  const activeBookings = bookings.filter((b) => b.status === "Active");
  const bookingRevenue = bookings
    .filter((b) => b.status !== "Cancelled")
    .reduce((sum, b) => sum + b.amount, 0);
  const payouts = transactions
    .filter((t) => t.type === "Payout" && t.status === "Success")
    .reduce((sum, t) => sum + t.amount, 0);
  const alerts = facilities.filter((f) => f.tempMonitoring !== "Online");
  const inMaintenance = facilities.filter((f) => f.maintenance === "Under Maintenance");

  const maintenanceLog: TimelineItem[] = [
    ...inMaintenance.map((f) => ({
      title: `${f.name} under maintenance`,
      detail: "Chamber compressors isolated; alternate capacity re-allocated for active bookings.",
      at: `2026-12-${String(2 + (Number(f.id.slice(-2)) % 22)).padStart(2, "0")}T08:00:00+05:30`,
      tone: "warning" as const,
      badge: "Under Maintenance",
    })),
    ...alerts.map((f) => ({
      title: `Monitoring ${f.tempMonitoring.toLowerCase()} — ${f.name}`,
      detail: "Temperature sensor did not report for 45 minutes. Site engineer notified.",
      at: "2026-12-21T06:45:00+05:30",
      tone: "danger" as const,
      badge: f.tempMonitoring,
    })),
    {
      title: "Annual cold-chain audit completed",
      detail: "All chambers passed the temperature stability test (48-hour run).",
      at: "2026-11-18T11:00:00+05:30",
      tone: "success" as const,
      badge: "Verified",
    },
    {
      title: "Preventive maintenance — compressor set A",
      detail: "Oil change and condenser coil cleaning by authorised technician.",
      at: "2026-10-09T09:30:00+05:30",
      tone: "neutral" as const,
    },
  ];

  const activity: TimelineItem[] = [
    ...bookings.slice(0, 3).map((b) => ({
      title: `Booking ${b.id} ${b.status.toLowerCase()}`,
      detail: `${b.crop} · ${num(b.qty)} qtl · ${b.chamber} · ${inr(b.amount)}`,
      at: `${b.createdAt}`,
      tone: "info" as const,
      badge: b.status,
    })),
    {
      title: "Facility monitoring enabled",
      detail: "Temperature telemetry connected for all operational chambers.",
      at: "2026-09-02T10:15:00+05:30",
      tone: "success" as const,
    },
    {
      title: "Verification approved",
      detail: "Warehouse licence and fire safety NOC verified.",
      at: `${owner.registeredOn}T12:00:00+05:30`,
      tone: owner.verified === "Verified" ? ("success" as const) : ("warning" as const),
      badge: owner.verified,
    },
    {
      title: "Registered on CropNest",
      detail: `${owner.city}, ${owner.state}`,
      at: `${owner.registeredOn}T09:00:00+05:30`,
      tone: "neutral" as const,
    },
  ];

  const capacityTab = (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <SectionCard
        title="Utilisation"
        description="Occupied vs total capacity across your facilities"
      >
        <GaugeRing
          value={utilisation}
          sublabel={`${compactNumber(occupiedMt)} of ${compactNumber(totalMt)} MT`}
        />
        <p className="mt-2 text-center text-xs text-muted-foreground">
          {facilities.length} facilities · {ownerChambers.length} chambers ·{" "}
          {num(totalMt - occupiedMt)} MT available
        </p>
      </SectionCard>
      <SectionCard
        title="Facility occupancy"
        description="Occupied MT per facility"
        className="lg:col-span-2"
      >
        <ComparisonBars
          rows={facilities.map((f) => ({
            label: f.name,
            value: f.occupiedMt,
            secondary: f.totalMt - f.occupiedMt,
            hint: `${Math.round((f.occupiedMt / f.totalMt) * 100)}% of ${compactNumber(f.totalMt)} MT`,
          }))}
          formatter={(v) => `${num(v)} MT`}
        />
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-brand" /> Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-brand-soft" /> Available
          </span>
        </div>
      </SectionCard>
    </div>
  );

  return {
    name: owner.company,
    roleLabel: "Storage Owner",
    id: owner.id,
    meta: [
      `Owner: ${owner.name}`,
      `${owner.city}, ${owner.state}`,
      `Registered ${formatDate(owner.registeredOn)}`,
    ],
    badges: [
      {
        label:
          owner.verified === "Verified" ? "Verified partner" : `Verification ${owner.verified}`,
        tone:
          owner.verified === "Verified"
            ? "success"
            : owner.verified === "Rejected"
              ? "danger"
              : "warning",
      },
      {
        label: owner.account,
        tone:
          owner.account === "Active"
            ? "success"
            : owner.account === "Suspended"
              ? "danger"
              : "warning",
      },
    ],
    summary: [
      {
        label: "Facilities",
        value: num(facilities.length),
        hint: `${ownerChambers.length} chambers configured`,
      },
      {
        label: "Total capacity",
        value: `${compactNumber(totalMt)} MT`,
        tone: "info",
        hint: `${Math.round(utilisation)}% occupied`,
      },
      {
        label: "Active bookings",
        value: num(activeBookings.length),
        tone: "brand",
        hint: `${bookings.length} bookings all time`,
      },
      {
        label: "Booking revenue",
        value: inrCompact(bookingRevenue),
        tone: "brand",
        hint: `Payouts ${inrCompact(payouts)} released`,
      },
    ],
    documents,
    tabs: [
      {
        slug: "overview",
        label: "Overview",
        content: (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <SectionCard
              title="Owner snapshot"
              description="Company and compliance details"
              className="lg:col-span-2"
            >
              <DefinitionGrid
                items={[
                  { label: "Owner name", value: owner.name },
                  { label: "Company", value: owner.company },
                  { label: "Phone", value: owner.phone },
                  { label: "Email", value: owner.email },
                  { label: "Location", value: `${owner.city}, ${owner.state}` },
                  { label: "GSTIN", value: owner.gstin, mono: true },
                  {
                    label: "Facilities",
                    value: `${facilities.length} (${facilities
                      .map((f) => f.type)
                      .filter((v, i, a) => a.indexOf(v) === i)
                      .join(", ")})`,
                  },
                  {
                    label: "Monitoring alerts",
                    value:
                      alerts.length === 0
                        ? "All sensors online"
                        : `${alerts.length} facility sensors alerting`,
                  },
                  { label: "Registered on", value: formatDate(owner.registeredOn) },
                  { label: "Owner ID", value: owner.id, mono: true },
                ]}
              />
            </SectionCard>
            <SectionCard title="Recent activity" description="Bookings and compliance events">
              <Timeline items={activity.slice(0, 6)} />
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "owner",
        label: "Owner information",
        content: (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard title="Owner information" description="Primary contact and identity">
              <DefinitionGrid
                items={[
                  { label: "Owner name", value: owner.name },
                  { label: "Company", value: owner.company },
                  { label: "Phone", value: owner.phone },
                  { label: "Email", value: owner.email },
                  { label: "City / State", value: `${owner.city}, ${owner.state}` },
                  { label: "GSTIN", value: owner.gstin, mono: true },
                ]}
              />
            </SectionCard>
            <SectionCard title="Compliance" description="Licences and verification state">
              <DefinitionGrid
                items={[
                  { label: "Verification status", value: <StatusBadge status={owner.verified} /> },
                  {
                    label: "Warehouse licence",
                    value: `WH-${owner.state.slice(0, 2).toUpperCase()}-${1000 + seed}`,
                  },
                  { label: "Fire safety NOC", value: seed % 6 === 0 ? "Renewal due" : "Valid" },
                  { label: "Insurance cover", value: `₹${1 + (seed % 5)} Cr · storage + transit` },
                  { label: "Account manager", value: "Zoya Khan" },
                  { label: "Onboarded on", value: formatDate(owner.registeredOn) },
                ]}
              />
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "facilities",
        label: "Facilities",
        content: (
          <TabTable
            rows={facilities}
            columns={facilityColumns(lookups)}
            getRowId={(f) => f.id}
            searchText={(f) => `${f.name} ${f.id} ${f.city} ${f.type}`}
            searchPlaceholder="Search facilities…"
            exportFileName={`owner-${owner.id}-facilities.csv`}
            exportRow={(f) => facilityExportRow(f, lookups)}
            emptyDescription="No storage facilities have been attached to this owner yet."
          />
        ),
      },
      {
        slug: "chambers",
        label: "Chambers",
        content: (
          <TabTable
            rows={ownerChambers}
            columns={chamberColumns()}
            getRowId={(c) => c.id}
            searchText={(c) =>
              `${c.name} ${c.id} ${c.crop} ${c.status} ${lookups.facilityName(c.facilityId)}`
            }
            searchPlaceholder="Search chambers…"
            exportFileName={`owner-${owner.id}-chambers.csv`}
            exportRow={(c) => ({
              Chamber: c.name,
              Facility: lookups.facilityName(c.facilityId),
              Crop: c.crop,
              "Capacity (MT)": c.capacityMt,
              "Occupied (MT)": c.occupiedMt,
              "Temperature (C)": c.temperatureC,
              "Target (C)": c.targetC,
              Status: c.status,
            })}
            pageSize={8}
            emptyDescription="No chambers configured for these facilities yet."
          />
        ),
      },
      { slug: "capacity", label: "Capacity analytics", content: capacityTab },
      {
        slug: "bookings",
        label: "Storage bookings",
        content: (
          <TabTable
            rows={bookings}
            columns={bookingColumns(lookups)}
            getRowId={(b) => b.id}
            searchText={(b) => `${b.id} ${b.crop} ${b.status} ${lookups.farmerName(b.farmerId)}`}
            searchPlaceholder="Search bookings…"
            exportFileName={`owner-${owner.id}-bookings.csv`}
            exportRow={(b) => bookingExportRow(b, lookups)}
            emptyDescription="Bookings at this owner's facilities will appear here."
          />
        ),
      },
      {
        slug: "maintenance",
        label: "Maintenance",
        content: (
          <div className="space-y-4">
            <SectionCard
              title="Facility maintenance status"
              description="Operational state and sensor health"
            >
              <ul className="divide-y divide-border">
                {facilities.map((f) => (
                  <li key={f.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-foreground">{f.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {f.type} · {f.chamberCount} chambers · established {f.established}
                      </p>
                    </div>
                    <StatusBadge status={f.tempMonitoring} />
                    <StatusBadge status={f.maintenance} />
                  </li>
                ))}
              </ul>
            </SectionCard>
            <SectionCard
              title="Maintenance log"
              description="Recent service and inspection records"
            >
              <Timeline items={maintenanceLog} />
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "revenue",
        label: "Revenue",
        content: (
          <div className="space-y-4">
            <SummaryStrip
              items={[
                {
                  label: "Booking value",
                  value: inrCompact(bookingRevenue),
                  tone: "brand",
                  hint: `${bookings.length} bookings`,
                },
                {
                  label: "Active booking value",
                  value: inrCompact(activeBookings.reduce((s, b) => s + b.amount, 0)),
                  tone: "info",
                  hint: `${activeBookings.length} running contracts`,
                },
                {
                  label: "Payouts released",
                  value: inrCompact(payouts),
                  tone: "brand",
                  hint: "Settled to registered bank account",
                },
                {
                  label: "Avg. realisation / qtl",
                  value: inr(
                    bookings.length
                      ? Math.round(
                          bookingRevenue /
                            Math.max(
                              1,
                              bookings.reduce((s, b) => s + b.qty, 0),
                            ),
                        )
                      : 0,
                  ),
                  hint: "Per quintal per storage cycle",
                },
              ]}
            />
            <TabTable
              rows={transactions}
              columns={transactionColumns({ hideUser: true })}
              getRowId={(t) => t.id}
              searchText={(t) => `${t.id} ${t.type} ${t.status} ${t.refId}`}
              searchPlaceholder="Search payouts and fees…"
              exportFileName={`owner-${owner.id}-transactions.csv`}
              exportRow={transactionExportRow}
              emptyDescription="Payouts and storage fee settlements will appear here."
            />
          </div>
        ),
      },
      {
        slug: "documents",
        label: "Documents",
        content: <DocumentsTab documents={documents} ownerName={owner.company} />,
      },
      {
        slug: "activity",
        label: "Activity history",
        content: (
          <SectionCard
            title="Activity history"
            description="Every recorded event on this storage partner"
          >
            <Timeline items={[...maintenanceLog, ...activity]} />
          </SectionCard>
        ),
      },
    ],
  };
}

export function FacilityInlineMeter({ occupied, total }: { occupied: number; total: number }) {
  return (
    <div className="min-w-24">
      <p className="num text-xs text-muted-foreground">
        {compactNumber(occupied)} / {compactNumber(total)} MT
      </p>
      <ProgressBar value={(occupied / Math.max(1, total)) * 100} className="mt-1" />
    </div>
  );
}
