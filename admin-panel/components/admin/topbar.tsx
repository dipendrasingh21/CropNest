"use client";

import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ThemeToggle } from "@/components/admin/theme-toggle";
import { Breadcrumbs } from "@/components/kit/page-header";
import { Avatar } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { useAuthContext } from "@/components/providers/auth-provider";
import { ADMIN_USER } from "@/lib/data";
import type { NotificationType } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const NOTIFICATION_TONE: Record<NotificationType, string> = {
  Registration: "bg-brand-soft text-brand-ink",
  Verification: "bg-info-soft text-info-ink",
  Booking: "bg-warning-soft text-warning-ink",
  Order: "bg-brand-soft text-brand-ink",
  Dispute: "bg-danger-soft text-danger-ink",
  Payment: "bg-warning-soft text-warning-ink",
  System: "bg-secondary text-foreground",
};

function Popover({
  trigger,
  children,
  panelClassName,
  ariaLabel,
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  panelClassName?: string;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {open ? (
        <div
          role="menu"
          aria-label={ariaLabel}
          className={cn(
            "pop-in absolute top-[calc(100%+10px)] right-0 z-50 overflow-hidden rounded-xl border border-border bg-card shadow-pop",
            panelClassName ?? "w-80",
          )}
        >
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

const INBOX = [
  {
    from: "Priya Nair",
    role: "Operations Admin",
    text: "Facility audit for Gokul Cold Storage is scheduled for tomorrow 10:00.",
    time: "2h ago",
  },
  {
    from: "Rohan Deshpande",
    role: "Finance Admin",
    text: "Weekly farmer payout batch is ready for your approval.",
    time: "5h ago",
  },
  {
    from: "Zoya Khan",
    role: "Support Admin",
    text: "Buyer raised a quality dispute — evidence uploaded.",
    time: "1d ago",
  },
];

export function Topbar({
  collapsed,
  onToggleCollapsed,
  onOpenMobile,
  onOpenSearch,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenMobile: () => void;
  onOpenSearch: () => void;
}) {
  const router = useRouter();
  const { data, unreadNotifications, markAllNotificationsRead } = useAdmin();
  const { user, logout } = useAuthContext();
  const recent = data.notifications.slice(0, 6);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  // Use logged-in user if available, otherwise fall back to ADMIN_USER
  const currentUser = user || ADMIN_USER;

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-2.5 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation"
          className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-[background-color,color,border-color,transform] duration-200 hover:border-brand/35 hover:bg-secondary hover:text-foreground active:scale-95 lg:hidden"
        >
          <Menu className="size-4" />
        </button>
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-[background-color,color,border-color,transform] duration-200 hover:border-brand/35 hover:bg-secondary hover:text-foreground active:scale-95 lg:inline-flex"
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
        </button>

        <span className="hidden h-6 w-px bg-border lg:block" aria-hidden="true" />
        <Breadcrumbs className="hidden min-w-0 lg:block" />

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden h-10 w-[220px] items-center gap-2.5 rounded-lg border border-input bg-subtle px-3 text-left text-[13px] text-muted-foreground transition-[border-color,color,box-shadow,background-color] duration-200 hover:border-brand/40 hover:bg-card hover:text-foreground hover:shadow-card xl:flex xl:w-[300px]"
            aria-label="Open global search"
          >
            <Search className="size-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 truncate">Search farmers, lots, orders…</span>
            <kbd className="rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              ⌘K
            </kbd>
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Open global search"
            className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground xl:hidden"
          >
            <Search className="size-[18px]" />
          </button>

          <ThemeToggle />

          <Popover
            ariaLabel="Notifications"
            panelClassName="w-[min(360px,calc(100vw-2rem))] max-sm:fixed max-sm:inset-x-4 max-sm:top-[70px] max-sm:w-auto"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                onClick={toggle}
                aria-expanded={open}
                aria-haspopup="menu"
                aria-label={`Notifications, ${unreadNotifications} unread`}
                className={cn(
                  "relative inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-[background-color,color,transform] duration-200 hover:bg-secondary hover:text-foreground active:scale-95",
                  open && "bg-secondary text-foreground",
                )}
              >
                <Bell className="size-[18px]" />
                {unreadNotifications > 0 ? (
                  <span className="num absolute top-0.5 right-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] leading-4 font-semibold text-danger-foreground ring-2 ring-card">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                ) : null}
              </button>
            )}
          >
            {(close) => (
              <>
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                  <div>
                    <p className="text-[13px] font-semibold text-foreground">Notifications</p>
                    <p className="text-xs text-muted-foreground">
                      {unreadNotifications} unread across the platform
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-brand-ink transition hover:bg-brand-tint"
                  >
                    <Check className="size-3.5" />
                    Mark all read
                  </button>
                </div>
                <ul className="scroll-slim max-h-[320px] overflow-y-auto">
                  {recent.map((n) => (
                    <li key={n.id} className="border-b border-border/70 last:border-0">
                      <Link
                        href={n.href ?? "/notifications"}
                        onClick={close}
                        className="flex gap-3 px-4 py-3 transition-colors duration-200 hover:bg-row-hover"
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                            NOTIFICATION_TONE[n.type],
                          )}
                        >
                          <Sparkles className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span
                              className={cn(
                                "truncate text-[13px] text-foreground",
                                !n.read && "font-semibold",
                              )}
                            >
                              {n.title}
                            </span>
                            {!n.read ? (
                              <span
                                className="size-1.5 shrink-0 rounded-full bg-brand"
                                aria-label="Unread"
                              />
                            ) : null}
                          </span>
                          <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
                            {n.body}
                          </span>
                          <span className="mt-1 block text-[11px] text-muted-foreground/80">
                            {timeAgo(n.at)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/notifications"
                  onClick={close}
                  className="block border-t border-border bg-subtle px-4 py-2.5 text-center text-xs font-semibold text-brand-ink transition-colors duration-200 hover:bg-brand-tint"
                >
                  View all notifications
                </Link>
              </>
            )}
          </Popover>

          <Popover
            ariaLabel="Team messages"
            panelClassName="w-[min(340px,calc(100vw-2rem))]"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                onClick={toggle}
                aria-expanded={open}
                aria-haspopup="menu"
                aria-label="Messages from your team"
                className={cn(
                  "relative hidden size-9 items-center justify-center rounded-lg text-muted-foreground transition-[background-color,color,transform] duration-200 hover:bg-secondary hover:text-foreground active:scale-95 sm:inline-flex",
                  open && "bg-secondary text-foreground",
                )}
              >
                <MessageSquare className="size-[18px]" />
                <span
                  className="absolute top-2 right-2 size-2 rounded-full bg-brand ring-2 ring-card"
                  aria-hidden="true"
                />
              </button>
            )}
          >
            {(close) => (
              <>
                <div className="border-b border-border px-4 py-3">
                  <p className="text-[13px] font-semibold text-foreground">Team messages</p>
                  <p className="text-xs text-muted-foreground">Internal ops desk</p>
                </div>
                <ul>
                  {INBOX.map((m) => (
                    <li
                      key={m.from}
                      className="flex gap-3 border-b border-border/70 px-4 py-3 last:border-0"
                    >
                      <Avatar name={m.from} size="sm" />
                      <div className="min-w-0">
                        <p className="flex items-baseline gap-2 text-[13px]">
                          <span className="font-semibold text-foreground">{m.from}</span>
                          <span className="text-[11px] text-muted-foreground">{m.time}</span>
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {m.text}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/help"
                  onClick={close}
                  className="block border-t border-border bg-subtle px-4 py-2.5 text-center text-xs font-semibold text-brand-ink transition-colors duration-200 hover:bg-brand-tint"
                >
                  Open support desk
                </Link>
              </>
            )}
          </Popover>

          <Link
            href="/settings"
            aria-label="Settings"
            className="hidden size-9 items-center justify-center rounded-lg text-muted-foreground transition-[background-color,color,transform] duration-200 hover:bg-secondary hover:text-foreground active:scale-95 sm:inline-flex"
          >
            <Settings className="size-[18px]" />
          </Link>

          <span className="mx-0.5 hidden h-6 w-px bg-border sm:block" aria-hidden="true" />

          <Popover
            ariaLabel="Account menu"
            panelClassName="w-64"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                onClick={toggle}
                aria-expanded={open}
                aria-haspopup="menu"
                className={cn(
                  "flex items-center gap-2.5 rounded-lg py-1 pr-1 pl-1 transition hover:bg-secondary sm:pr-2",
                  open && "bg-secondary",
                )}
              >
                <Avatar name={currentUser.name} size="sm" />
                <span className="hidden text-left leading-tight xl:block">
                  <span className="block text-[13px] font-semibold text-foreground">
                    {currentUser.name}
                  </span>
                  <span className="block text-[11px] text-muted-foreground">
                    {currentUser.role}
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    "hidden size-4 text-muted-foreground transition sm:block",
                    open && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>
            )}
          >
            {(close) => (
              <>
                <div className="border-b border-border px-4 py-3">
                  <p className="text-[13px] font-semibold text-foreground">{currentUser.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{currentUser.email}</p>
                </div>
                <div className="p-1.5">
                  <Link
                    href="/settings"
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-foreground transition hover:bg-secondary"
                  >
                    <Settings className="size-4 text-muted-foreground" /> Profile &amp; settings
                  </Link>
                  <Link
                    href="/verification"
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-foreground transition hover:bg-secondary"
                  >
                    <ShieldCheck className="size-4 text-muted-foreground" /> Verification queue
                  </Link>
                  <Link
                    href="/disputes"
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-foreground transition hover:bg-secondary"
                  >
                    <Scale className="size-4 text-muted-foreground" /> Dispute desk
                  </Link>
                  <Link
                    href="/help"
                    onClick={close}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-foreground transition hover:bg-secondary"
                  >
                    <CircleHelp className="size-4 text-muted-foreground" /> Help &amp; support
                  </Link>
                </div>
                <div className="border-t border-border p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      handleLogout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-danger-ink transition hover:bg-danger-soft"
                  >
                    <LogOut className="size-4" /> Sign out
                  </button>
                </div>
              </>
            )}
          </Popover>
        </div>
      </div>
    </header>
  );
}
