"use client";

import type { Lookups } from "@/components/admin/lookups";
import {
  bookingColumns,
  bookingExportRow,
  lotColumns,
  lotExportRow,
  orderColumns,
  orderExportRow,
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
import type { ProfileModel } from "@/components/admin/profile/types";
import { StatusBadge } from "@/components/kit/primitives";
import type { AdminData, Farmer } from "@/lib/data";
import { compactNumber, formatDate, inr, inrCompact, num } from "@/lib/format";

function seedOf(id: string) {
  return Number(id.replace(/\D/g, "")) || 1;
}

export function buildFarmerParcels(farmer: Farmer) {
  const seed = seedOf(farmer.id);
  const count = 1 + (seed % 3);
  const weights = Array.from({ length: count }, (_, i) => 0.5 + ((seed * (i + 3)) % 7) / 10);
  const totalWeight = weights.reduce((s, w) => s + w, 0);
  const crops = ["Soybean", "Onion", "Tomato", "Wheat", "Grapes", "Tur Dal"];
  const soils = ["Medium black", "Sandy loam", "Red loam", "Deep black", "Alluvial"];
  return weights.map((w, i) => ({
    survey: `${(seed % 90) + 10}/${2 + ((seed + i) % 4)}${String.fromCharCode(65 + ((seed + i * 3) % 5))}`,
    area: Number(((farmer.landAcres * w) / totalWeight).toFixed(1)),
    irrigation:
      i === 0 ? farmer.irrigation : (["Drip", "Sprinkler", "Rain-fed"] as const)[(seed + i) % 3],
    crop: i === 0 ? farmer.crops[0] : crops[(seed + i) % crops.length],
    soil: soils[(seed + i) % soils.length],
    ownership: i === 0 ? "Owned" : (seed + i) % 2 === 0 ? "Owned" : "Leased",
  }));
}

export function buildFarmerProfile(
  data: AdminData,
  farmer: Farmer,
  lookups: Lookups,
): ProfileModel {
  const seed = seedOf(farmer.id);
  const lots = data.lots.filter((l) => l.farmerId === farmer.id);
  const bookings = data.bookings.filter((b) => b.farmerId === farmer.id);
  const orders = data.orders.filter((o) => o.sellerType === "Farmer" && o.sellerId === farmer.id);
  const transactions = data.transactions.filter((t) => t.userId === farmer.id);
  const parcels = buildFarmerParcels(farmer);
  const fpo = farmer.fpoId ? lookups.fpo(farmer.fpoId) : undefined;
  const totalQty = lots.reduce((sum, l) => sum + l.qty, 0);
  const payouts = transactions
    .filter((t) => t.type === "Payout" && t.status === "Success")
    .reduce((sum, t) => sum + t.amount, 0);
  const documents = buildDocuments(seed, farmer.kyc, farmer.registeredOn, [
    ["Aadhaar Card", "Identity proof"],
    ["PAN Card", "Identity proof"],
    ["Land Record 7/12 Extract", "Land ownership"],
    ["Bank Passbook", "Banking"],
  ]);

  const activity: TimelineItem[] = [
    ...lots.slice(0, 3).map((l) => ({
      title: `Produce lot ${l.id} listed`,
      detail: `${l.crop} · ${num(l.qty)} qtl · Grade ${l.grade}`,
      at: `${l.createdAt}T11:20:00+05:30`,
      tone: "success" as const,
    })),
    ...bookings.slice(0, 2).map((b) => ({
      title: `Storage booking ${b.id} ${b.status.toLowerCase()}`,
      detail: `${b.chamber} · ${lookups.facilityName(b.facilityId)}`,
      at: `${b.createdAt}T15:05:00+05:30`,
      tone: "info" as const,
    })),
    ...orders.slice(0, 2).map((o) => ({
      title: `Order ${o.id} ${o.fulfilment.toLowerCase()}`,
      detail: `${o.crop} · ${num(o.qty)} qtl · ${inr(o.value)}`,
      at: `${o.date}T13:40:00+05:30`,
      tone: "success" as const,
    })),
    {
      title: "KYC verification approved",
      detail: "Documents cross-checked by the trust & safety desk.",
      at: `${farmer.registeredOn}T12:00:00+05:30`,
      tone: farmer.kyc === "Verified" ? ("success" as const) : ("warning" as const),
      badge: farmer.kyc,
    },
    {
      title: "Registered on CropNest",
      detail: `${farmer.village}, ${farmer.district} · ${farmer.state}`,
      at: `${farmer.registeredOn}T09:10:00+05:30`,
      tone: "neutral" as const,
    },
  ];

  const parcelList = (
    <ul className="divide-y divide-border">
      {parcels.map((p) => (
        <li key={p.survey} className="flex flex-wrap items-center gap-3 py-3 first:pt-0">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-xs font-semibold text-brand-ink">
            7/12
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-foreground">
              Survey {p.survey}{" "}
              <span className="font-normal text-muted-foreground">· {p.ownership}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              {p.area} acres · {p.soil} soil · {p.irrigation} · {p.crop}
            </p>
          </div>
          <StatusBadge status={farmer.kyc === "Verified" ? "Verified" : "Pending"} />
        </li>
      ))}
    </ul>
  );

  return {
    name: farmer.name,
    roleLabel: "Farmer",
    id: farmer.id,
    meta: [
      `${farmer.village}, ${farmer.district}`,
      `${farmer.state}`,
      `Registered ${formatDate(farmer.registeredOn)}`,
    ],
    badges: [
      {
        label: `KYC ${farmer.kyc}`,
        tone:
          farmer.kyc === "Verified" ? "success" : farmer.kyc === "Rejected" ? "danger" : "warning",
      },
      {
        label: farmer.account,
        tone:
          farmer.account === "Active"
            ? "success"
            : farmer.account === "Suspended"
              ? "danger"
              : "warning",
      },
    ],
    summary: [
      {
        label: "Produce lots",
        value: num(lots.length),
        hint: `${compactNumber(totalQty)} qtl listed`,
      },
      {
        label: "Storage bookings",
        value: num(bookings.length),
        tone: "info",
        hint: `${bookings.filter((b) => b.status === "Active").length} active`,
      },
      {
        label: "Orders sold",
        value: num(orders.length),
        tone: "brand",
        hint: inrCompact(orders.reduce((s, o) => s + o.value, 0)),
      },
      {
        label: "Payouts received",
        value: inrCompact(payouts),
        tone: "brand",
        hint: `Bank: ${farmer.bank}`,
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
              title="Profile snapshot"
              description="Core registration and farm details"
              className="lg:col-span-2"
            >
              <DefinitionGrid
                items={[
                  { label: "Mobile number", value: farmer.mobile },
                  { label: "Email address", value: farmer.email },
                  { label: "Village", value: farmer.village },
                  { label: "District / State", value: `${farmer.district}, ${farmer.state}` },
                  {
                    label: "Land holding",
                    value: `${farmer.landAcres} acres · ${farmer.irrigation} irrigation`,
                  },
                  { label: "Primary crops", value: farmer.crops.join(", ") },
                  { label: "FPO membership", value: fpo ? fpo.name : "Independent farmer" },
                  { label: "Preferred language", value: farmer.language },
                  { label: "Registered on", value: formatDate(farmer.registeredOn) },
                  { label: "Bank", value: farmer.bank },
                ]}
              />
            </SectionCard>
            <SectionCard title="Recent activity" description="Latest events on this account">
              <Timeline items={activity.slice(0, 6)} />
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "personal",
        label: "Personal info",
        content: (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard
              title="Personal information"
              description="Identity and contact details submitted at registration"
            >
              <DefinitionGrid
                items={[
                  { label: "Full name", value: farmer.name },
                  { label: "Farmer ID", value: farmer.id, mono: true },
                  { label: "Mobile number", value: farmer.mobile },
                  { label: "Email address", value: farmer.email },
                  { label: "Language", value: farmer.language },
                  { label: "State", value: farmer.state },
                ]}
              />
            </SectionCard>
            <SectionCard
              title="Consent & communications"
              description="How CropNest reaches this farmer"
            >
              <DefinitionGrid
                items={[
                  { label: "SMS alerts", value: "Enabled for bookings and payouts" },
                  {
                    label: "WhatsApp updates",
                    value: seed % 4 === 0 ? "Not opted in" : "Enabled for price alerts",
                  },
                  { label: "Voice call support", value: `${farmer.language} helpdesk available` },
                  { label: "KYC status", value: <StatusBadge status={farmer.kyc} /> },
                  { label: "Account status", value: <StatusBadge status={farmer.account} /> },
                  { label: "Registered on", value: formatDate(farmer.registeredOn) },
                ]}
              />
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "farm",
        label: "Farm details",
        content: (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard
              title="Farm profile"
              description="Cultivation details and supporting infrastructure"
            >
              <DefinitionGrid
                items={[
                  { label: "Total land holding", value: `${farmer.landAcres} acres` },
                  { label: "Number of parcels", value: `${parcels.length}` },
                  { label: "Irrigation", value: farmer.irrigation },
                  { label: "Primary crops", value: farmer.crops.join(", ") },
                  { label: "Soil type", value: parcels[0]?.soil ?? "Medium black" },
                  { label: "FPO", value: fpo ? fpo.name : "Not a member" },
                ]}
              />
            </SectionCard>
            <SectionCard title="Land parcels" description="Parcels declared during KYC">
              {parcelList}
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "land",
        label: "Land information",
        content: (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <SectionCard
              title="Land ownership"
              description="Verified record summary"
              className="lg:col-span-1"
            >
              <DefinitionGrid
                items={[
                  { label: "Total holding", value: `${farmer.landAcres} acres` },
                  {
                    label: "Ownership",
                    value: parcels.every((p) => p.ownership === "Owned")
                      ? "Fully owned"
                      : "Owned + leased",
                  },
                  {
                    label: "7/12 extract",
                    value:
                      farmer.kyc === "Verified"
                        ? "Verified with state registry"
                        : "Pending cross-check",
                  },
                  {
                    label: "Encumbrance",
                    value: seed % 5 === 0 ? "Bank lien registered" : "No encumbrance recorded",
                  },
                  { label: "Land records officer", value: `${farmer.district} Talathi desk` },
                ]}
              />
            </SectionCard>
            <SectionCard
              title="Land parcels"
              description="Survey numbers with crop allocation"
              className="lg:col-span-2"
            >
              {parcelList}
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "lots",
        label: "Produce lots",
        content: (
          <TabTable
            rows={lots}
            columns={lotColumns(lookups, { hideFarmer: true })}
            getRowId={(l) => l.id}
            searchText={(l) => `${l.id} ${l.crop} ${l.status}`}
            searchPlaceholder="Search lots…"
            exportFileName={`farmer-${farmer.id}-lots.csv`}
            exportRow={(l) => lotExportRow(l, lookups)}
          />
        ),
      },
      {
        slug: "bookings",
        label: "Storage bookings",
        content: (
          <TabTable
            rows={bookings}
            columns={bookingColumns(lookups, { hideFarmer: true })}
            getRowId={(b) => b.id}
            searchText={(b) =>
              `${b.id} ${b.crop} ${b.status} ${lookups.facilityName(b.facilityId)}`
            }
            searchPlaceholder="Search bookings…"
            exportFileName={`farmer-${farmer.id}-bookings.csv`}
            exportRow={(b) => bookingExportRow(b, lookups)}
          />
        ),
      },
      {
        slug: "orders",
        label: "Orders",
        content: (
          <TabTable
            rows={orders}
            columns={orderColumns(lookups)}
            getRowId={(o) => o.id}
            searchText={(o) => `${o.id} ${o.crop} ${lookups.buyerName(o.buyerId)} ${o.fulfilment}`}
            searchPlaceholder="Search orders…"
            exportFileName={`farmer-${farmer.id}-orders.csv`}
            exportRow={(o) => orderExportRow(o, lookups)}
            emptyDescription="Orders where this farmer is the seller will appear here."
          />
        ),
      },
      {
        slug: "payments",
        label: "Payments",
        content: (
          <TabTable
            rows={transactions}
            columns={transactionColumns({ hideUser: true })}
            getRowId={(t) => t.id}
            searchText={(t) => `${t.id} ${t.type} ${t.status} ${t.refId}`}
            searchPlaceholder="Search transactions…"
            exportFileName={`farmer-${farmer.id}-transactions.csv`}
            exportRow={transactionExportRow}
            emptyDescription="Settlement and payout entries for this farmer will appear here."
          />
        ),
      },
      {
        slug: "documents",
        label: "Documents",
        content: <DocumentsTab documents={documents} ownerName={farmer.name} />,
      },
      {
        slug: "activity",
        label: "Activity history",
        content: (
          <SectionCard
            title="Activity history"
            description="Every recorded event on this farmer account"
          >
            <Timeline items={activity} />
          </SectionCard>
        ),
      },
    ],
  };
}
