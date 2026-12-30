"use client";

import { ArrowUpRight, CheckCircle2, Eye, Paperclip, Send, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import {
  DefinitionGrid,
  SectionCard,
  Timeline,
  type TimelineItem,
} from "@/components/admin/profile/profile-sections";
import { useQueryParam } from "@/components/admin/use-query-param";
import { DataTable, type Column, type TableFilter } from "@/components/kit/data-table";
import { ConfirmDialog, Drawer } from "@/components/kit/overlays";
import { SelectInput, TextArea } from "@/components/kit/form";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { Avatar, InfoNote, StatusBadge } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { Button } from "@/components/ui/button";
import type { Dispute, DisputeStatus } from "@/lib/data";
import { formatDate, formatDateTime } from "@/lib/format";

const DISPUTE_CATEGORIES = [
  "Quality mismatch",
  "Quantity shortfall",
  "Payment delay",
  "Storage damage",
  "Late delivery",
  "Cancelled order",
];
const STATUSES: DisputeStatus[] = ["Open", "Under Review", "Escalated", "Resolved"];

export default function DisputesPage() {
  const { data, addDisputeMessage, patch, toast } = useAdmin();
  const [dParam] = useQueryParam("d");
  const [openId, setOpenId] = useState<string | null>(null);
  const [resolveId, setResolveId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [nextStatus, setNextStatus] = useState<"Keep" | DisputeStatus>("Keep");

  useEffect(() => {
    if (dParam) setOpenId(dParam);
  }, [dParam]);

  useEffect(() => {
    setMessage("");
    setNextStatus("Keep");
  }, [openId]);

  const selected = openId ? (data.disputes.find((d) => d.id === openId) ?? null) : null;

  const count = (s: DisputeStatus) => data.disputes.filter((d) => d.status === s).length;

  const columns: Column<Dispute>[] = [
    {
      key: "id",
      header: "Dispute",
      sortValue: (d) => d.id,
      cell: (d) => (
        <div className="leading-tight">
          <p className="font-mono text-xs font-medium text-foreground">{d.id}</p>
          <p className="text-[11px] text-muted-foreground">Submitted {formatDate(d.submitted)}</p>
        </div>
      ),
    },
    {
      key: "parties",
      header: "Parties",
      sortValue: (d) => d.raisedBy,
      cell: (d) => (
        <div className="leading-tight">
          <p className="max-w-48 truncate font-medium text-foreground">{d.raisedBy}</p>
          <p className="max-w-48 truncate text-[11px] text-muted-foreground">
            {d.raisedByRole} → {d.against} ({d.againstRole})
          </p>
        </div>
      ),
    },
    { key: "category", header: "Category", sortValue: (d) => d.category, cell: (d) => d.category },
    {
      key: "ref",
      header: "Related to",
      sortValue: (d) => d.refId,
      cell: (d) => (
        <div className="leading-tight">
          <p className="font-mono text-xs">{d.refId}</p>
          <p className="text-[11px] text-muted-foreground">{d.refType}</p>
        </div>
      ),
      className: "hidden lg:table-cell",
    },
    {
      key: "priority",
      header: "Priority",
      sortValue: (d) => d.priority,
      cell: (d) => (
        <StatusBadge
          status={d.priority}
          tone={d.priority === "High" ? "danger" : d.priority === "Medium" ? "warning" : "neutral"}
          dot={false}
        />
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (d) => d.status,
      cell: (d) => <StatusBadge status={d.status} />,
    },
  ];

  const filters: TableFilter<Dispute>[] = [
    { id: "status", label: "Status", accessor: (d) => d.status, options: STATUSES },
    {
      id: "priority",
      label: "Priority",
      accessor: (d) => d.priority,
      options: ["High", "Medium", "Low"],
    },
    { id: "category", label: "Category", accessor: (d) => d.category, options: DISPUTE_CATEGORIES },
  ];

  const thread: TimelineItem[] = selected
    ? selected.messages.map((m) => ({
        title: `${m.author} · ${m.role}`,
        detail: m.text,
        at: m.at,
        tone: m.role === "Admin" ? "info" : m.role === "Complainant" ? "warning" : "neutral",
      }))
    : [];

  const postUpdate = (statusOverride?: DisputeStatus) => {
    if (!selected) return;
    const text = message.trim();
    if (!text) return;
    const status =
      statusOverride ?? (nextStatus === "Keep" ? undefined : (nextStatus as DisputeStatus));
    addDisputeMessage(selected.id, text, status);
    if (status === "Resolved") {
      patch(
        "disputes",
        selected.id,
        { remarks: text },
        {
          message: `${selected.id} resolved`,
          audit: { action: "Resolved dispute", module: "Disputes" },
        },
      );
    } else {
      toast("Update posted to the dispute thread", {
        description: status
          ? `Status changed to ${status}.`
          : "Both parties can see the admin note.",
      });
    }
    setMessage("");
    setNextStatus("Keep");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dispute resolution center"
        description="Cases raised by farmers, buyers and storage partners — evidence review, structured communication and documented resolutions."
        meta={<DemoDataBadge />}
      />

      <SummaryStrip
        items={[
          {
            label: "Open cases",
            value: String(count("Open")),
            tone: "warning",
            hint: "Awaiting first admin response",
          },
          {
            label: "Under review",
            value: String(count("Under Review")),
            tone: "info",
            hint: "Inspection or records check in progress",
          },
          {
            label: "Escalated",
            value: String(count("Escalated")),
            tone: count("Escalated") > 0 ? "danger" : "brand",
            hint: "High priority — needs a decision",
          },
          {
            label: "Resolved",
            value: String(count("Resolved")),
            tone: "brand",
            hint: "Closed with documented outcome",
          },
        ]}
      />

      <DataTable<Dispute>
        rows={data.disputes}
        columns={columns}
        getRowId={(d) => d.id}
        searchText={(d) =>
          `${d.id} ${d.raisedBy} ${d.against} ${d.category} ${d.refId} ${d.status}`
        }
        searchPlaceholder="Search dispute ID, party, order…"
        filters={filters}
        initialSort={{ key: "id", dir: "desc" }}
        pageSize={9}
        onRowClick={(d) => setOpenId(d.id)}
        activeRowId={openId}
        exportFileName="cropnest-disputes.csv"
        exportRows={(list) =>
          list.map((d) => ({
            "Dispute ID": d.id,
            "Raised by": d.raisedBy,
            "Raised by role": d.raisedByRole,
            Against: d.against,
            "Against role": d.againstRole,
            "Related to": `${d.refType} ${d.refId}`,
            Category: d.category,
            Priority: d.priority,
            Status: d.status,
            Submitted: d.submitted,
            Remarks: d.remarks,
          }))
        }
        rowActions={(d) => [
          { label: "Open case file", icon: <Eye />, onSelect: () => setOpenId(d.id) },
        ]}
      />

      <Drawer
        open={selected !== null}
        onClose={() => setOpenId(null)}
        eyebrow="Dispute case file"
        title={selected ? `${selected.category} · ${selected.id}` : ""}
        description={
          selected
            ? `${selected.refType} ${selected.refId} · submitted ${formatDate(selected.submitted)}`
            : undefined
        }
        width="lg"
        footer={
          selected ? (
            <>
              {selected.status !== "Resolved" ? (
                <Button variant="outline" size="lg" onClick={() => setResolveId(selected.id)}>
                  <CheckCircle2 className="size-4" />
                  Resolve case
                </Button>
              ) : null}
              {selected.status !== "Escalated" && selected.status !== "Resolved" ? (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() =>
                    patch(
                      "disputes",
                      selected.id,
                      { status: "Escalated" },
                      {
                        message: `${selected.id} escalated`,
                        audit: { action: "Escalated dispute", module: "Disputes" },
                      },
                    )
                  }
                >
                  <ShieldAlert className="size-4" />
                  Escalate
                </Button>
              ) : null}
              {selected.status === "Open" ? (
                <Button
                  size="lg"
                  onClick={() =>
                    patch(
                      "disputes",
                      selected.id,
                      { status: "Under Review" },
                      {
                        message: `${selected.id} moved to review`,
                        audit: { action: "Started dispute review", module: "Disputes" },
                      },
                    )
                  }
                >
                  Start review
                </Button>
              ) : null}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              <StatusBadge
                status={selected.priority}
                tone={
                  selected.priority === "High"
                    ? "danger"
                    : selected.priority === "Medium"
                      ? "warning"
                      : "neutral"
                }
                dot={false}
              />
              <StatusBadge status={selected.refType} tone="neutral" dot={false} />
            </div>

            <SectionCard
              title="Dispute information"
              description="Claim summary and linked transaction"
            >
              <p className="mb-3 text-[13px] leading-relaxed text-foreground">
                {selected.description}
              </p>
              <DefinitionGrid
                items={[
                  { label: "Category", value: selected.category },
                  { label: "Submitted", value: formatDateTime(selected.submitted) },
                  {
                    label: "Related record",
                    value: (
                      <Link
                        href={
                          selected.refType === "Order"
                            ? `/orders?order=${selected.refId}`
                            : `/bookings?booking=${selected.refId}`
                        }
                        className="inline-flex items-center gap-1 font-mono text-xs text-brand-ink hover:underline"
                      >
                        {selected.refId} <ArrowUpRight className="size-3" />
                      </Link>
                    ),
                  },
                  {
                    label: "Related transaction",
                    value: (
                      <span className="font-mono text-xs">
                        {selected.refId.replace(/^(CN-ORD|CN-BK)/, "CN-TXN")}
                      </span>
                    ),
                  },
                ]}
              />
            </SectionCard>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SectionCard title="Raised by" description="Complainant">
                <div className="flex items-center gap-3">
                  <Avatar name={selected.raisedBy} size="sm" />
                  <div>
                    <p className="text-[13px] font-semibold text-foreground">{selected.raisedBy}</p>
                    <p className="text-xs text-muted-foreground">{selected.raisedByRole}</p>
                  </div>
                </div>
              </SectionCard>
              <SectionCard title="Against" description="Respondent">
                <div className="flex items-center gap-3">
                  <Avatar name={selected.against} size="sm" />
                  <div>
                    <p className="text-[13px] font-semibold text-foreground">{selected.against}</p>
                    <p className="text-xs text-muted-foreground">{selected.againstRole}</p>
                  </div>
                </div>
              </SectionCard>
            </div>

            <SectionCard title="Evidence attachments" description="Files uploaded by both parties">
              <ul className="divide-y divide-border">
                {selected.evidence.map((file) => (
                  <li key={file.name} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground">
                      <Paperclip className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-foreground">
                        {file.name}
                      </p>
                      <p className="text-xs text-muted-foreground">{file.size}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        toast("Evidence viewer not connected", {
                          tone: "info",
                          description: `${file.name} would open in the secure document viewer.`,
                        })
                      }
                      className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-foreground transition hover:border-brand/40 hover:bg-brand-tint"
                    >
                      Preview
                    </button>
                  </li>
                ))}
              </ul>
            </SectionCard>

            <SectionCard
              title="Communication history"
              description="Structured thread visible to both parties"
            >
              <Timeline items={thread} />
            </SectionCard>

            <SectionCard
              title="Admin remarks"
              description="Post an update and optionally update the case status"
            >
              <div className="space-y-3">
                <TextArea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Summarise your finding, next step or resolution note…"
                  aria-label="Admin remark"
                  rows={3}
                />
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="sm:w-52">
                    <label htmlFor="dispute-next-status" className="sr-only">
                      Update status
                    </label>
                    <SelectInput
                      id="dispute-next-status"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as "Keep" | DisputeStatus)}
                      className="h-9 text-[13px]"
                    >
                      <option value="Keep">Keep current status</option>
                      <option value="Under Review">Move to Under Review</option>
                      <option value="Escalated">Escalate case</option>
                      <option value="Resolved">Mark as resolved</option>
                    </SelectInput>
                  </div>
                  <Button
                    className="sm:ml-auto"
                    onClick={() => postUpdate()}
                    disabled={message.trim().length === 0}
                  >
                    <Send className="size-4" />
                    Post update
                  </Button>
                </div>
                {selected.remarks ? (
                  <InfoNote tone="brand">
                    <span className="font-semibold">Resolution note:</span> {selected.remarks}
                  </InfoNote>
                ) : null}
              </div>
            </SectionCard>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={resolveId !== null}
        onClose={() => setResolveId(null)}
        title={`Resolve dispute ${resolveId ?? ""}?`}
        description="The resolution note becomes the closing remark on the case file and is shared with both parties."
        confirmLabel="Resolve case"
        requireReason
        reasonLabel="Resolution note"
        reasonPlaceholder="e.g. Weighbridge slip confirms a 3% shortfall; seller credited the difference to the buyer."
        onConfirm={(reason) => {
          if (!resolveId || !reason) return;
          addDisputeMessage(resolveId, reason, "Resolved");
          patch(
            "disputes",
            resolveId,
            { remarks: reason },
            {
              message: `${resolveId} resolved`,
              audit: { action: "Resolved dispute", module: "Disputes" },
            },
          );
          setResolveId(null);
        }}
      />
    </div>
  );
}
