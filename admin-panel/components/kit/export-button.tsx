"use client";

import { Check, Download } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useAdmin } from "@/components/providers/admin-provider";
import { Button } from "@/components/ui/button";
import { downloadCsv, type CsvRow } from "@/lib/csv";
import { celebrate } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Phase = "idle" | "working" | "done";

export function ExportButton({
  filename,
  rows,
  toastTitle,
  toastDescription,
  emptyTitle = "Nothing to export",
  emptyDescription = "No rows match the current search and filters.",
  label = "Export CSV",
  size = "sm",
  variant = "outline",
  className,
}: {
  filename: string;
  rows: CsvRow[];
  toastTitle: string;
  toastDescription: string;
  emptyTitle?: string;
  emptyDescription?: string;
  label?: string;
  size?: "sm" | "lg" | "default";
  variant?: "outline" | "default" | "secondary";
  className?: string;
}) {
  const { toast } = useAdmin();
  const [phase, setPhase] = useState<Phase>("idle");
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (phase !== "idle") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const origin =
      event.detail === 0
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : { x: event.clientX, y: event.clientY };

    if (rows.length === 0) {
      toast(emptyTitle, { tone: "info", description: emptyDescription });
      return;
    }

    setPhase("working");
    const workTimer = window.setTimeout(() => {
      downloadCsv(filename, rows);
      toast(toastTitle, { description: toastDescription });
      setPhase("done");
      celebrate({ x: origin.x, y: origin.y + 4 });
      const settleTimer = window.setTimeout(() => setPhase("idle"), 1700);
      timers.current.push(settleTimer);
    }, 560);
    timers.current.push(workTimer);
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleClick}
      disabled={phase === "working"}
      aria-live="polite"
      className={cn("min-w-[112px]", phase === "done" && "border-brand/45", className)}
    >
      {phase === "working" ? (
        <>
          <span className="spinner size-3.5" aria-hidden="true" />
          <span>Exporting…</span>
        </>
      ) : phase === "done" ? (
        <>
          <Check className="check-pop size-4 text-brand-ink" aria-hidden="true" />
          <span>Exported</span>
        </>
      ) : (
        <>
          <Download className="size-4" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </Button>
  );
}
