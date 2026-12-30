import { Bell } from "lucide-react";
import { Link } from "react-router-dom";
import { useStore } from "../../store/store";
import { BrandMark } from "../brand";

function initials(name: string): string {
  return name
    .replace("Demo · ", "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function TopBar() {
  const { role, profile, unreadCount } = useStore();
  if (!role || !profile) return null;

  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/90 px-4 pb-3 pt-3 backdrop-blur-md lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3">
        <Link
          to={`/${role}`}
          aria-label="CropNest home"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand text-brandInk shadow-lift lg:hidden"
        >
          <BrandMark className="h-6 w-6" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            CropNest · {profile.label}
          </p>
          <p className="truncate text-[15px] font-bold leading-tight">
            Namaste, {profile.person.replace("Demo · ", "").split(" ")[0]}
          </p>
        </div>
        <Link
          to={`/${role}/notifications`}
          aria-label={`Notifications, ${unreadCount} unread`}
          className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-card transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Bell className="h-[18px] w-[18px]" strokeWidth={2.1} />
          {unreadCount > 0 ? (
            <span className="tnum absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-onAccent ring-2 ring-bg">
              {unreadCount}
            </span>
          ) : null}
        </Link>
        <Link
          to={`/${role}/profile`}
          aria-label="Open profile and settings"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mint text-[13px] font-bold text-brand ring-2 ring-surface transition active:scale-95 dark:text-brandInk"
        >
          {initials(profile.person)}
        </Link>
      </div>
    </header>
  );
}
