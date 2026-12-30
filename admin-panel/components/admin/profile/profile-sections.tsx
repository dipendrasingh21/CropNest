"use client";

import { FileText, ScanLine } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Card, CardHeader, EmptyState, StatusBadge, type Tone } from "@/components/kit/primitives";
import { Modal } from "@/components/kit/overlays";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader title={title} description={description} action={action} />
      <div className="px-5 pb-5 sm:px-6">{children}</div>
    </Card>
  );
}

export function DefinitionGrid({
  items,
  cols = 2,
}: {
  items: { label: string; value: ReactNode; mono?: boolean; full?: boolean }[];
  cols?: 2 | 3;
}) {
  return (
    <dl
      className={cn(
        "grid grid-cols-1 gap-x-8",
        cols === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2",
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className={cn("border-b border-border/70 py-3", item.full && "sm:col-span-2")}
        >
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd
            className={cn(
              "mt-0.5 text-[13px] font-medium break-words text-foreground",
              item.mono && "font-mono text-xs",
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export type TimelineItem = {
  title: string;
  detail?: string;
  at: string;
  tone?: Tone;
  badge?: string;
};

const TIMELINE_DOT: Record<Tone, string> = {
  success: "bg-brand",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
  neutral: "bg-muted-foreground/50",
};

export function Timeline({
  items,
  emptyTitle = "No activity recorded yet",
}: {
  items: TimelineItem[];
  emptyTitle?: string;
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description="Events will appear here as the record is used across the platform."
        className="py-8"
      />
    );
  }
  return (
    <ol>
      {items.map((item, idx) => (
        <li key={`${item.title}-${idx}`} className="relative flex gap-4 pb-5 last:pb-0">
          {idx < items.length - 1 ? (
            <span
              className="absolute top-2.5 left-[4px] h-[calc(100%-6px)] w-px bg-border"
              aria-hidden="true"
            />
          ) : null}
          <span
            className={cn(
              "relative z-10 mt-1.5 size-2.5 shrink-0 rounded-full ring-4 ring-card",
              TIMELINE_DOT[item.tone ?? "neutral"],
            )}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p className="text-[13px] font-medium text-foreground">{item.title}</p>
              <p className="text-[11px] whitespace-nowrap text-muted-foreground">
                {formatDateTime(item.at)}
              </p>
            </div>
            {item.detail ? (
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.detail}</p>
            ) : null}
            {item.badge ? (
              <span className="mt-1.5 inline-block">
                <StatusBadge status={item.badge} />
              </span>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

export type ProfileDocument = {
  id: string;
  name: string;
  category: string;
  status: "Verified" | "Pending" | "Rejected" | "Tampered";
  uploadedOn: string;
  size: string;
};

export function buildDocuments(
  seed: number,
  primaryStatus: "Verified" | "Pending" | "In Review" | "Rejected",
  uploadedOn: string,
  names: [string, string][],
): ProfileDocument[] {
  return names.map(([name, category], idx) => {
    let status: ProfileDocument["status"] = "Verified";
    if (idx === 0 && primaryStatus === "Pending") status = "Pending";
    if (idx === 0 && primaryStatus === "In Review") status = "Pending";
    if (idx === 0 && primaryStatus === "Rejected") status = "Rejected";
    if (idx > 0 && primaryStatus === "Pending")
      status = status === "Verified" && (seed + idx) % 3 === 0 ? "Pending" : status;
    if (idx > 0 && primaryStatus === "Rejected" && idx === 1) status = "Verified";
    if ((seed + idx) % 11 === 0 && status === "Verified") status = "Pending";
    return {
      id: `DOC-${seed}-${idx + 1}`,
      name,
      category,
      status,
      uploadedOn,
      size: `${(((seed * 37 + idx * 613) % 2400) + 180) / 1000} MB`,
    };
  });
}

export function DocumentsTab({
  documents,
  ownerName,
}: {
  documents: ProfileDocument[];
  ownerName: string;
}) {
  const [preview, setPreview] = useState<ProfileDocument | null>(null);
  return (
    <SectionCard
      title="Documents"
      description={`Files uploaded by ${ownerName} for verification and compliance`}
    >
      <ul className="divide-y divide-border">
        {documents.map((doc) => (
          <li key={doc.id} className="flex flex-wrap items-center gap-3 py-3.5 first:pt-0">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground">
              <FileText className="size-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-foreground">{doc.name}</p>
              <p className="text-xs text-muted-foreground">
                {doc.category} · {doc.size} · uploaded {formatDate(doc.uploadedOn)}
              </p>
            </div>
            <StatusBadge status={doc.status} />
            <button
              type="button"
              onClick={() => setPreview(doc)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground transition hover:border-brand/40 hover:bg-brand-tint"
            >
              <ScanLine className="size-3.5" />
              Preview
            </button>
          </li>
        ))}
      </ul>

      <Modal
        open={preview !== null}
        onClose={() => setPreview(null)}
        title={preview?.name ?? "Document preview"}
        description={
          preview
            ? `${preview.category} · ${preview.size} · uploaded ${formatDate(preview.uploadedOn)}`
            : undefined
        }
        eyebrow="Document viewer"
        size="md"
      >
        {preview ? (
          <div className="space-y-4">
            <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-subtle px-6 text-center">
              <span className="flex size-12 items-center justify-center rounded-xl bg-brand-tint text-brand-ink">
                <FileText className="size-6" aria-hidden="true" />
              </span>
              <p className="text-sm font-semibold text-foreground">{preview.name}</p>
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                Demonstration preview — the secure file viewer is not connected in this UI
                prototype. In production this panel renders the uploaded scan with zoom and rotation
                controls.
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-[13px]">
              <div className="rounded-lg bg-secondary px-3 py-2">
                <dt className="text-xs text-muted-foreground">Verification status</dt>
                <dd className="mt-1">
                  <StatusBadge status={preview.status} />
                </dd>
              </div>
              <div className="rounded-lg bg-secondary px-3 py-2">
                <dt className="text-xs text-muted-foreground">Document reference</dt>
                <dd className="mt-1 font-mono text-xs font-medium text-foreground">{preview.id}</dd>
              </div>
            </dl>
          </div>
        ) : null}
      </Modal>
    </SectionCard>
  );
}
