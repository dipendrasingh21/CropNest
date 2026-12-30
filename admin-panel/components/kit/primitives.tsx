"use client";

import { AlertCircle, ChevronLeft, ChevronRight, Inbox, RefreshCw } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { SproutMascot } from "@/components/kit/mascot";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";

/* ------------------------------------------------------------------ */
/* Surfaces                                                            */
/* ------------------------------------------------------------------ */

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card shadow-card transition-[border-color,box-shadow] duration-200 ease-out",
        className,
      )}
      {...props}
    />
  );
}

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" className={cn("skeleton", className)} style={style} />;
}

export function CardHeader({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-3 sm:px-6",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {icon ? (
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-ink">
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-[15px] leading-6 font-semibold tracking-[-0.01em] text-foreground">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function SectionTitle({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h3 className="text-[13px] font-semibold tracking-[-0.005em] text-foreground">{children}</h3>
      {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Status badge                                                        */
/* ------------------------------------------------------------------ */

export type Tone = "success" | "warning" | "danger" | "info" | "neutral";

const STATUS_TONES: Record<string, Tone> = {
  // positive
  verified: "success",
  active: "success",
  paid: "success",
  delivered: "success",
  available: "success",
  completed: "success",
  success: "success",
  approved: "success",
  operational: "success",
  resolved: "success",
  online: "success",
  "in use": "success",
  "up to date": "success",
  "on duty": "success",
  published: "success",
  // attention
  pending: "warning",
  reserved: "warning",
  processing: "warning",
  confirmed: "warning",
  "under review": "warning",
  "in review": "warning",
  "service due": "warning",
  alert: "warning",
  delayed: "warning",
  // negative
  rejected: "danger",
  suspended: "danger",
  failed: "danger",
  cancelled: "danger",
  tampered: "danger",
  offline: "danger",
  "under maintenance": "danger",
  maintenance: "danger",
  escalated: "danger",
  error: "danger",
  // informational
  "in transit": "info",
  dispatched: "info",
  assigned: "info",
  "picked up": "info",
  stored: "info",
  "on trip": "info",
  // neutral
  sold: "neutral",
  created: "neutral",
  cancelled_refunded: "neutral",
  refunded: "neutral",
  "off duty": "neutral",
  vacant: "neutral",
  draft: "neutral",
};

export function toneForStatus(status: string): Tone {
  return STATUS_TONES[status.toLowerCase()] ?? "neutral";
}

const TONE_CLASS: Record<Tone, string> = {
  success: "bg-brand-soft text-brand-ink",
  warning: "bg-warning-soft text-warning-ink",
  danger: "bg-danger-soft text-danger-ink",
  info: "bg-info-soft text-info-ink",
  neutral: "bg-secondary text-muted-foreground",
};

const DOT_CLASS: Record<Tone, string> = {
  success: "bg-brand",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
  neutral: "bg-muted-foreground/60",
};

export function StatusBadge({
  status,
  tone,
  dot = true,
  className,
}: {
  status: ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}) {
  const resolved = tone ?? toneForStatus(String(status));
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-4 font-medium whitespace-nowrap",
        TONE_CLASS[resolved],
        className,
      )}
    >
      {dot ? (
        <span className={cn("size-1.5 rounded-full", DOT_CLASS[resolved])} aria-hidden="true" />
      ) : null}
      {status}
    </span>
  );
}

const GRADE_TONE: Record<"A" | "B" | "C", string> = {
  A: "bg-brand-soft text-brand-ink",
  B: "bg-info-soft text-info-ink",
  C: "bg-warning-soft text-warning-ink",
};

export function GradeBadge({ grade, className }: { grade: "A" | "B" | "C"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] leading-4 font-semibold whitespace-nowrap",
        GRADE_TONE[grade],
        className,
      )}
    >
      Grade {grade}
    </span>
  );
}

export function DeltaPill({ value, className }: { value: number; className?: string }) {
  const positive = value >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        positive ? "bg-brand-soft text-brand-ink" : "bg-danger-soft text-danger-ink",
        className,
      )}
    >
      <span aria-hidden="true">{positive ? "↑" : "↓"}</span>
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Avatar + progress                                                   */
/* ------------------------------------------------------------------ */

const AVATAR_TINTS = [
  "bg-brand-soft text-brand-ink",
  "bg-info-soft text-info-ink",
  "bg-warning-soft text-warning-ink",
  "bg-secondary text-foreground",
];

