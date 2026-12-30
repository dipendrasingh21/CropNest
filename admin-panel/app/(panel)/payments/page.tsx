"use client";

import { Eye, IndianRupee, RefreshCw, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import { transactionColumns, transactionExportRow } from "@/components/admin/profile/tab-tables";
import {
  DefinitionGrid,
  SectionCard,
  Timeline,
  type TimelineItem,
} from "@/components/admin/profile/profile-sections";
import { useQueryParam } from "@/components/admin/use-query-param";
import { ComparisonBars, RevenueBars } from "@/components/kit/charts";
import { DataTable, type TableFilter } from "@/components/kit/data-table";
import { ConfirmDialog, Drawer } from "@/components/kit/overlays";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { Button } from "@/components/ui/button";
import { revenueSeries, type Transaction } from "@/lib/data";
import { formatDateTime, inr, inrCompact, num } from "@/lib/format";

const TXN_TYPES: Transaction["type"][] = [
  "Order Settlement",
  "Storage Fee",
  "Transport Fee",
  "Platform Commission",
  "Payout",
  "Refund",
];
const METHODS: Transaction["method"][] = ["UPI", "NEFT", "Wallet", "Card"];
const ROLES: Transaction["role"][] = ["Farmer", "Buyer", "Storage Owner", "Transporter", "FPO"];

export default function PaymentsPage() {
  const { data, patch, addRecord } = useAdmin();
  const [txnParam] = useQueryParam("txn");
  const [statusParam] = useQueryParam("status");
  const [openId, setOpenId] = useState<string | null>(null);
  const [refundId, setRefundId] = useState<string | null>(null);

  useEffect(() => {
    if (txnParam) setOpenId(txnParam);
  }, [txnParam]);

  const selected = openId ? (data.transactions.find((t) => t.id === openId) ?? null) : null;

  const successful = data.transactions.filter((t) => t.status === "Success");
  const pending = data.transactions.filter((t) => t.status === "Pending");
  const failed = data.transactions.filter((t) => t.status === "Failed");
  const volume = successful.reduce((s, t) => s + t.amount, 0);
  const revenue = successful
    .filter((t) => t.type === "Platform Commission")
    .reduce((s, t) => s + t.amount, 0);

  const byType = useMemo(
    () =>
      TXN_TYPES.map((type) => {
        const rows = data.transactions.filter((t) => t.type === type && t.status === "Success");
        return {
          label: type,
          value: rows.reduce((s, t) => s + t.amount, 0),
          hint: `${rows.length} settled`,
        };
      }).sort((a, b) => b.value - a.value),
    [data.transactions],
  );

  const filters: TableFilter<Transaction>[] = [
    {
      id: "state",
      label: "Standing",
      accessor: (t) => (t.status === "Success" ? "Successful" : "Needs attention"),
      options: ["Successful", "Needs attention"],
    },
    {
      id: "status",
      label: "Status",
      accessor: (t) => t.status,
      options: ["Success", "Pending", "Failed"],
    },
    { id: "type", label: "Type", accessor: (t) => t.type, options: TXN_TYPES },
    { id: "method", label: "Method", accessor: (t) => t.method, options: METHODS },
    { id: "role", label: "Role", accessor: (t) => t.role, options: ROLES },
  ];

  const initialFilters =
    statusParam === "Issue"
      ? { state: "Needs attention" }
      : txnParam
        ? { state: "All" }
        : undefined;

  const timeline: TimelineItem[] = selected
    ? [
        ...(selected.status === "Success"
          ? [
              {
                title: "Settlement completed",
                detail: `${inr(selected.amount)} settled via ${selected.method} against ${selected.refId}.`,
                at: selected.date,
                tone: "success" as const,
                badge: "Success",
              },
            ]
          : selected.status === "Failed"
            ? [
                {
                  title: "Settlement failed",
                  detail: "Bank returned the instruction. Retry after confirming account details.",
                  at: selected.date,
                  tone: "danger" as const,
                  badge: "Failed",
                },
              ]
            : [
                {
                  title: "Settlement processing",
                  detail: `Awaiting confirmation from the ${selected.method} rail.`,
                  at: selected.date,
                  tone: "warning" as const,
                  badge: "Pending",
                },
              ]),
        {
          title: "Payment authorised by escrow",
          detail: `${selected.role} · ${selected.userName}`,
          at: selected.date,
          tone: "info" as const,
        },
        {
          title: "Transaction initiated",
          detail: `${selected.type} · reference ${selected.refId}`,
          at: selected.date,
          tone: "neutral" as const,
        },
      ]
    : [];

  const gross = selected ? selected.amount : 0;
  const fee =
    selected && ["Order Settlement", "Payout", "Platform Commission"].includes(selected.type)
      ? Math.round(gross * 0.025)
      : 0;
  const net = gross - fee;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments & financial management"
        description="Escrow settlements, storage and transport fees, farmer payouts and platform commission — every rupee traced to its source."
        meta={<DemoDataBadge />}
      />

      <SummaryStrip
        items={[
          {
            label: "Total transactions",
            value: num(data.transactions.length),
            hint: `${inrCompact(volume)} settled volume`,
          },
          {
            label: "Successful",
            value: num(successful.length),
            tone: "brand",
            hint: `${Math.round((successful.length / data.transactions.length) * 100)}% success rate`,
          },
          {
            label: "Pending / failed",
            value: `${num(pending.length)} / ${num(failed.length)}`,
            tone: pending.length + failed.length > 0 ? "warning" : "brand",
            hint: "Needs finance desk review",
          },
          {
            label: "Platform revenue",
            value: inrCompact(revenue),
            tone: "brand",
            hint: "Commission on settled orders",
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <SectionCard
          title="Transaction volume"
          description="Monthly gross value processed through CropNest escrow"
          className="xl:col-span-2"
        >
          <RevenueBars
            data={revenueSeries.monthly}
            height={240}
            valueFormatter={inrCompact}
            yFormatter={inrCompact}
          />
        </SectionCard>
        <SectionCard title="Volume by transaction type" description="Settled value this year">
          <ComparisonBars rows={byType} formatter={(v) => inrCompact(v)} />
        </SectionCard>
      </div>

      <DataTable<Transaction>
        rows={data.transactions}
        columns={transactionColumns()}
        getRowId={(t) => t.id}
        searchText={(t) =>
          `${t.id} ${t.userName} ${t.role} ${t.type} ${t.method} ${t.status} ${t.refId}`
        }
        searchPlaceholder="Search transaction ID, user, reference…"
        filters={filters}
        initialFilters={initialFilters}
        initialSort={{ key: "amount", dir: "desc" }}
        pageSize={9}
        onRowClick={(t) => setOpenId(t.id)}
        activeRowId={openId}
        exportFileName="cropnest-transactions.csv"
        exportRows={(list) => list.map(transactionExportRow)}
        rowActions={(t) => [
          { label: "Transaction details", icon: <Eye />, onSelect: () => setOpenId(t.id) },
          {
            label: "Retry settlement",
            icon: <RefreshCw />,
            hidden: t.status === "Success",
            onSelect: () =>
              patch(
                "transactions",
                t.id,
                { status: "Success" },
                {
                  message: `${t.id} settlement completed`,
                  audit: { action: "Retried settlement", module: "Payments" },
                },
              ),
          },
          {
            label: "Issue refund",
            icon: <RotateCcw />,
            hidden: t.status !== "Success" || t.type === "Refund",
            onSelect: () => setRefundId(t.id),
          },
        ]}
      />

      <Drawer
        open={selected !== null}
        onClose={() => setOpenId(null)}
        eyebrow="Transaction"
        title={selected ? `${inr(selected.amount)} · ${selected.type}` : ""}
        description={selected ? `${selected.id} · ${formatDateTime(selected.date)}` : undefined}
        width="lg"
        footer={
          selected ? (
            <>
              {["Order Settlement", "Refund", "Platform Commission"].includes(selected.type) &&
              selected.refId.startsWith("CN-ORD") ? (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => window.open(`/orders?order=${selected.refId}`, "_self")}
                >
                  Open order
                </Button>
              ) : null}
              {selected.status !== "Success" ? (
                <Button
                  size="lg"
                  onClick={() =>
                    patch(
                      "transactions",
                      selected.id,
                      { status: "Success" },
                      {
                        message: `${selected.id} settlement completed`,
                        audit: { action: "Retried settlement", module: "Payments" },
                      },
                    )
                  }
                >
                  <RefreshCw className="size-4" />
                  Retry settlement
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setRefundId(selected.id)}
                  disabled={selected.type === "Refund"}
                >
                  <RotateCcw className="size-4" />
                  Issue refund
                </Button>
              )}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              <StatusBadge status={selected.method} tone="neutral" dot={false} />
              <StatusBadge status={selected.role} tone="info" dot={false} />
            </div>

            <SectionCard title="Transaction details" description="Payer, rail and reference">
              <DefinitionGrid
                items={[
                  { label: "Transaction ID", value: selected.id, mono: true },
                  { label: "User", value: selected.userName },
                  { label: "Role", value: selected.role },
                  { label: "Type", value: selected.type },
                  { label: "Amount", value: inr(selected.amount) },
                  { label: "Payment method", value: selected.method },
                  { label: "Processed on", value: formatDateTime(selected.date) },
                  { label: "Reference", value: selected.refId, mono: true },
                ]}
              />
            </SectionCard>

            <SectionCard
              title="Amount breakdown"
              description="Gross value, platform fee and net settlement"
            >
              <dl className="space-y-2.5 text-[13px]">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Gross amount</dt>
                  <dd className="num font-medium text-foreground">{inr(gross)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Platform fee (2.5%)</dt>
                  <dd className="num font-medium text-foreground">− {inr(fee)}</dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2.5">
                  <dt className="font-semibold text-foreground">Net settlement</dt>
                  <dd className="num text-base font-semibold text-brand-ink">{inr(net)}</dd>
                </div>
              </dl>
              <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <IndianRupee className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                Demonstration ledger — no real payment rail is connected. Amounts are computed from
                the stored transaction record.
              </p>
            </SectionCard>

            <SectionCard
              title="Transaction timeline"
              description="From authorisation to settlement"
            >
              <Timeline items={timeline} />
            </SectionCard>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={refundId !== null}
        onClose={() => setRefundId(null)}
        title={`Issue refund for ${refundId ?? ""}?`}
        description="A refund entry is posted to the ledger and the customer is notified. The original transaction stays in the audit trail."
        confirmLabel="Issue refund"
        requireReason
        reasonLabel="Refund reason"
        reasonPlaceholder="e.g. Order cancelled before dispatch; transport charges partially deducted."
        onConfirm={(reason) => {
          if (!refundId) return;
          const original = data.transactions.find((t) => t.id === refundId);
          if (!original) return;
          addRecord(
            "transactions",
            {
              id: `CN-TXN-R${Date.now().toString().slice(-6)}`,
              userId: original.userId,
              userName: original.userName,
              role: original.role,
              type: "Refund",
              amount: original.amount,
              method: original.method,
              date: new Date().toISOString(),
              status: "Success",
              refId: original.refId,
            },
            {
              message: `Refund posted for ${original.id}`,
              audit: { action: "Issued refund", module: "Payments" },
            },
          );
          setRefundId(null);
          if (reason) console.info("[v0] Refund reason:", reason);
        }}
      />

      <p className="text-xs text-muted-foreground">
        Need the underlying order or booking? Open{" "}
        <Link href="/orders" className="font-semibold text-brand-ink hover:underline">
          Orders
        </Link>{" "}
        or{" "}
        <Link href="/bookings" className="font-semibold text-brand-ink hover:underline">
          Storage Bookings
        </Link>{" "}
        and search by reference.
      </p>
    </div>
  );
}
