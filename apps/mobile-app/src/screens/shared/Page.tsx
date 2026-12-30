import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { findNavTrail, roleLabels } from "../../config/nav";
import { cn } from "../../lib/cn";
import { useStore } from "../../store/store";

export interface Crumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({ extra = [] }: { extra?: Crumb[] }) {
  const { role } = useStore();
  const { pathname } = useLocation();
  if (!role) return null;

  const trail = findNavTrail(role, pathname);
  const crumbs: Crumb[] = [{ label: roleLabels[role], to: `/${role}` }];
  if (trail) {
    crumbs.push({ label: trail.group.label });
    if (trail.item.to !== pathname) crumbs.push({ label: trail.item.label, to: trail.item.to });
  }
  crumbs.push(...extra);

  const deduped = crumbs.filter(
    (crumb, index) => index === 0 || crumb.label !== crumbs[index - 1].label,
  );

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-1 text-[11.5px] font-semibold text-muted"
    >
      {deduped.map((crumb, index) => (
        <span key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1">
          {index > 0 ? <ChevronRight className="h-3 w-3 text-muted/70" aria-hidden="true" /> : null}
          {crumb.to ? (
            <Link
              to={crumb.to}
              className="rounded transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              {crumb.label}
            </Link>
          ) : (
            <span className="text-ink/80">{crumb.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function Page({
  title,
  subtitle,
  action,
  extraCrumbs,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  extraCrumbs?: Crumb[];
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-5", className)}>
      <header className="flex flex-col gap-2">
        <Breadcrumbs extra={extraCrumbs} />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-[22px] font-extrabold leading-tight tracking-tight text-balance lg:text-[27px]">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{subtitle}</p>
            ) : null}
          </div>
          {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
        </div>
      </header>
      {children}
    </div>
  );
}
