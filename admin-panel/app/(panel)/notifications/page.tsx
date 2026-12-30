"use client";

import {
  Bell,
  BellRing,
  CalendarCheck2,
  Check,
  CheckCheck,
  ClipboardList,
  CreditCard,
  ExternalLink,
  Scale,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SummaryStrip } from "@/components/admin/directory";
import { DemoDataBadge, PageHeader } from "@/components/kit/page-header";
import { Card, EmptyState, StatusBadge, Tabs } from "@/components/kit/primitives";
import { useAdmin } from "@/components/providers/admin-provider";
import { Button } from "@/components/ui/button";
import type { AppNotification, NotificationType } from "@/lib/data";
import { formatDateTime, num, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const TYPE_META: Record<NotificationType, { icon: typeof Bell; tint: string }> = {
  Registration: { icon: UserPlus, tint: "bg-brand-tint text-brand-ink" },
  Verification: { icon: ShieldCheck, tint: "bg-info-soft text-info-ink" },
  Booking: { icon: CalendarCheck2, tint: "bg-warning-soft text-warning-ink" },
  Order: { icon: ClipboardList, tint: "bg-brand-soft text-brand-ink" },
  Dispute: { icon: Scale, tint: "bg-danger-soft text-danger-ink" },
  Payment: { icon: CreditCard, tint: "bg-warning-soft text-warning-ink" },
  System: { icon: Sparkles, tint: "bg-secondary text-foreground" },
};

const TYPES: NotificationType[] = [
  "Registration",
  "Verification",
  "Booking",
  "Order",
  "Dispute",
  "Payment",
  "System",
];

export default function NotificationsPage() {
  const { data, markNotificationRead, markAllNotificationsRead } = useAdmin();
  const [filter, setFilter] = useState<"all" | "unread" | NotificationType>("all");

  const rows = data.notifications.filter((n) => {
    if (filter === "all") return true;
    if (filter === "unread") return !n.read;
    return n.type === filter;
  });

  const unread = data.notifications.filter((n) => !n.read).length;
  const countType = (type: NotificationType) =>
    data.notifications.filter((n) => n.type === type).length;

  const tabs = [
    { value: "all" as const, label: "All", count: data.notifications.length },
    { value: "unread" as const, label: "Unread", count: unread },
    ...TYPES.map((t) => ({
      value: t as "all" | "unread" | NotificationType,
      label: t,
      count: countType(t),
    })),
  ];

  const open = (n: AppNotification) => {
    markNotificationRead(n.id);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        description="System alerts and platform events — registrations, verification requests, bookings, orders, disputes and payment issues."
        meta={<DemoDataBadge />}
        actions={
          <Button
            variant="outline"
            size="lg"
            onClick={markAllNotificationsRead}
            disabled={unread === 0}
          >
            <CheckCheck className="size-4" />
            Mark all as read
          </Button>
        }
      />

      <SummaryStrip
        items={[
          {
            label: "Unread alerts",
            value: num(unread),
            tone: unread > 0 ? "warning" : "brand",
            hint: `${data.notifications.length} total notifications`,
          },
          {
            label: "Verification requests",
            value: num(countType("Verification")),
            tone: "info",
            hint: "Documents awaiting a decision",
          },
          {
            label: "Booking & order alerts",
            value: num(countType("Booking") + countType("Order")),
            tone: "brand",
            hint: "Lifecycle updates",
          },
          {
            label: "Dispute & payment flags",
            value: num(countType("Dispute") + countType("Payment")),
            tone: countType("Dispute") + countType("Payment") > 0 ? "danger" : "brand",
            hint: "Needs finance or trust desk attention",
          },
        ]}
      />

      <Tabs
        ariaLabel="Notification filters"
        variant="pill"
        value={filter}
        onChange={(v) => setFilter(v)}
        tabs={tabs}
        className="w-full"
      />

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            title="Nothing here"
            description="No notifications match this filter right now."
          />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((n) => {
              const meta = TYPE_META[n.type];
              const Icon = meta.icon;
              return (
                <li
                  key={n.id}
                  className={cn(
                    "flex flex-col gap-3 px-5 py-4 transition sm:flex-row sm:items-start sm:px-6",
                    !n.read && "bg-brand-tint/40",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl",
                      meta.tint,
                    )}
                  >
                    <Icon className="size-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={cn(
                          "text-[13px] text-foreground",
                          n.read ? "font-medium" : "font-semibold",
                        )}
                      >
                        {n.title}
                      </p>
                      {!n.read ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                          <span
                            className="size-1 rounded-full bg-primary-foreground"
                            aria-hidden="true"
                          />{" "}
                          New
                        </span>
                      ) : null}
                      <StatusBadge status={n.type} tone="neutral" dot={false} />
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                      {n.body}
                    </p>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      <span title={formatDateTime(n.at)}>{timeAgo(n.at)}</span> ·{" "}
                      {formatDateTime(n.at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    {n.href ? (
                      <Link
                        href={n.href}
                        onClick={() => open(n)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground transition hover:border-brand/40 hover:bg-brand-tint"
                      >
                        Open <ExternalLink className="size-3.5" />
                      </Link>
                    ) : null}
                    {!n.read ? (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-brand-ink transition hover:bg-brand-tint"
                      >
                        <Check className="size-3.5" /> Mark as read
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card px-4 py-3.5 text-[13px] text-muted-foreground shadow-card">
        <BellRing className="mt-0.5 size-4 shrink-0 text-brand-ink" aria-hidden="true" />
        <p className="leading-relaxed">
          Notification delivery channels (email, SMS, WhatsApp) are configured in{" "}
          <Link href="/settings" className="font-semibold text-brand-ink hover:underline">
            Settings → Notifications
          </Link>
          . Toggles there control which events reach the operations desk.
        </p>
      </div>
    </div>
  );
}
