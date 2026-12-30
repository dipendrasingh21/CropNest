"use client";

import { ChevronDown, ChevronsUpDown, PanelLeftClose, PanelLeftOpen, Sprout } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Avatar, ProgressBar } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { useAuth } from "@/lib/auth";
import { ADMIN_USER } from "@/lib/data";
import { NAV_GROUPS } from "@/lib/nav";
import { getAccessiblePages } from "@/lib/pages-permissions";
import { cn } from "@/lib/utils";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-primary-foreground shadow-[0_6px_14px_-6px_var(--brand-glow)] transition-transform duration-200 group-hover:scale-105">
        <Sprout className="size-[18px]" aria-hidden="true" />
      </span>
      {!compact ? (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[17px] font-semibold tracking-[-0.035em] text-foreground">
            CropNest
          </span>
          <span className="block text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Admin console
          </span>
        </span>
      ) : null}
    </Link>
  );
}

export function SidebarContent({
  collapsed = false,
  onNavigate,
  onToggleCollapse,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
}) {
  const pathname = usePathname();
  const { unreadNotifications, pendingVerifications } = useAdmin();
  const { user } = useAuth();
  const [closedGroups, setClosedGroups] = useState<Record<string, boolean>>({});

  // Get accessible pages based on user permissions
  const isSuper = user?.role === "SUPER_ADMIN";
  const accessiblePages = user ? getAccessiblePages(user.permissions, isSuper) : [];
  const accessiblePaths = new Set(accessiblePages.map((p) => "/" + p.path));

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const badgeFor = (key?: "notifications" | "verification") => {
    if (key === "notifications") return unreadNotifications;
    if (key === "verification") return pendingVerifications;
    return 0;
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className={cn(
          "flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border px-4",
          collapsed ? "justify-center px-0" : "justify-between",
        )}
      >
        <BrandMark compact={collapsed} />
        {!collapsed && onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden size-8 items-center justify-center rounded-lg text-muted-foreground transition-[background-color,color,transform] duration-200 hover:bg-secondary hover:text-foreground active:scale-95 lg:inline-flex"
          >
            <PanelLeftClose className="size-4" />
          </button>
        ) : null}
      </div>

      <nav aria-label="Primary" className="scroll-slim min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {NAV_GROUPS.map((group) => {
          // Filter items by user permissions
          const visibleItems = group.items.filter((item) => accessiblePaths.has(item.href));

          // Skip group if no items are visible
          if (visibleItems.length === 0) return null;

          const isClosed = Boolean(closedGroups[group.label]) && !collapsed;
          return (
            <div key={group.label} className="mb-3 last:mb-0">
              {!collapsed ? (
                <button
                  type="button"
                  onClick={() =>
                    setClosedGroups((prev) => ({ ...prev, [group.label]: !prev[group.label] }))
                  }
                  aria-expanded={!isClosed}
                  className="group flex w-full items-center justify-between rounded-md px-3 py-1 text-[10.5px] font-semibold tracking-[0.14em] text-muted-foreground uppercase transition hover:text-foreground"
                >
                  {group.label}
                  <ChevronDown
                    className={cn(
                      "size-3.5 transition-transform duration-200",
                      isClosed && "-rotate-90",
                    )}
                    aria-hidden="true"
                  />
                </button>
              ) : (
                <div className="mx-auto mb-2 h-px w-6 bg-sidebar-border" aria-hidden="true" />
              )}
              {!isClosed ? (
                <ul className="mt-1 space-y-0.5">
                  {visibleItems.map((item) => {
                    const active = isActive(item.href);
                    const Icon = item.icon;
                    const badge = badgeFor(item.badgeKey);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          aria-current={active ? "page" : undefined}
                          title={collapsed ? item.label : undefined}
                          className={cn(
                            "group relative flex items-center gap-3 rounded-[10px] px-3 py-2 text-[13.5px] font-medium transition-[background-color,color,box-shadow,transform] duration-200 ease-out focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25",
                            collapsed && "justify-center px-0",
                            active
                              ? "bg-primary text-primary-foreground shadow-[0_8px_18px_-10px_var(--brand-glow)]"
                              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                            !active && !collapsed && "hover:translate-x-0.5",
                          )}
                        >
                          <span className="relative flex shrink-0 items-center">
                            <Icon
                              className={cn(
                                "size-[18px] transition-transform duration-200 ease-out group-hover:scale-110",
                                active
                                  ? "text-primary-foreground"
                                  : "text-muted-foreground group-hover:text-foreground",
                              )}
                              aria-hidden="true"
                            />
                            {collapsed && badge > 0 ? (
                              <span
                                className="absolute -top-1 -right-1 size-2 rounded-full bg-warning ring-2 ring-sidebar"
                                aria-hidden="true"
                              />
                            ) : null}
                          </span>
                          {!collapsed ? (
                            <>
                              <span className="truncate">{item.label}</span>
                              {badge > 0 ? (
                                <span
                                  className={cn(
                                    "num ml-auto inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-4 font-semibold",
                                    active
                                      ? "bg-primary-foreground/20 text-primary-foreground"
                                      : "bg-warning-soft text-warning-ink",
                                  )}
                                >
                                  {badge}
                                </span>
                              ) : null}
                            </>
                          ) : (
                            <span className="sr-only">{item.label}</span>
                          )}
                          {collapsed ? (
                            <span className="pointer-events-none absolute left-full z-50 ml-3 hidden rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-background shadow-pop group-hover:block group-focus-visible:block">
                              {item.label}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-sidebar-border p-3">
        {!collapsed ? (
          <Link
            href="/verification"
            onClick={onNavigate}
            className="mb-2.5 block rounded-xl border border-border bg-brand-tint/70 px-3 py-2.5 transition-[border-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-card"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">Trust &amp; safety setup</p>
              <span className="num text-[11px] font-semibold text-brand-ink">6/7 steps</span>
            </div>
            <ProgressBar value={(6 / 7) * 100} className="mt-2" label="Setup progress" />
          </Link>
        ) : null}
        <Link
          href="/settings"
          onClick={onNavigate}
          title={collapsed ? ADMIN_USER.name : undefined}
          className={cn(
            "flex items-center gap-2.5 rounded-xl px-2 py-2 transition-[background-color,transform] duration-200 ease-out hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25",
            collapsed && "justify-center px-0",
          )}
        >
          <Avatar name={ADMIN_USER.name} size="sm" />
          {!collapsed ? (
            <>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[13px] font-semibold text-foreground">
                  {ADMIN_USER.name}
                </span>
                <span className="block truncate text-[11px] text-muted-foreground">
                  {ADMIN_USER.role}
                </span>
              </span>
              <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
            </>
          ) : null}
        </Link>
      </div>
    </div>
  );
}

export function SidebarExpandButton({ onToggle }: { onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="Expand sidebar"
      title="Expand sidebar"
      className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition hover:bg-secondary hover:text-foreground"
    >
      <PanelLeftOpen className="size-4" />
    </button>
  );
}
