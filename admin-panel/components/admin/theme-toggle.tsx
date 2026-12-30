"use client";

import { Moon, Sun } from "lucide-react";
import type { MouseEvent } from "react";
import { useTheme } from "@/components/providers/theme-provider";
import { cn } from "@/lib/utils";

const THEME_INIT_SCRIPT = `(function(){try{var k='cropnest-theme';var s=localStorage.getItem(k);var d=s==='dark'||((!s||s==='system')&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export function ThemeInitScript() {
  return <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />;
}

function originFromEvent(event: MouseEvent<HTMLButtonElement>) {
  if (event.detail === 0) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  return { x: event.clientX, y: event.clientY };
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <div
      role="group"
      aria-label="Color theme"
      data-no-ripple
      className={cn(
        "relative inline-flex h-9 shrink-0 items-center rounded-lg border border-border bg-card p-0.5 shadow-card",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "theme-knob absolute top-0.5 left-0.5 size-8 rounded-md bg-secondary shadow-card",
          isDark && "translate-x-8",
        )}
      />
      <button
        type="button"
        onClick={(event) => setTheme("light", originFromEvent(event))}
        aria-label="Switch to day mode"
        aria-pressed={theme === "light" || (theme === "system" && !isDark)}
        title="Day mode"
        className={cn(
          "relative inline-flex size-8 items-center justify-center rounded-md transition-colors duration-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25",
          !isDark ? "text-brand-ink" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Sun
          className={cn("theme-icon size-4", isDark ? "rotate-180" : "rotate-0")}
          aria-hidden="true"
        />
      </button>
      <button
        type="button"
        onClick={(event) => setTheme("dark", originFromEvent(event))}
        aria-label="Switch to night mode"
        aria-pressed={theme === "dark" || (theme === "system" && isDark)}
        title="Night mode"
        className={cn(
          "relative inline-flex size-8 items-center justify-center rounded-md transition-colors duration-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25",
          isDark ? "text-brand-ink" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Moon
          className={cn("theme-icon size-4", isDark ? "rotate-0" : "rotate-180")}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}
