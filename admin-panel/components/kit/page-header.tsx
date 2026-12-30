"use client";

import { ChevronRight, House } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { labelForSegment } from "@/lib/nav";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({ crumbs, className }: { crumbs?: Crumb[]; className?: string }) {
  const pathname = usePathname();
  const items: Crumb[] =
    crumbs ??
    (pathname === "/"
      ? [{ label: "Dashboard" }]
      : pathname
          .split("/")
          .filter(Boolean)
          .map((segment, idx, arr) => ({
            label: labelForSegment(segment),
            href: idx < arr.length - 1 ? `/${arr.slice(0, idx + 1).join("/")}` : undefined,
          })));

  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0", className)}>
      <ol className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <li className="flex items-center">
          <Link
            href="/"
            aria-label="CropNest Admin home"
            className="flex items-center gap-1.5 rounded transition hover:text-foreground"
          >
            <House className="size-3.5" aria-hidden="true" />
            <span className="hidden font-medium sm:inline">CropNest</span>
          </Link>
        </li>
        {items.map((item, idx) => {
          const last = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="flex min-w-0 items-center gap-1.5">
              <ChevronRight
                className="size-3 shrink-0 text-muted-foreground/60"
                aria-hidden="true"
              />
              {item.href && !last ? (
                <Link
                  href={item.href}
                  className="max-w-32 truncate rounded font-medium transition hover:text-foreground sm:max-w-none"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={cn(
                    "max-w-40 truncate sm:max-w-none",
                    last && "font-medium text-foreground",
                  )}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  crumbs,
  meta,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  crumbs?: Crumb[];
  meta?: ReactNode;
}) {
  return (
    <header className="rise">
      <Breadcrumbs crumbs={crumbs} />
      <div className="mt-2.5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.03em] text-foreground sm:text-[28px]">
              {title}
            </h1>
            {meta}
          </div>
          {description ? (
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}

export function DemoDataBadge({ children = "Demonstration data" }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
      <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" />
      {children}
    </span>
  );
}
