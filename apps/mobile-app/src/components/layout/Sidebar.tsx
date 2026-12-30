import { LogOut } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { roleLabels, roleNav } from "../../config/nav";
import { cn } from "../../lib/cn";
import { useStore } from "../../store/store";
import { BrandMark, WordMark } from "../brand";

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Sidebar() {
  const navigate = useNavigate();
  const { role, profile } = useStore();
  if (!role || !profile) return null;

  return (
    <aside className="hidden h-dvh w-[268px] shrink-0 flex-col border-r border-line/70 bg-surface lg:flex">
      <div className="flex items-center gap-2.5 px-5 pb-4 pt-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand text-brandInk shadow-lift">
          <BrandMark className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <WordMark className="text-[16px]" />
          <p className="truncate text-[10.5px] font-semibold uppercase tracking-wide text-muted">
            {roleLabels[role]} workspace
          </p>
        </div>
      </div>

      <nav aria-label="Workspace navigation" className="no-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        {roleNav[role].map((group) => (
          <div key={group.label} className="mb-4">
            <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted/80">
              {group.label}
            </p>
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                          isActive
                            ? "bg-mint text-brand dark:text-mintStrong"
                            : "text-muted hover:bg-surface2 hover:text-ink",
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-line/70 p-3">
        <div className="flex items-center gap-2.5 rounded-2xl bg-surface2/70 px-3 py-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint text-[12px] font-bold text-brand dark:text-brandInk">
            {initials(profile.person.replace("Demo · ", ""))}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-bold">{profile.person}</p>
            <p className="truncate text-[11px] text-muted">
              {profile.org}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/logout")}
            aria-label="Sign out"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
