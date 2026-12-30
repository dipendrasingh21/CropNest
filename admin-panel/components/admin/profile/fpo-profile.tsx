"use client";

import type { Lookups } from "@/components/admin/lookups";
import {
  lotColumns,
  lotExportRow,
  memberColumns,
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
import { ComparisonBars } from "@/components/kit/charts";
import { StatusBadge } from "@/components/kit/primitives";
import type { AdminData, Fpo } from "@/lib/data";
import { compactNumber, formatDate, inr, inrCompact, num } from "@/lib/format";

function seedOf(id: string) {
  return Number(id.replace(/\D/g, "")) || 1;
}

export function buildFpoProfile(data: AdminData, fpo: Fpo, lookups: Lookups): ProfileModel {
  const seed = seedOf(fpo.id);
  const members = data.farmers.filter((f) => f.fpoId === fpo.id);
  const memberIds = new Set(members.map((m) => m.id));
  const lots = data.lots.filter((l) => memberIds.has(l.farmerId));
  const orders = data.orders.filter((o) => o.sellerType === "FPO" && o.sellerId === fpo.id);
  const transactions = data.transactions.filter((t) => t.userId === fpo.id);
  const documents = buildDocuments(seed, fpo.verified, fpo.registeredOn, [
    ["FPO Registration Certificate", "Registration"],
    ["Board Resolution", "Governance"],
    ["PAN Card", "Identity proof"],
    ["Bank Statement", "Banking"],
  ]);

  const lotCounts = new Map<string, number>();
  for (const l of data.lots) lotCounts.set(l.farmerId, (lotCounts.get(l.farmerId) ?? 0) + 1);

  const totalQty = lots.reduce((s, l) => s + l.qty, 0);
  const orderValue = orders.reduce((s, o) => s + o.value, 0);
  const membersWithKyc = members.filter((m) => m.kyc === "Verified").length;

  const aggregation = Array.from(
    lots.reduce((map, lot) => {
      const row = map.get(lot.crop) ?? { crop: lot.crop, lots: 0, qty: 0, value: 0 };
      row.lots += 1;
      row.qty += lot.qty;
      row.value += lot.qty * lot.expectedPrice;
      map.set(lot.crop, row);
      return map;
    }, new Map<string, { crop: string; lots: number; qty: number; value: number }>()),
  )
    .map(([, row]) => row)
    .sort((a, b) => b.qty - a.qty);

  const activity: TimelineItem[] = [
    ...orders.slice(0, 3).map((o) => ({
      title: `FPO order ${o.id} ${o.fulfilment.toLowerCase()}`,
      detail: `${o.crop} · ${num(o.qty)} qtl · ${inr(o.value)} · ${lookups.buyerName(o.buyerId)}`,
      at: `${o.date}T11:00:00+05:30`,
      tone: "success" as const,
      badge: o.fulfilment,
    })),
    {
      title: "Member aggregation cycle completed",
      detail: `${members.length} member farmers contributed ${num(totalQty)} qtl across ${aggregation.length} crops.`,
      at: "2026-12-12T10:00:00+05:30",
      tone: "info" as const,
    },
    {
      title: "Registration verified",
      detail: "Board resolution and FPO registration certificate verified.",
      at: `${fpo.registeredOn}T12:00:00+05:30`,
      tone: fpo.verified === "Verified" ? ("success" as const) : ("warning" as const),
      badge: fpo.verified,
    },
    {
      title: "FPO registered on CropNest",
      detail: `${fpo.district}, ${fpo.state} · Reg. ${fpo.regNo}`,
      at: `${fpo.registeredOn}T09:00:00+05:30`,
      tone: "neutral" as const,
    },
  ];

  return {
    name: fpo.name,
    roleLabel: "FPO",
    id: fpo.id,
    meta: [
      `Reg. ${fpo.regNo}`,
      `${fpo.district}, ${fpo.state}`,
      `Registered ${formatDate(fpo.registeredOn)}`,
    ],
    badges: [
      {
        label: fpo.verified === "Verified" ? "Verified FPO" : `Verification ${fpo.verified}`,
        tone:
          fpo.verified === "Verified"
            ? "success"
            : fpo.verified === "Rejected"
              ? "danger"
              : "warning",
      },
      {
        label: fpo.account,
        tone:
          fpo.account === "Active" ? "success" : fpo.account === "Suspended" ? "danger" : "warning",
      },
    ],
    summary: [
      {
        label: "Member farmers",
        value: num(fpo.members),
        hint: `${members.length} mapped on CropNest`,
      },
      {
        label: "Aggregated produce",
        value: `${compactNumber(totalQty)} qtl`,
        tone: "info",
        hint: `${lots.length} lots from members`,
      },
      {
        label: "FPO orders",
        value: num(orders.length),
        tone: "brand",
        hint: `${inrCompact(orderValue)} order value`,
      },
      {
        label: "Annual turnover",
        value: inrCompact(fpo.turnover),
        hint: "Declared at registration",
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
              title="FPO snapshot"
              description="Registration, contact and aggregation summary"
              className="lg:col-span-2"
            >
              <DefinitionGrid
                items={[
                  { label: "FPO name", value: fpo.name },
                  { label: "Registration number", value: fpo.regNo, mono: true },
                  { label: "Contact person", value: fpo.contactPerson },
                  { label: "Phone", value: fpo.phone },
                  { label: "Email", value: fpo.email },
                  { label: "District / State", value: `${fpo.district}, ${fpo.state}` },
                  { label: "Declared members", value: num(fpo.members) },
                  {
                    label: "Farmers mapped on CropNest",
                    value: `${members.length} (${membersWithKyc} KYC verified)`,
                  },
                  { label: "Focus crops", value: fpo.crops.join(", ") },
                  { label: "Registered on", value: formatDate(fpo.registeredOn) },
                ]}
              />
            </SectionCard>
            <SectionCard title="Recent activity" description="Aggregation and trade events">
              <Timeline items={activity.slice(0, 6)} />
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "organization",
        label: "Organisation details",
        content: (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard title="Organisation details" description="Registration and governance">
              <DefinitionGrid
                items={[
                  { label: "Registered name", value: fpo.name },
                  { label: "Registration number", value: fpo.regNo, mono: true },
                  { label: "Legal form", value: "Producer Company (Companies Act, 2013)" },
                  { label: "District / State", value: `${fpo.district}, ${fpo.state}` },
                  { label: "Board contact", value: fpo.contactPerson },
                  { label: "Registered on", value: formatDate(fpo.registeredOn) },
                ]}
              />
            </SectionCard>
            <SectionCard title="Compliance" description="Verification and financial standing">
              <DefinitionGrid
                items={[
                  { label: "Verification", value: <StatusBadge status={fpo.verified} /> },
                  { label: "Account", value: <StatusBadge status={fpo.account} /> },
                  { label: "Annual turnover", value: inrCompact(fpo.turnover) },
                  {
                    label: "Member KYC coverage",
                    value: `${Math.round((membersWithKyc / Math.max(1, members.length)) * 100)}% of mapped farmers`,
                  },
                  {
                    label: "Governance audit",
                    value: seed % 4 === 0 ? "Due in Q1 FY27" : "Up to date",
                  },
                  { label: "Account manager", value: "Priya Nair" },
                ]}
              />
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "members",
        label: "Member management",
        content: (
          <div className="space-y-4">
            <SectionCard
              title="Member management"
              description="Farmers mapped to this FPO and their verification state"
            >
              <DefinitionGrid
                cols={3}
                items={[
                  { label: "Declared members", value: num(fpo.members) },
                  { label: "Mapped on CropNest", value: num(members.length) },
                  { label: "KYC verified members", value: num(membersWithKyc) },
                  {
                    label: "Pending KYC",
                    value: num(members.filter((m) => m.kyc !== "Verified").length),
                  },
                  {
                    label: "Combined land holding",
                    value: `${num(members.reduce((s, m) => s + m.landAcres, 0))} acres`,
                  },
                  { label: "Membership onboarding", value: "Enrollment desk at FPO office" },
                ]}
              />
            </SectionCard>
            <TabTable
              rows={members}
              columns={memberColumns(lookups, lotCounts)}
              getRowId={(m) => m.id}
              searchText={(m) => `${m.name} ${m.id} ${m.village} ${m.district}`}
              searchPlaceholder="Search member farmers…"
              exportFileName={`fpo-${fpo.id}-members.csv`}
              exportRow={(m) => ({
                "Farmer ID": m.id,
                Name: m.name,
                Village: m.village,
                District: m.district,
                "Land (acres)": m.landAcres,
                Crops: m.crops.join(", "),
                "Produce lots": lotCounts.get(m.id) ?? 0,
                KYC: m.kyc,
              })}
              emptyDescription="No member farmers are mapped to this FPO yet."
            />
          </div>
        ),
      },
      {
        slug: "farmers",
        label: "Associated farmers",
        content: (
          <TabTable
            rows={members}
            columns={memberColumns(lookups, lotCounts)}
            getRowId={(m) => m.id}
            searchText={(m) => `${m.name} ${m.id} ${m.village} ${m.district} ${m.state}`}
            searchPlaceholder="Search associated farmers…"
            exportFileName={`fpo-${fpo.id}-associated-farmers.csv`}
            exportRow={(m) => ({
              "Farmer ID": m.id,
              Name: m.name,
              Village: m.village,
              District: m.district,
              State: m.state,
              "Land (acres)": m.landAcres,
              "Produce lots": lotCounts.get(m.id) ?? 0,
              KYC: m.kyc,
              Account: m.account,
            })}
            pageSize={8}
            emptyDescription="Associated farmers will appear here once they are mapped to this FPO."
          />
        ),
      },
      {
        slug: "aggregation",
        label: "Produce aggregation",
        content: (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard
              title="Aggregation by crop"
              description="Quintals contributed by member farmers"
            >
              {aggregation.length === 0 ? (
                <p className="py-6 text-[13px] text-muted-foreground">No aggregated produce yet.</p>
              ) : (
                <ComparisonBars
                  rows={aggregation.map((a) => ({
                    label: a.crop,
                    value: a.qty,
                    hint: `${a.lots} lots · ${inrCompact(a.value)}`,
                  }))}
                  formatter={(v) => `${num(v)} qtl`}
                />
              )}
            </SectionCard>
            <SectionCard
              title="Aggregation table"
              description="Crop-wise lots, quantity and indicative value"
            >
              <ul className="divide-y divide-border">
                {aggregation.map((a) => (
                  <li
                    key={a.crop}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0"
                  >
                    <div>
                      <p className="text-[13px] font-medium text-foreground">{a.crop}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.lots} lots · {num(a.qty)} qtl
                      </p>
                    </div>
                    <span className="num text-[13px] font-semibold text-foreground">
                      {inrCompact(a.value)}
                    </span>
                  </li>
                ))}
              </ul>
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
            columns={lotColumns(lookups)}
            getRowId={(l) => l.id}
            searchText={(l) => `${l.id} ${l.crop} ${lookups.farmerName(l.farmerId)} ${l.status}`}
            searchPlaceholder="Search member lots…"
            exportFileName={`fpo-${fpo.id}-lots.csv`}
            exportRow={(l) => lotExportRow(l, lookups)}
            emptyDescription="Produce lots listed by member farmers will appear here."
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
            searchPlaceholder="Search FPO orders…"
            exportFileName={`fpo-${fpo.id}-orders.csv`}
            exportRow={(o) => orderExportRow(o, lookups)}
            emptyDescription="Orders placed with this FPO as the seller will appear here."
          />
        ),
      },
      {
        slug: "transactions",
        label: "Transactions",
        content: (
          <TabTable
            rows={transactions}
            columns={transactionColumns({ hideUser: true })}
            getRowId={(t) => t.id}
            searchText={(t) => `${t.id} ${t.type} ${t.status} ${t.refId}`}
            searchPlaceholder="Search transactions…"
            exportFileName={`fpo-${fpo.id}-transactions.csv`}
            exportRow={transactionExportRow}
            emptyDescription="Settlements and payouts for this FPO will appear here."
          />
        ),
      },
      {
        slug: "documents",
        label: "Documents",
        content: <DocumentsTab documents={documents} ownerName={fpo.name} />,
      },
      {
        slug: "activity",
        label: "Activity history",
        content: (
          <SectionCard title="Activity history" description="Every recorded event on this FPO">
            <Timeline items={activity} />
          </SectionCard>
        ),
      },
    ],
  };
}
