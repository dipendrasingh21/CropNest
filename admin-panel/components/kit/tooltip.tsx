"use client";

import { Info } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function InfoTooltip({
  label,
  children,
  className,
  align = "start",
}: {
  label: string;
  children: ReactNode;
  className?: string;
  align?: "start" | "end";
}) {
  const id = useId();
  const [open, setOpen] = useState(false);

  return (
    <span className={cn("relative inline-flex", className)}>
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className="relative z-[2] inline-flex size-4 items-center justify-center rounded-full text-muted-foreground/80 transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        <Info className="size-3.5" aria-hidden="true" />
      </button>
      {open ? (
        <span
          role="tooltip"
          id={id}
          className={cn(
            "tooltip-pop pointer-events-none absolute bottom-[calc(100%+8px)] z-50 w-60 rounded-lg border border-border bg-popover px-3 py-2 text-left text-xs leading-relaxed font-normal text-pretty text-popover-foreground shadow-pop",
            align === "start" ? "left-0" : "right-0",
          )}
        >
          {children}
        </span>
      ) : null}
    </span>
  );
}
