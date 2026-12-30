import { Bell, CheckCheck, Inbox } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Badge, Button, Card, EmptyState, Segmented } from "../../components/ui";
import { cn } from "../../lib/cn";
import { useStore } from "../../store/store";
import type { AppNotification } from "../../types";
import { Page } from "./Page";

const dotTone: Record<AppNotification["tone"], string> = {
  info: "bg-info",
  success: "bg-success",
  warning: "bg-accent",
  accent: "bg-accent",
};

export function NotificationsScreen() {
  const { role, roleNotifications, unreadCount, markRead, markAllRead } = useStore();
  const [tab, setTab] = useState<"all" | "unread">("all");

  const items = useMemo(
    () => (tab === "unread" ? roleNotifications.filter((item) => !item.read) : roleNotifications),
    [roleNotifications, tab],
  );

  if (!role) return null;

  return (
    <Page
      title="Notifications"
      subtitle="Bid alerts, storage updates and payment events for your workspace."
      action={
        <Button size="sm" variant="outline" onClick={markAllRead} disabled={unreadCount === 0}>
          <CheckCheck className="h-4 w-4" /> Mark all read
        </Button>
      }
    >
      <Segmented
        options={[
          { value: "all", label: "All", count: roleNotifications.length },
          { value: "unread", label: "Unread", count: unreadCount },
        ]}
        value={tab}
        onChange={setTab}
      />

      {items.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title={tab === "unread" ? "You're all caught up" : "No notifications yet"}
          body={
            tab === "unread"
              ? "New bids, payments and storage updates will show up here as unread."
              : "Activity from your workspace will appear here."
          }
          action={
            tab === "unread" ? (
              <Button size="sm" variant="secondary" onClick={() => setTab("all")}>
                View all notifications
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {items.map((item) => (
            <Card
              key={item.id}
              className={cn(
                "flex items-start gap-3 p-4 transition",
                !item.read && "border-mintStrong bg-mint/40",
              )}
            >
              <span
                className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", dotTone[item.tone])}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13.5px] font-bold leading-snug">{item.title}</p>
                  {!item.read ? <Badge tone="brand">New</Badge> : null}
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
                <p className="mt-1.5 text-[11px] font-medium text-muted">{item.time}</p>
              </div>
              {!item.read ? (
                <Button size="sm" variant="secondary" onClick={() => markRead(item.id)}>
                  Mark read
                </Button>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-mint text-brand dark:text-brandInk">
            <Bell className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-bold">Choose what you get notified about</p>
            <p className="text-[12px] text-muted">Email, SMS, push and price alert preferences.</p>
          </div>
        </div>
        <Link
          to={`/${role}/settings`}
          className="text-[12.5px] font-semibold text-brand dark:text-mintStrong"
        >
          Manage preferences
        </Link>
      </Card>
    </Page>
  );
}
