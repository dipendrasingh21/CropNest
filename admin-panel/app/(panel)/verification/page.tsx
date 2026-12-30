"use client";

import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  FileSearch,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import {
  Timeline,
  DocumentsTab,
  type ProfileDocument,
  type TimelineItem,
} from "@/components/admin/profile/profile-sections";
import { useQueryParam } from "@/components/admin/use-query-param";
import { ConfirmDialog } from "@/components/kit/overlays";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import {
  Avatar,
  Card,
  CardHeader,
  EmptyState,
  SegmentedControl,
  StatusBadge,
  Tabs,
} from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { Button } from "@/components/ui/button";
import type { VerificationRequest, VerificationType } from "@/lib/data";
import { formatDateTime, num, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const TYPES: VerificationType[] = [
  "Farmer KYC",
  "Buyer KYC",
  "Storage Owner",
  "Transporter",
  "FPO",
  "Storage Facility",
];
type StatusFilter = "Pending" | "Approved" | "Rejected" | "All";

function waitingDays(date: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 86400000));
}

export default function VerificationPage() {
  const { data, decideVerification } = useAdmin();
  const [tabParam] = useQueryParam("tab");
  const [activeType, setActiveType] = useState<"All" | VerificationType>("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("Pending");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decision, setDecision] = useState<{ id: string; kind: "Approved" | "Rejected" } | null>(
    null,
  );

  useEffect(() => {
    if (!tabParam) return;
    const decoded = decodeURIComponent(tabParam);
    if (TYPES.includes(decoded as VerificationType)) setActiveType(decoded as VerificationType);
  }, [tabParam]);

  const pendingCount = (type?: VerificationType) =>
    data.verifications.filter((v) => v.status === "Pending" && (!type || v.type === type)).length;

  const queue = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.verifications
      .filter((v) => (activeType === "All" ? true : v.type === activeType))
      .filter((v) => (statusFilter === "All" ? true : v.status === statusFilter))
      .filter(
        (v) =>
          !q ||
          `${v.applicant} ${v.id} ${v.entityId} ${v.type} ${v.meta}`.toLowerCase().includes(q),
      )
      .slice()
      .sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1));
  }, [data.verifications, activeType, statusFilter, query]);

  useEffect(() => {
    if (queue.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !queue.some((v) => v.id === selectedId)) {
      setSelectedId(queue[0].id);
    }
  }, [queue, selectedId]);

  const selected = selectedId
    ? (data.verifications.find((v) => v.id === selectedId) ?? null)
    : null;

  const profileHref = (req: VerificationRequest) => {
    if (req.type === "Farmer KYC") return `/farmers/${req.entityId}`;
    if (req.type === "Buyer KYC") return `/buyers/${req.entityId}`;
    if (req.type === "Storage Owner") return `/storage-owners/${req.entityId}`;
    if (req.type === "Transporter") return `/transporters/${req.entityId}`;
    if (req.type === "FPO") return `/fpos/${req.entityId}`;
    const facility = data.facilities.find((f) => f.id === req.entityId);
    return facility ? `/storage-owners/${facility.ownerId}?tab=facilities` : "/storage-owners";
  };

  const docsFor = (req: VerificationRequest): ProfileDocument[] =>
    req.docs.map((d, idx) => ({
      id: `${req.id}-D${idx + 1}`,
      name: d.name,
      category: req.type,
      status: d.status,
      uploadedOn: req.submittedAt.slice(0, 10),
      size: `${((((idx + 1) * 431 + req.id.length * 97) % 2400) + 180) / 1000} MB`,
    }));

  const historyFor = (req: VerificationRequest): TimelineItem[] => [
    ...(req.status !== "Pending"
      ? [
          {
            title: req.status === "Approved" ? "Verification approved" : "Verification rejected",
            detail:
              req.status === "Rejected"
                ? req.rejectionReason
                  ? `Reason recorded: “${req.rejectionReason}”`
                  : "Applicant notified with the rejection reason."
                : `${req.type} approved and the record is now live on CropNest.`,
            at: req.reviewedAt ?? req.submittedAt,
            tone: req.status === "Approved" ? ("success" as const) : ("danger" as const),
            badge: req.status,
          },
        ]
      : []),
    ...req.docs.map((d, idx) => ({
      title: `${d.name} — ${d.status}`,
      detail:
        d.status === "Tampered"
          ? "Automated check flagged a mismatch in the uploaded scan."
          : d.status === "Pending"
            ? "Awaiting manual review by the verification desk."
            : "Matched against the source registry.",
      at: req.submittedAt,
      tone:
        d.status === "Verified"
          ? ("success" as const)
          : d.status === "Tampered" || d.status === "Rejected"
            ? ("danger" as const)
            : ("warning" as const),
      badge: d.status,
    })),
    {
      title: "Application submitted",
      detail: `${req.applicant} · ${req.meta}`,
      at: req.submittedAt,
      tone: "info" as const,
    },
  ];

  const tabs = [
    {
      value: "All" as const,
      label: "All requests",
      count: data.verifications.filter((v) => v.status === "Pending").length,
    },
    ...TYPES.map((t) => ({
      value: t as "All" | VerificationType,
      label: t,
      count: pendingCount(t),
    })),
  ];

  const awaiting = pendingCount();
  const approved = data.verifications.filter((v) => v.status === "Approved").length;
  const rejected = data.verifications.filter((v) => v.status === "Rejected").length;
  const oldest =
    data.verifications
      .filter((v) => v.status === "Pending")
      .map((v) => waitingDays(v.submittedAt))
      .sort((a, b) => b - a)[0] ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Verification center"
        description="One queue for every trust decision on CropNest — farmer and buyer KYC, storage owners, transport partners, FPOs and storage facilities."
        meta={<DemoDataBadge />}
      />

      <SummaryStrip
        items={[
          {
            label: "Pending decisions",
            value: num(awaiting),
            tone: awaiting > 0 ? "warning" : "brand",
            hint: "Across all six verification streams",
          },
          {
            label: "Approved",
            value: num(approved),
            tone: "brand",
            hint: "Cleared by the trust desk",
          },
          {
            label: "Rejected",
            value: num(rejected),
            tone: "danger",
            hint: "Applicant must re-submit documents",
          },
          {
            label: "Oldest pending",
            value: `${oldest} days`,
            tone: oldest > 3 ? "warning" : "brand",
            hint: "24-hour SLA target",
          },
        ]}
      />

      <div className="space-y-3">
        <Tabs
          ariaLabel="Verification streams"
          variant="pill"
          value={activeType}
          onChange={(v) => setActiveType(v)}
          tabs={tabs}
          className="w-full"
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search applicant, ID, region…"
              aria-label="Search verification queue"
              className="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-[13px] text-foreground transition placeholder:text-muted-foreground/80 focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/20"
            />
          </div>
          <SegmentedControl
            ariaLabel="Decision status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "Pending", label: "Pending" },
              { value: "Approved", label: "Approved" },
              { value: "Rejected", label: "Rejected" },
              { value: "All", label: "All" },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card className="flex max-h-[720px] min-h-[280px] flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <p className="text-[13px] font-semibold text-foreground">Queue</p>
            <span className="num text-xs text-muted-foreground">{queue.length} applications</span>
          </div>
          {queue.length === 0 ? (
            <EmptyState
              title="Queue is clear"
              description="No applications match this stream and status. Switch the status filter to review completed decisions."
            />
          ) : (
            <ul className="scroll-slim flex-1 divide-y divide-border overflow-y-auto">
              {queue.map((req) => {
                const active = req.id === selectedId;
                const waited = waitingDays(req.submittedAt);
                return (
                  <li key={req.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(req.id)}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "w-full px-4 py-3 text-left transition",
                        active ? "bg-brand-tint" : "hover:bg-row-hover",
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <Avatar name={req.applicant} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-foreground">
                            {req.applicant}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {req.type} · {req.entityId}
                          </p>
                          <p className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                            <Clock className="size-3" aria-hidden="true" />
                            {req.status === "Pending"
                              ? `Waiting ${waited === 0 ? "less than a day" : `${waited} day${waited === 1 ? "" : "s"}`}`
                              : `Reviewed ${timeAgo(req.reviewedAt ?? req.submittedAt)}`}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <StatusBadge status={req.status} />
                          {req.status === "Pending" && waited > 3 ? (
                            <span className="text-[10px] font-semibold text-warning-ink">
                              SLA breach
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {selected ? (
          <div className="min-w-0 space-y-4">
            <Card>
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                <div className="flex min-w-0 items-start gap-3.5">
                  <Avatar name={selected.applicant} size="lg" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg leading-tight font-semibold tracking-[-0.02em] text-foreground">
                        {selected.applicant}
                      </h2>
                      <StatusBadge status={selected.status} />
                    </div>
                    <p className="mt-1 text-[13px] text-muted-foreground">
                      {selected.type} · <span className="font-mono text-xs">{selected.id}</span> ·
                      entity <span className="font-mono text-xs">{selected.entityId}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {selected.meta} · submitted {formatDateTime(selected.submittedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => window.open(profileHref(selected), "_self")}
                  >
                    <FileSearch className="size-4" />
                    Open profile
                  </Button>
                  {selected.status === "Pending" ? (
                    <>
                      <Button
                        variant="outline"
                        size="lg"
                        className="text-danger-ink hover:bg-danger-soft"
                        onClick={() => setDecision({ id: selected.id, kind: "Rejected" })}
                      >
                        <XCircle className="size-4" />
                        Reject
                      </Button>
                      <Button
                        size="lg"
                        onClick={() => setDecision({ id: selected.id, kind: "Approved" })}
                      >
                        <BadgeCheck className="size-4" />
                        Approve
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>

              {selected.status !== "Pending" ? (
                <div
                  className={cn(
                    "flex flex-wrap items-start gap-2.5 border-t border-border px-5 py-3.5 text-[13px] sm:px-6",
                    selected.status === "Approved"
                      ? "bg-brand-tint text-brand-ink"
                      : "bg-danger-soft text-danger-ink",
                  )}
                >
                  {selected.status === "Approved" ? (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                  ) : (
                    <XCircle className="mt-0.5 size-4 shrink-0" />
                  )}
                  <p className="leading-relaxed">
                    <span className="font-semibold">{selected.status}</span> by{" "}
                    {selected.reviewedBy ?? "Aarav Mehta"} on{" "}
                    {formatDateTime(selected.reviewedAt ?? selected.submittedAt)}.
                    {selected.rejectionReason ? ` Reason: “${selected.rejectionReason}”` : ""}
                  </p>
                </div>
              ) : null}

              <dl className="grid grid-cols-2 gap-0 border-t border-border sm:grid-cols-4">
                {[
                  { label: "Stream", value: selected.type },
                  {
                    label: "Documents",
                    value: `${selected.docs.filter((d) => d.status === "Verified").length} of ${selected.docs.length} verified`,
                  },
                  {
                    label: "Flags",
                    value: selected.docs.some((d) => d.status === "Tampered")
                      ? "Tampered document detected"
                      : "No automated flags",
                  },
                  { label: "Reviewer", value: selected.reviewedBy ?? "Unassigned" },
                ].map((item, idx) => (
                  <div
                    key={item.label}
                    className={cn(
                      "px-5 py-3.5 sm:px-6",
                      idx > 0 && "border-l border-border max-sm:border-l-0",
                      idx >= 2 && "max-sm:border-t max-sm:border-border",
                    )}
                  >
                    <dt className="text-[11px] text-muted-foreground">{item.label}</dt>
                    <dd className="mt-0.5 text-[13px] font-medium text-foreground">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </Card>

            <DocumentsTab documents={docsFor(selected)} ownerName={selected.applicant} />

            <Card>
              <CardHeader
                title="Verification history"
                description="Document checks and decision trail"
              />
              <div className="px-5 pb-5 sm:px-6">
                <Timeline items={historyFor(selected)} />
              </div>
            </Card>
          </div>
        ) : (
          <Card>
            <EmptyState
              title="Select an application"
              description="Choose an application from the queue to review documents, verification history and take a decision."
              icon={<ShieldCheck className="size-5" />}
              action={
                <Link
                  href="/verification"
                  className="text-[13px] font-semibold text-brand-ink hover:underline"
                >
                  Reset queue filters
                </Link>
              }
            />
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={decision !== null}
        onClose={() => setDecision(null)}
        title={
          decision?.kind === "Approved"
            ? `Approve ${selected?.type ?? "verification"} for ${selected?.applicant ?? ""}?`
            : `Reject ${selected?.type ?? "verification"} for ${selected?.applicant ?? ""}?`
        }
        description={
          decision?.kind === "Approved"
            ? "All submitted documents will be marked verified and the applicant can start trading on CropNest immediately."
            : "The applicant is notified with your reason and can re-submit corrected documents."
        }
        confirmLabel={
          decision?.kind === "Approved" ? "Approve verification" : "Reject verification"
        }
        tone={decision?.kind === "Rejected" ? "danger" : "default"}
        requireReason={decision?.kind === "Rejected"}
        reasonLabel="Rejection reason"
        reasonPlaceholder="e.g. Uploaded land record is not legible and does not match the Aadhaar name."
        onConfirm={(reason) => {
          if (!decision) return;
          decideVerification(decision.id, decision.kind, reason);
          setDecision(null);
        }}
      />
    </div>
  );
}
