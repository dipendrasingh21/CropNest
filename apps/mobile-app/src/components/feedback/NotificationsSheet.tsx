import { CircleCheck, Info, Sparkles, TriangleAlert } from "lucide-react";
import { cn } from "../../lib/cn";
import { useStore } from "../../store/store";
import { Badge, Button, EmptyState, Sheet } from "../ui";

const toneStyles = {
  info: { wrap: "bg-info/10 text-info", icon: Info },
  success: { wrap: "bg-success/10 text-success", icon: CircleCheck },
  warning: { wrap: "bg-warning/10 text-warning", icon: TriangleAlert },
  accent: { wrap: "bg-accentSoft text-warning", icon: Sparkles },
} as const;

export function NotificationsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { roleNotifications, unreadCount, markRead, markAllRead, toast } = useStore();

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Notifications"
      subtitle="Updates for your workspace · demonstration data only"
    >
      <div className="mb-3 flex items-center justify-between">
        <Badge tone={unreadCount > 0 ? "accent" : "neutral"}>
          {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
        </Badge>
        {unreadCount > 0 ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              markAllRead();
              toast("All notifications marked as read", "info");
            }}
          >
            Mark all read
          </Button>
        ) : null}
      </div>

      {roleNotifications.length === 0 ? (
        <EmptyState
          icon={<Info className="h-5 w-5" />}
          title="No notifications yet"
          body="Bids, bookings and shipment updates for this role will show up here."
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {roleNotifications.map((item) => {
            const tone = toneStyles[item.tone];
            const Icon = tone.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => markRead(item.id)}
                className={cn(
                  "flex w-full gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.99]",
                  item.read ? "border-line bg-surface" : "border-mintStrong/70 bg-mint/60",
                )}
              >
                <span
                  className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", tone.wrap)}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-[13px] font-semibold leading-snug">{item.title}</span>
                    {!item.read ? (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                    ) : null}
                  </span>
                  <span className="mt-1 block text-[12px] leading-relaxed text-muted">
                    {item.body}
                  </span>
                  <span className="mt-1.5 block text-[11px] font-medium text-muted/80">
                    {item.time}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Sheet>
  );
}