export function Avatar({
  name,
  className,
  size = "md",
}: {
  name: string;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const tint =
    AVATAR_TINTS[
      name.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % AVATAR_TINTS.length
    ];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-[-0.02em] ring-1 ring-border/70",
        size === "xs" && "size-6 text-[10px]",
        size === "sm" && "size-8 text-[11px]",
        size === "md" && "size-10 text-xs",
        size === "lg" && "size-14 text-base",
        tint,
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function ProgressBar({
  value,
  tone = "brand",
  className,
  label,
}: {
  value: number;
  tone?: "brand" | "warning" | "danger" | "info";
  className?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-secondary", className)}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500",
          tone === "brand" && "bg-brand",
          tone === "warning" && "bg-warning",
          tone === "danger" && "bg-danger",
          tone === "info" && "bg-info",
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tabs + segmented control                                            */
/* ------------------------------------------------------------------ */

export type TabItem<T extends string = string> = {
  value: T;
  label: string;
  count?: number;
  icon?: ReactNode;
};

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  variant = "underline",
  className,
  ariaLabel,
}: {
  tabs: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: "underline" | "pill";
  className?: string;
  ariaLabel?: string;
}) {
  if (variant === "pill") {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          "inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-secondary p-1 scroll-slim",
          className,
        )}
      >
        {tabs.map((t) => {
          const active = t.value === value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(t.value)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-200",
                active
                  ? "bg-card text-foreground shadow-card"
                  : "text-muted-foreground hover:bg-card/50 hover:text-foreground",
              )}
            >
              {t.icon}
              {t.label}
              {typeof t.count === "number" ? (
                <span
                  className={cn(
                    "num rounded-full px-1.5 text-[11px] leading-4",
                    active ? "bg-brand-soft text-brand-ink" : "bg-card/70 text-muted-foreground",
                  )}
                >
                  {t.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn("flex gap-1 overflow-x-auto border-b border-border scroll-slim", className)}
    >
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-2 px-3.5 pt-2.5 pb-3 text-[13px] font-medium whitespace-nowrap transition first:pl-0",
              active ? "text-brand-ink" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.icon}
            {t.label}
            {typeof t.count === "number" ? (
              <span
                className={cn(
                  "num rounded-full px-1.5 py-0.5 text-[11px] leading-4",
                  active ? "bg-brand-soft text-brand-ink" : "bg-secondary text-muted-foreground",
                )}
              >
                {t.count}
              </span>
            ) : null}
            {active ? (
              <span
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary"
                aria-hidden="true"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
  ariaLabel,
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn("inline-flex rounded-lg bg-secondary p-1", className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md px-2.5 py-1 text-xs font-medium transition",
            o.value === value
              ? "bg-card text-foreground shadow-card"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* States + pagination                                                 */
/* ------------------------------------------------------------------ */

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-14 text-center",
        className,
      )}
    >
      {icon ? (
        <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
          {icon ?? <Inbox className="size-5" />}
        </span>
      ) : (
        <SproutMascot />
      )}
      <div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {description ? (
          <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function LoadingState({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-4 p-5 sm:p-6", className)} aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading content</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4" style={{ opacity: 1 - i * 0.08 }}>
          <Skeleton
            className="size-9 shrink-0 rounded-full"
            style={{ "--skeleton-delay": `${i * 90}ms` } as CSSProperties}
          />
          <div className="flex-1 space-y-2">
            <Skeleton
              className="h-3 w-2/5"
              style={{ "--skeleton-delay": `${i * 90 + 60}ms` } as CSSProperties}
            />
            <Skeleton
              className="h-2.5 w-1/4"
              style={{ "--skeleton-delay": `${i * 90 + 120}ms` } as CSSProperties}
            />
          </div>
          <Skeleton
            className="hidden h-6 w-16 sm:block"
            style={{ "--skeleton-delay": `${i * 90 + 180}ms` } as CSSProperties}
          />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "This view could not load its data. Retry to fetch the latest records.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl bg-danger-soft text-danger-ink">
        <AlertCircle className="size-5" />
      </span>
      <div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[13px] font-medium text-foreground transition-[background-color,border-color,transform] duration-200 hover:-translate-y-px hover:border-brand/35 hover:bg-secondary active:translate-y-0"
        >
          <RefreshCw className="size-3.5" />
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function Pagination({
  page,
  pageCount,
  total,
  from,
  to,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  total: number;
  from: number;
  to: number;
  onPageChange: (page: number) => void;
}) {
  if (total === 0) return null;
  const pages = pageWindow(page, pageCount);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-6">
      <p className="num text-xs text-muted-foreground">
        Showing <span className="font-semibold text-foreground">{from}</span>–
        <span className="font-semibold text-foreground">{to}</span> of{" "}
        <span className="font-semibold text-foreground">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft className="size-4" />
        </button>
        {pages.map((p, idx) =>
          p === "gap" ? (
            <span key={`gap-${idx}`} className="px-1 text-xs text-muted-foreground">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === page ? "page" : undefined}
              className={cn(
                "num inline-flex size-8 items-center justify-center rounded-lg text-xs font-medium transition",
                p === page
                  ? "bg-primary text-primary-foreground"
                  : "border border-border text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          aria-label="Next page"
          className="inline-flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

function pageWindow(page: number, pageCount: number): (number | "gap")[] {
  if (pageCount <= 6) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const pages: (number | "gap")[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pageCount - 1, page + 1);
  if (start > 2) pages.push("gap");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < pageCount - 1) pages.push("gap");
  pages.push(pageCount);
  return pages;
}

/* ------------------------------------------------------------------ */
/* Misc                                                                */
/* ------------------------------------------------------------------ */

export function InlineLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "font-medium text-foreground underline decoration-border underline-offset-4 transition hover:decoration-brand",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function DataRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="text-right text-[13px] font-medium text-foreground">{children}</dd>
    </div>
  );
}

export function InfoNote({
  children,
  tone = "neutral",
  icon,
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "brand" | "warning" | "info";
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg px-3.5 py-3 text-[13px] leading-relaxed",
        tone === "neutral" && "bg-secondary text-muted-foreground",
        tone === "brand" && "bg-brand-tint text-brand-ink",
        tone === "warning" && "bg-warning-soft text-warning-ink",
        tone === "info" && "bg-info-soft text-info-ink",
        className,
      )}
    >
      {icon ? <span className="mt-0.5 shrink-0">{icon}</span> : null}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
