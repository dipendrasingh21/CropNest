import { Bell, ChevronRight, Settings, User } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "../components/ui";
import { roleLabels, roleNav } from "../config/nav";
import { useStore } from "../store/store";
import { Page } from "./shared/Page";

export function MenuScreen() {
  const { role, unreadCount } = useStore();
  if (!role) return null;

  const groups = roleNav[role];
  const moduleCount = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page
      title="All modules"
      subtitle={`${moduleCount} modules in your ${roleLabels[role]} workspace`}
    >
      <div className="grid grid-cols-3 gap-2.5">
        <Link
          to={`/${role}/notifications`}
          className="flex flex-col items-center gap-1.5 rounded-2xl border border-line/70 bg-surface px-2 py-3 text-[11.5px] font-semibold shadow-card transition active:scale-95"
        >
          <span className="relative grid h-10 w-10 place-items-center rounded-full bg-mint text-brand dark:text-brandInk">
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 ? (
              <span className="tnum absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-onAccent">
                {unreadCount}
              </span>
            ) : null}
          </span>
          Notifications
        </Link>
        <Link
          to={`/${role}/settings`}
          className="flex flex-col items-center gap-1.5 rounded-2xl border border-line/70 bg-surface px-2 py-3 text-[11.5px] font-semibold shadow-card transition active:scale-95"
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-mint text-brand dark:text-brandInk">
            <Settings className="h-[18px] w-[18px]" />
          </span>
          Settings
        </Link>
        <Link
          to={`/${role}/profile`}
          className="flex flex-col items-center gap-1.5 rounded-2xl border border-line/70 bg-surface px-2 py-3 text-[11.5px] font-semibold shadow-card transition active:scale-95"
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-mint text-brand dark:text-brandInk">
            <User className="h-[18px] w-[18px]" />
          </span>
          Profile
        </Link>
      </div>

      {groups.map((group) => (
        <section key={group.label}>
          <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            {group.label}
          </h2>
          <Card className="flex flex-col gap-0.5 p-2">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-surface2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface2 text-brand dark:text-mintStrong">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1 text-[13.5px] font-semibold">{item.label}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                </Link>
              );
            })}
          </Card>
        </section>
      ))}
    </Page>
  );
}
