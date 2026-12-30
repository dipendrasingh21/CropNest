import { LayoutGrid } from "lucide-react";
import { NavLink } from "react-router-dom";
import { rolePrimaryNav } from "../../config/nav";
import { cn } from "../../lib/cn";
import { useStore } from "../../store/store";

const tabClass =
  "flex flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10.5px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40";

export function BottomNav() {
  const { role } = useStore();
  if (!role) return null;

  return (
    <nav
      aria-label="Primary"
      className="safe-bottom sticky bottom-0 z-30 border-t border-line/70 bg-surface/95 px-2 pt-1.5 backdrop-blur-md lg:hidden"
    >
      <ul className="grid grid-cols-5 gap-0.5">
        {rolePrimaryNav[role].map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(tabClass, isActive ? "text-brand dark:text-mintStrong" : "text-muted")
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        "grid h-8 w-12 place-items-center rounded-full transition",
                        isActive && "bg-mint text-brand dark:text-brandInk",
                      )}
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.4 : 2} />
                    </span>
                    {item.label}
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
        <li>
          <NavLink
            to={`/${role}/menu`}
            className={({ isActive }) =>
              cn(tabClass, isActive ? "text-brand dark:text-mintStrong" : "text-muted")
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    "grid h-8 w-12 place-items-center rounded-full transition",
                    isActive && "bg-mint text-brand dark:text-brandInk",
                  )}
                >
                  <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.4 : 2} />
                </span>
                More
              </>
            )}
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}
