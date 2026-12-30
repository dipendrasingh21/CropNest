"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { SparkBars } from "@/components/kit/charts";
import { DeltaPill, Skeleton } from "@/components/kit/primitives";
import { InfoTooltip } from "@/components/kit/tooltip";
import { cn } from "@/lib/utils";

const ACCENTS: Record<string, string> = {
  brand: "bg-brand-tint text-brand-ink",
  amber: "bg-warning-soft text-warning-ink",
  blue: "bg-info-soft text-info-ink",
  danger: "bg-danger-soft text-danger-ink",
  neutral: "bg-secondary text-foreground",
};

export function StatCard({
  label,
  value,
  delta,
  hint = "vs previous period",
  icon: Icon,
  spark,
  accent = "brand",
  href,
  tooltip,
  index = 0,
  className,
}: {
  label: string;
  value: string;
  delta?: number;
  hint?: string;
  icon?: LucideIcon;
  spark?: number[];
  accent?: keyof typeof ACCENTS;
  href?: string;
  tooltip?: ReactNode;
  index?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "stat-card group relative rounded-xl border border-border bg-card p-5 shadow-card",
        className,
      )}
      style={{ "--enter-index": index } as CSSProperties}
    >
      {href ? (
        <Link
          href={href}
          aria-label={`${label}: ${value}`}
          className="absolute inset-0 z-[1] rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25"
        />
      ) : null}

      <div className="flex items-start justify-between gap-3">
        <p className="flex min-w-0 items-center gap-1.5 text-[13px] leading-5 font-medium text-muted-foreground">
          <span className="truncate">{label}</span>
          {tooltip ? (
            <InfoTooltip label={`About ${label.toLowerCase()}`} className="shrink-0">
              {tooltip}
            </InfoTooltip>
          ) : null}
        </p>
        {Icon ? (
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-300 ease-[var(--ease-spring)] group-hover:scale-110",
              ACCENTS[accent],
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <div className="mt-2.5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="num text-[26px] leading-none font-semibold tracking-[-0.03em] text-foreground">
            {value}
          </p>
          {typeof delta === "number" ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
              <DeltaPill value={delta} />
              <span className="text-xs text-muted-foreground">{hint}</span>
            </div>
          ) : hint ? (
            <p className="mt-3 text-xs text-muted-foreground">{hint}</p>
          ) : null}
        </div>
        {spark ? <SparkBars values={spark} className="mb-0.5 hidden shrink-0 sm:flex" /> : null}
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-card" aria-hidden="true">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-7 w-28" />
      <Skeleton className="mt-3 h-3 w-32" />
    </div>
  );
}
