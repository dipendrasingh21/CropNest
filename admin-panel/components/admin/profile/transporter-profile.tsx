"use client";

import Link from "next/link";
import type { Lookups } from "@/components/admin/lookups";
import {
  driverColumns,
  TabTable,
  transactionColumns,
  transactionExportRow,
  transportColumns,
  transportExportRow,
  vehicleColumns,
} from "@/components/admin/profile/tab-tables";
import {
  buildDocuments,
  DefinitionGrid,
  DocumentsTab,
  SectionCard,
  Timeline,
  type TimelineItem,
} from "@/components/admin/profile/profile-sections";
import type { ProfileModel } from "@/components/admin/profile/types";
import { RouteTracker } from "@/components/admin/route-tracker";
import { SummaryStrip } from "@/components/admin/directory";
import { StatusBadge } from "@/components/kit/primitives";
import type { AdminData, Transporter } from "@/lib/data";
import { formatDate, inrCompact, num } from "@/lib/format";

function seedOf(id: string) {
  return Number(id.replace(/\D/g, "")) || 1;
}

export function buildTransporterProfile(
  data: AdminData,
  transporter: Transporter,
  lookups: Lookups,
): ProfileModel {
  const seed = seedOf(transporter.id);
  const fleet = data.vehicles.filter((v) => v.transporterId === transporter.id);
  const team = data.drivers.filter((d) => d.transporterId === transporter.id);
  const trips = data.transports.filter((t) => t.transporterId === transporter.id);
  const activeTrips = trips.filter((t) => t.status !== "Delivered");
  const delivered = trips.filter((t) => t.status === "Delivered");
  const transactions = data.transactions.filter((t) => t.userId === transporter.id);
  const documents = buildDocuments(seed, transporter.verified, transporter.registeredOn, [
    ["Vehicle RC", "Vehicle registration"],
    ["Driving Licence", "Driver compliance"],
    ["Insurance Certificate", "Compliance"],
    ["Fleet Permit", "Licensing"],
  ]);

  const payouts = transactions
    .filter((t) => t.type === "Payout" && t.status === "Success")
    .reduce((s, t) => s + t.amount, 0);
  const categories = Array.from(new Set(fleet.map((v) => v.category)));
  const focusTrip = activeTrips[0] ?? trips[0];

  const activity: TimelineItem[] = [
    ...trips.slice(0, 3).map((t) => ({
      title: `Consignment ${t.id} ${t.status.toLowerCase()}`,
      detail: `${t.pickup} → ${t.delivery} · ${num(t.distanceKm)} km`,
      at: `${t.pickupDate}T07:30:00+05:30`,
      tone: t.status === "Delayed" ? ("warning" as const) : ("info" as const),
      badge: t.status,
    })),
    {
      title: "Vehicle added to fleet",
      detail: `${fleet[0]?.category ?? "Truck"} · ${fleet[0]?.regNo ?? "—"}`,
      at: "2026-10-12T11:00:00+05:30",
      tone: "neutral" as const,
    },
    {
      title: "Document verification approved",
      detail: "RC, licence and insurance cross-checked with VAHAN.",
      at: `${transporter.registeredOn}T12:00:00+05:30`,
      tone: transporter.verified === "Verified" ? ("success" as const) : ("warning" as const),
      badge: transporter.verified,
    },
    {
      title: "Registered on CropNest",
      detail: `${transporter.city}, ${transporter.state}`,
      at: `${transporter.registeredOn}T09:00:00+05:30`,
      tone: "neutral" as const,
    },
  ];

  return {
    name: transporter.company,
    roleLabel: "Transporter",
    id: transporter.id,
    meta: [
      `Contact: ${transporter.name}`,
      `${transporter.city}, ${transporter.state}`,
      `Registered ${formatDate(transporter.registeredOn)}`,
    ],
    badges: [
      {
        label:
          transporter.verified === "Verified"
            ? "Verified partner"
            : `Verification ${transporter.verified}`,
        tone:
          transporter.verified === "Verified"
            ? "success"
            : transporter.verified === "Rejected"
              ? "danger"
              : "warning",
      },
      {
        label: transporter.account,
        tone:
          transporter.account === "Active"
            ? "success"
            : transporter.account === "Suspended"
              ? "danger"
              : "warning",
      },
    ],
    summary: [
      {
        label: "Fleet size",
        value: num(fleet.length),
        hint: categories.join(", ") || "No vehicles yet",
      },
      {
        label: "Trips completed",
        value: num(delivered.length),
        tone: "brand",
        hint: `${activeTrips.length} consignments active`,
      },
      {
        label: "Drivers",
        value: num(team.length),
        tone: "info",
        hint: `${team.filter((d) => d.status === "On Duty").length} currently driving`,
      },
      {
        label: "Payouts received",
        value: inrCompact(payouts),
        tone: "brand",
        hint: `${inrCompact(transactions.reduce((s, t) => s + t.amount, 0))} billed to date`,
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
              title="Transporter snapshot"
              description="Fleet, contact and compliance details"
              className="lg:col-span-2"
            >
              <DefinitionGrid
                items={[
                  { label: "Company", value: transporter.company },
                  { label: "Contact person", value: transporter.name },
                  { label: "Phone", value: transporter.phone },
                  { label: "Email", value: transporter.email },
                  { label: "Base location", value: `${transporter.city}, ${transporter.state}` },
                  { label: "Operating states", value: transporter.operatingIn.join(", ") },
                  {
                    label: "Fleet",
                    value: `${fleet.length} vehicles · ${categories.join(", ") || "no vehicles yet"}`,
                  },
                  {
                    label: "Cold-chain capable",
                    value: fleet.some((v) => v.category === "Reefer Truck")
                      ? "Yes — reefer trucks on fleet"
                      : "No reefer vehicles",
                  },
                  { label: "Registered on", value: formatDate(transporter.registeredOn) },
                  { label: "Transporter ID", value: transporter.id, mono: true },
                ]}
              />
            </SectionCard>
            <SectionCard title="Recent activity" description="Trips and verification events">
              <Timeline items={activity.slice(0, 6)} />
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "business",
        label: "Business details",
        content: (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard title="Business details" description="Registration and operating profile">
              <DefinitionGrid
                items={[
                  { label: "Company name", value: transporter.company },
                  { label: "Contact person", value: transporter.name },
                  { label: "Phone", value: transporter.phone },
                  { label: "Email", value: transporter.email },
                  { label: "Base city", value: transporter.city },
                  { label: "Operating states", value: transporter.operatingIn.join(", ") },
                ]}
              />
            </SectionCard>
            <SectionCard
              title="Compliance & performance"
              description="Transport authorisations and service quality"
            >
              <DefinitionGrid
                items={[
                  { label: "Verification", value: <StatusBadge status={transporter.verified} /> },
                  { label: "Account", value: <StatusBadge status={transporter.account} /> },
                  { label: "On-time delivery", value: `${Math.round(80 + (seed % 16))}%` },
                  {
                    label: "Cold-chain capable",
                    value: fleet.some((v) => v.category === "Reefer Truck")
                      ? "Yes — reefer trucks on fleet"
                      : "No",
                  },
                  {
                    label: "Alerts in last 30 days",
                    value: trips.filter((t) => t.status === "Delayed").length
                      ? `${trips.filter((t) => t.status === "Delayed").length} delayed consignments`
                      : "None",
                  },
                  { label: "Account manager", value: "Rohan Deshpande" },
                ]}
              />
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "vehicles",
        label: "Vehicles",
        content: (
          <TabTable
            rows={fleet}
            columns={vehicleColumns(lookups)}
            getRowId={(v) => v.id}
            searchText={(v) =>
              `${v.regNo} ${v.category} ${v.status} ${lookups.driver(v.driverId)?.name ?? ""}`
            }
            searchPlaceholder="Search vehicles…"
            exportFileName={`transporter-${transporter.id}-vehicles.csv`}
            exportRow={(v) => ({
              "Vehicle ID": v.id,
              "Registration number": v.regNo,
              Category: v.category,
              "Capacity (MT)": v.capacityMt,
              Status: v.status,
              Driver: lookups.driver(v.driverId)?.name ?? "",
              Maintenance: v.maintenance,
              "Last service": v.lastService,
            })}
            emptyDescription="Vehicles added to this fleet will appear here."
          />
        ),
      },
      {
        slug: "drivers",
        label: "Drivers",
        content: (
          <TabTable
            rows={team}
            columns={driverColumns()}
            getRowId={(d) => d.id}
            searchText={(d) => `${d.name} ${d.phone} ${d.licenseNo}`}
            searchPlaceholder="Search drivers…"
            exportFileName={`transporter-${transporter.id}-drivers.csv`}
            exportRow={(d) => ({
              "Driver ID": d.id,
              Name: d.name,
              Phone: d.phone,
              "Licence no.": d.licenseNo,
              "Experience (yrs)": d.experienceYears,
              Rating: d.rating,
              Status: d.status,
            })}
            emptyDescription="Drivers employed by this transporter will appear here."
          />
        ),
      },
      {
        slug: "orders",
        label: "Transport orders",
        content: (
          <TabTable
            rows={trips}
            columns={transportColumns(lookups, { hideTransporter: true })}
            getRowId={(t) => t.id}
            searchText={(t) => `${t.id} ${t.orderId} ${t.pickup} ${t.delivery} ${t.status}`}
            searchPlaceholder="Search consignments…"
            exportFileName={`transporter-${transporter.id}-consignments.csv`}
            exportRow={(t) => transportExportRow(t, lookups)}
            emptyDescription="Consignments assigned to this fleet will appear here."
          />
        ),
      },
      {
        slug: "tracking",
        label: "Live tracking",
        content: focusTrip ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <SectionCard
              title="Live consignment"
              description={`${focusTrip.id} · Order ${focusTrip.orderId}`}
              className="lg:col-span-2"
            >
              <RouteTracker
                transport={focusTrip}
                vehicle={lookups.vehicle(focusTrip.vehicleId)}
                driver={lookups.driver(focusTrip.driverId)}
              />
            </SectionCard>
            <SectionCard
              title="Active consignments"
              description="Tap a consignment to open it in Transport Management"
            >
              {activeTrips.length === 0 ? (
                <p className="py-4 text-[13px] text-muted-foreground">
                  No consignments are on the road right now.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {activeTrips.slice(0, 6).map((t) => (
                    <li key={t.id}>
                      <Link
                        href={`/transport?t=${t.id}`}
                        className="block rounded-xl border border-border px-3.5 py-3 transition hover:border-brand/40 hover:bg-brand-tint/60"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-medium text-foreground">
                            {t.id}
                          </span>
                          <StatusBadge status={t.status} />
                        </div>
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {t.pickup} → {t.delivery}
                        </p>
                        <p className="num mt-1 text-[11px] font-medium text-brand-ink">
                          {t.progress}% complete
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        ) : (
          <SectionCard title="Live tracking" description="No consignments assigned yet">
            <p className="py-4 text-[13px] text-muted-foreground">
              Assign a consignment from Transport Management to start tracking this fleet.
            </p>
          </SectionCard>
        ),
      },
      {
        slug: "history",
        label: "Delivery history",
        content: (
          <TabTable
            rows={delivered}
            columns={transportColumns(lookups, { hideTransporter: true })}
            getRowId={(t) => t.id}
            searchText={(t) => `${t.id} ${t.orderId} ${t.pickup} ${t.delivery}`}
            searchPlaceholder="Search completed deliveries…"
            exportFileName={`transporter-${transporter.id}-delivery-history.csv`}
            exportRow={(t) => transportExportRow(t, lookups)}
            emptyDescription="Completed deliveries will appear here."
          />
        ),
      },
      {
        slug: "payments",
        label: "Payments",
        content: (
          <div className="space-y-4">
            <SummaryStrip
              items={[
                {
                  label: "Total billed",
                  value: inrCompact(transactions.reduce((s, t) => s + t.amount, 0)),
                  tone: "info",
                  hint: `${transactions.length} ledger entries`,
                },
                {
                  label: "Payouts released",
                  value: inrCompact(payouts),
                  tone: "brand",
                  hint: "Settled to registered bank account",
                },
                {
                  label: "Pending settlement",
                  value: inrCompact(
                    transactions
                      .filter((t) => t.status === "Pending")
                      .reduce((s, t) => s + t.amount, 0),
                  ),
                  tone: "warning",
                  hint: `${transactions.filter((t) => t.status === "Pending").length} entries in process`,
                },
                {
                  label: "Failed payments",
                  value: String(transactions.filter((t) => t.status === "Failed").length),
                  tone: transactions.some((t) => t.status === "Failed") ? "danger" : "brand",
                  hint: "Requires bank detail check",
                },
              ]}
            />
            <TabTable
              rows={transactions}
              columns={transactionColumns({ hideUser: true })}
              getRowId={(t) => t.id}
              searchText={(t) => `${t.id} ${t.type} ${t.status} ${t.refId}`}
              searchPlaceholder="Search payments…"
              exportFileName={`transporter-${transporter.id}-payments.csv`}
              exportRow={transactionExportRow}
              emptyDescription="Trip payments and settlements will appear here."
            />
          </div>
        ),
      },
      {
        slug: "documents",
        label: "Documents",
        content: <DocumentsTab documents={documents} ownerName={transporter.company} />,
      },
      {
        slug: "activity",
        label: "Activity history",
        content: (
          <SectionCard
            title="Activity history"
            description="Every recorded event on this transport partner"
          >
            <Timeline items={activity} />
          </SectionCard>
        ),
      },
    ],
  };
}
