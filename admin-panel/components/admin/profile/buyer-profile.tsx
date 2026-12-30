"use client";

import Link from "next/link";
import type { Lookups } from "@/components/admin/lookups";
import {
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
import type { AdminData, Buyer } from "@/lib/data";
import { formatDate, inr, inrCompact, num } from "@/lib/format";

function seedOf(id: string) {
  return Number(id.replace(/\D/g, "")) || 1;
}

export function buildBuyerProfile(data: AdminData, buyer: Buyer, lookups: Lookups): ProfileModel {
  const seed = seedOf(buyer.id);
  const orders = data.orders.filter((o) => o.buyerId === buyer.id);
  const transactions = data.transactions.filter((t) => t.userId === buyer.id);
  const disputes = data.disputes.filter(
    (d) => d.raisedBy === buyer.company || d.against === buyer.company,
  );
  const documents = buildDocuments(seed, buyer.kyc, buyer.registeredOn, [
    ["GST Certificate", "Tax registration"],
    ["PAN Card", "Identity proof"],
    ["Trade Licence", "Business licence"],
    ["Cancelled Cheque", "Banking"],
  ]);

  const orderValue = orders.reduce((sum, o) => sum + o.value, 0);
  const pendingPayments = orders.filter((o) => o.payment === "Pending" || o.payment === "Failed");
  const outstanding = pendingPayments.reduce((sum, o) => sum + o.value, 0);
  const settled = orders.filter((o) => o.payment === "Paid").reduce((sum, o) => sum + o.value, 0);

  const activity: TimelineItem[] = [
    ...orders.slice(0, 3).map((o) => ({
      title: `Order ${o.id} placed`,
      detail: `${o.crop} · ${num(o.qty)} qtl · ${inr(o.value)}`,
      at: `${o.date}T10:30:00+05:30`,
      tone: "success" as const,
      badge: o.fulfilment,
    })),
    ...disputes.slice(0, 2).map((d) => ({
      title: `Dispute ${d.id} — ${d.category}`,
      detail: `Linked to ${d.refType.toLowerCase()} ${d.refId}`,
      at: `${d.submitted}T16:00:00+05:30`,
      tone: "danger" as const,
      badge: d.status,
    })),
    {
      title: "KYC review completed",
      detail: "GST and PAN cross-verified with the registry.",
      at: `${buyer.registeredOn}T12:00:00+05:30`,
      tone: buyer.kyc === "Verified" ? ("success" as const) : ("warning" as const),
      badge: buyer.kyc,
    },
    {
      title: "Registered on CropNest",
      detail: `${buyer.city}, ${buyer.state}`,
      at: `${buyer.registeredOn}T09:00:00+05:30`,
      tone: "neutral" as const,
    },
  ];

  const interestCards = buyer.interests.map((crop) => {
    const rows = data.market.filter((m) => m.crop === crop);
    const avgPrice = rows.length
      ? Math.round(rows.reduce((s, r) => s + r.modalPrice, 0) / rows.length)
      : 0;
    const change = rows.length ? rows.reduce((s, r) => s + r.changePct, 0) / rows.length : 0;
    const bought = orders.filter((o) => o.crop === crop);
    return {
      crop,
      avgPrice,
      change,
      orders: bought.length,
      qty: bought.reduce((s, o) => s + o.qty, 0),
    };
  });

  return {
    name: buyer.company,
    roleLabel: "Buyer",
    id: buyer.id,
    meta: [
      `${buyer.businessType}`,
      `${buyer.city}, ${buyer.state}`,
      `Registered ${formatDate(buyer.registeredOn)}`,
    ],
    badges: [
      {
        label: `KYC ${buyer.kyc}`,
        tone:
          buyer.kyc === "Verified" ? "success" : buyer.kyc === "Rejected" ? "danger" : "warning",
      },
      {
        label: buyer.account,
        tone:
          buyer.account === "Active"
            ? "success"
            : buyer.account === "Suspended"
              ? "danger"
              : "warning",
      },
    ],
    summary: [
      {
        label: "Purchase orders",
        value: num(orders.length),
        hint: `${inrCompact(orderValue)} total value`,
      },
      {
        label: "Settled to date",
        value: inrCompact(settled),
        tone: "brand",
        hint: `${orders.filter((o) => o.payment === "Paid").length} paid orders`,
      },
      {
        label: "Outstanding",
        value: inrCompact(outstanding),
        tone: outstanding > 0 ? "warning" : "brand",
        hint: `${pendingPayments.length} pending or failed`,
      },
      {
        label: "Disputes raised",
        value: num(disputes.length),
        tone: disputes.length > 0 ? "danger" : "neutral",
        hint: "Across orders and bookings",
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
              title="Buyer snapshot"
              description="Business and contact details"
              className="lg:col-span-2"
            >
              <DefinitionGrid
                items={[
                  { label: "Company name", value: buyer.company },
                  { label: "Contact person", value: buyer.contactPerson },
                  { label: "Phone", value: buyer.phone },
                  { label: "Email", value: buyer.email },
                  { label: "Business type", value: buyer.businessType },
                  { label: "Location", value: `${buyer.city}, ${buyer.state}` },
                  { label: "Credit terms", value: `${buyer.creditDays} days` },
                  { label: "Produce interests", value: buyer.interests.join(", ") },
                  { label: "Registered on", value: formatDate(buyer.registeredOn) },
                  { label: "Buyer ID", value: buyer.id, mono: true },
                ]}
              />
            </SectionCard>
            <SectionCard
              title="Recent activity"
              description="Orders, disputes and verification events"
            >
              <Timeline items={activity.slice(0, 6)} />
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "business",
        label: "Business info",
        content: (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SectionCard title="Business information" description="Legal and commercial profile">
              <DefinitionGrid
                items={[
                  { label: "Registered entity", value: buyer.company },
                  { label: "Business type", value: buyer.businessType },
                  { label: "Contact person", value: buyer.contactPerson },
                  { label: "City / State", value: `${buyer.city}, ${buyer.state}` },
                  { label: "Credit terms", value: `${buyer.creditDays} days from delivery` },
                  {
                    label: "Account manager",
                    value: seed % 2 === 0 ? "Priya Nair" : "Rohan Deshpande",
                  },
                ]}
              />
            </SectionCard>
            <SectionCard
              title="Produce interests"
              description="Categories this buyer actively sources"
            >
              <ul className="space-y-3">
                {interestCards.map((c) => (
                  <li
                    key={c.crop}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-subtle px-3.5 py-3"
                  >
                    <div>
                      <p className="text-[13px] font-medium text-foreground">{c.crop}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.orders} orders · {num(c.qty)} qtl sourced
                      </p>
                    </div>
                    <span
                      className={`num text-[13px] font-semibold ${c.change >= 0 ? "text-brand-ink" : "text-danger-ink"}`}
                    >
                      {inr(c.avgPrice)}{" "}
                      <span className="text-[11px] font-medium">
                        {c.change >= 0 ? "↑" : "↓"} {Math.abs(c.change).toFixed(1)}%
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          </div>
        ),
      },
      {
        slug: "kyc",
        label: "KYC documents",
        content: <DocumentsTab documents={documents} ownerName={buyer.company} />,
      },
      {
        slug: "orders",
        label: "Purchase orders",
        content: (
          <TabTable
            rows={orders}
            columns={orderColumns(lookups)}
            getRowId={(o) => o.id}
            searchText={(o) => `${o.id} ${o.crop} ${o.fulfilment} ${o.payment}`}
            searchPlaceholder="Search purchase orders…"
            exportFileName={`buyer-${buyer.id}-orders.csv`}
            exportRow={(o) => orderExportRow(o, lookups)}
            emptyDescription="Purchase orders placed by this buyer will appear here."
          />
        ),
      },
      {
        slug: "interests",
        label: "Produce interests",
        content: (
          <SectionCard
            title="Produce interests"
            description="Crops sourced, live mandi reference prices and seasonal demand"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {interestCards.map((c) => (
                <div key={c.crop} className="rounded-xl border border-border bg-subtle p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">{c.crop}</p>
                    <span
                      className={`num text-xs font-semibold ${c.change >= 0 ? "text-brand-ink" : "text-danger-ink"}`}
                    >
                      {c.change >= 0 ? "+" : ""}
                      {c.change.toFixed(1)}%
                    </span>
                  </div>
                  <p className="num mt-1 text-2xl font-semibold tracking-[-0.02em] text-foreground">
                    {inr(c.avgPrice)}
                    <span className="text-xs font-normal text-muted-foreground"> / qtl</span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Average mandi modal price (demonstration feed)
                  </p>
                  <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-3 text-[13px]">
                    <div>
                      <dt className="text-[11px] text-muted-foreground">Orders placed</dt>
                      <dd className="num mt-0.5 font-semibold text-foreground">{num(c.orders)}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-muted-foreground">Quantity sourced</dt>
                      <dd className="num mt-0.5 font-semibold text-foreground">{num(c.qty)} qtl</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Explore full price trends in{" "}
              <Link
                href="/market-intelligence"
                className="font-semibold text-brand-ink hover:underline"
              >
                Market Intelligence
              </Link>
              .
            </p>
          </SectionCard>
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
            exportFileName={`buyer-${buyer.id}-transactions.csv`}
            exportRow={transactionExportRow}
            emptyDescription="Transactions linked to this buyer will appear here."
          />
        ),
      },
      {
        slug: "payments",
        label: "Payments",
        content: (
          <div className="space-y-4">
            <SectionCard
              title="Payment profile"
              description="Settlement behaviour against agreed credit terms"
            >
              <DefinitionGrid
                cols={3}
                items={[
                  { label: "Credit terms", value: `${buyer.creditDays} days` },
                  { label: "Settled value", value: inrCompact(settled) },
                  { label: "Outstanding value", value: inrCompact(outstanding) },
                  {
                    label: "Preferred methods",
                    value: seed % 2 === 0 ? "NEFT, UPI" : "NEFT, Wallet",
                  },
                  { label: "Escrow enabled", value: "Yes — settlement released after delivery" },
                  {
                    label: "Payment health",
                    value:
                      pendingPayments.length > 3 ? (
                        <StatusBadge status="Under review" />
                      ) : (
                        <StatusBadge status="On time" tone="success" />
                      ),
                  },
                ]}
              />
            </SectionCard>
            <TabTable
              rows={pendingPayments}
              columns={orderColumns(lookups)}
              getRowId={(o) => o.id}
              searchText={(o) => `${o.id} ${o.crop} ${o.payment}`}
              searchPlaceholder="Search pending payments…"
              exportFileName={`buyer-${buyer.id}-pending-payments.csv`}
              exportRow={(o) => orderExportRow(o, lookups)}
              emptyDescription="No pending or failed payments — this buyer is fully settled."
            />
          </div>
        ),
      },
      {
        slug: "disputes",
        label: "Disputes",
        content: (
          <SectionCard title="Disputes" description="Cases raised by or against this buyer">
            {disputes.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-muted-foreground">
                No disputes on record. Clean trading history.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {disputes.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-3 py-3.5 first:pt-0">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-foreground">
                        <Link
                          href={`/disputes?d=${d.id}`}
                          className="font-mono text-xs hover:text-brand-ink hover:underline"
                        >
                          {d.id}
                        </Link>
                        {d.category}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {d.raisedBy} ({d.raisedByRole}) vs {d.against} ({d.againstRole}) ·{" "}
                        {d.refType} {d.refId}
                      </p>
                    </div>
                    <StatusBadge
                      status={d.priority}
                      tone={
                        d.priority === "High"
                          ? "danger"
                          : d.priority === "Medium"
                            ? "warning"
                            : "neutral"
                      }
                      dot={false}
                    />
                    <StatusBadge status={d.status} />
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        ),
      },
      {
        slug: "activity",
        label: "Activity history",
        content: (
          <SectionCard
            title="Activity history"
            description="Every recorded event on this buyer account"
          >
            <Timeline items={activity} />
          </SectionCard>
        ),
      },
    ],
  };
}
