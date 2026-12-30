import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "../../components/ui";
import { cn } from "../../lib/cn";
import { useLoading } from "./Skeletons";
import { PageSkeleton } from "./Skeletons";

export function DetailSection({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("p-4 lg:p-5", className)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-[15px] font-bold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function InfoGrid({
  items,
  columns = 2,
}: {
  items: Array<{ label: string; value: ReactNode }>;
  columns?: 1 | 2 | 3;
}) {
  return (
    <dl
      className={cn(
        "grid gap-x-5 gap-y-3.5",
        columns === 1 && "grid-cols-1",
        columns === 2 && "grid-cols-1 sm:grid-cols-2",
        columns === 3 && "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            {item.label}
          </dt>
          <dd className="mt-1 break-words text-[13.5px] font-semibold text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Timeline({
  steps,
  compact,
}: {
  steps: Array<{ label: string; note?: string; time?: string; done?: boolean }>;
  compact?: boolean;
}) {
  return (
    <ol className="relative flex flex-col gap-4">
      {steps.map((step, index) => (
        <li key={`${step.label}-${index}`} className="flex gap-3">
          <span className="relative flex flex-col items-center">
            <span
              className={cn(
                "grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[11px] font-bold",
                step.done
                  ? "border-brand bg-brand text-brandInk"
                  : "border-line bg-surface text-muted",
              )}
              aria-hidden="true"
            >
              {step.done ? <Check className="h-3.5 w-3.5" strokeWidth={2.6} /> : index + 1}
            </span>
            {index < steps.length - 1 ? (
              <span className="mt-1 w-px flex-1 bg-line" aria-hidden="true" />
            ) : null}
          </span>
          <div className={cn("min-w-0 flex-1", compact ? "pb-1" : "pb-1.5")}>
            <p className={cn("text-[13.5px] font-semibold", step.done ? "text-ink" : "text-muted")}>
              {step.label}
            </p>
            {step.note || step.time ? (
              <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                {[step.note, step.time].filter(Boolean).join(" · ")}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function DetailLoading() {
  const loading = useLoading();
  if (!loading) return null;
  return <PageSkeleton tiles={2} rows={4} />;
}

export function SectionGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid gap-4 lg:grid-cols-2", className)}>{children}</div>;
}
