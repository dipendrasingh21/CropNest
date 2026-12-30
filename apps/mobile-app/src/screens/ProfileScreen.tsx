import {
  Bell,
  ChevronRight,
  HelpCircle,
  LogOut,
  Moon,
  RotateCcw,
  Settings,
  Sun,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { BrandMark } from "../components/brand";
import { Badge, Button, Card, SectionHeader } from "../components/ui";
import { roleLabels, roleNav } from "../config/nav";
import { cn } from "../lib/cn";
import { useStore } from "../store/store";

function initials(name: string): string {
  return name
    .replace("Demo · ", "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProfileScreen() {
  const navigate = useNavigate();
  const { role, profile, sessionAccount, theme, toggleTheme, resetDemo, unreadCount, toast } =
    useStore();
  if (!role || !profile) return null;

  const moduleCount = roleNav[role].reduce((sum, group) => sum + group.items.length, 0);

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-card bg-brand p-5 text-brandInk shadow-lift lg:p-6">
        <div className="grain pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative flex items-center gap-3.5">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brandInk/12 text-[18px] font-bold ring-1 ring-white/15">
            {initials(profile.person)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-bold leading-tight">{profile.person}</p>
            <p className="mt-0.5 truncate text-[12.5px] text-brandInk/80">{profile.org}</p>
            <p className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-brandInk/12 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wide">
                {roleLabels[role]} workspace
              </span>
              <span className="text-[11px] text-brandInk/70">{profile.place}</span>
            </p>
          </div>
          <BrandMark className="h-8 w-8 shrink-0 text-brandInk/50" />
        </div>
        <p className="relative mt-4 text-[12px] leading-relaxed text-brandInk/80">
          {profile.blurb}
        </p>
        {sessionAccount ? (
          <p className="relative mt-3 truncate text-[11.5px] text-brandInk/70">
            Signed in as {sessionAccount.email}
          </p>
        ) : null}
      </section>

      <section>
        <SectionHeader title="My workspace" />
        <Card className="mt-3 flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold">{roleLabels[role]} workspace</p>
            <p className="text-[12px] text-muted">
              {moduleCount} modules · role-based access enabled
            </p>
          </div>
          <Badge tone="brand">Signed in</Badge>
        </Card>
      </section>

      <section>
        <SectionHeader title="Shortcuts" />
        <Card className="mt-3 flex flex-col gap-1.5 p-2">
          <button
            type="button"
            onClick={() => navigate(`/${role}/notifications`)}
            className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-surface2 active:scale-[0.99]"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface2 text-muted">
              <Bell className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-bold">Notifications</span>
              <span className="block text-[11.5px] text-muted">
                {unreadCount > 0 ? `${unreadCount} unread updates` : "You're all caught up"}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-muted" />
          </button>
          <button
            type="button"
            onClick={() => navigate(`/${role}/settings`)}
            className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-surface2 active:scale-[0.99]"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface2 text-muted">
              <Settings className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-bold">Workspace settings</span>
              <span className="block text-[11.5px] text-muted">
                Business profile, payouts, alerts and security
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-muted" />
          </button>
        </Card>
      </section>

      <section>
        <SectionHeader title="Preferences" />
        <Card className="mt-3 flex flex-col gap-1.5 p-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-surface2 active:scale-[0.99]"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface2 text-muted">
              {theme === "dark" ? (
                <Moon className="h-[18px] w-[18px]" />
              ) : (
                <Sun className="h-[18px] w-[18px]" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-bold">Appearance</span>
              <span className="block text-[11.5px] text-muted">
                {theme === "dark" ? "Dark theme is on" : "Light theme is on"}
              </span>
            </span>
            <span
              className={cn(
                "relative h-7 w-12 rounded-full transition",
                theme === "dark" ? "bg-brand" : "bg-line",
              )}
            >
              <span
                className={cn(
                  "absolute top-1 h-5 w-5 rounded-full bg-surface shadow-card transition-all",
                  theme === "dark" ? "left-6" : "left-1",
                )}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={resetDemo}
            className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-surface2 active:scale-[0.99]"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface2 text-muted">
              <RotateCcw className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-bold">Restore demo data</span>
              <span className="block text-[11.5px] text-muted">
                Reset lots, bids, bookings, farms and invoices
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-muted" />
          </button>
        </Card>
      </section>

      <section>
        <SectionHeader title="Help & about" />
        <Card className="mt-3 flex flex-col gap-1.5 p-2">
          <button
            type="button"
            onClick={() => navigate(`/${role}/settings`)}
            className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-surface2 active:scale-[0.99]"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface2 text-muted">
              <HelpCircle className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-bold">Support &amp; help</span>
              <span className="block text-[11.5px] text-muted">
                Find answers and demo guidance in Settings
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-muted" />
          </button>

          <button
            type="button"
            onClick={() => toast("CropNest mobile · demo build 0.1.0", "info")}
            className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-surface2 active:scale-[0.99]"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface2 text-muted">
              <BrandMark className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-bold">About CropNest</span>
              <span className="block text-[11.5px] text-muted">
                Frontend-only demo · mock data · v0.1.0
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-muted" />
          </button>
        </Card>
      </section>

      <Button variant="outline" full onClick={() => navigate("/logout")}>
        <LogOut className="h-4 w-4" /> Sign out
      </Button>
    </div>
  );
}
