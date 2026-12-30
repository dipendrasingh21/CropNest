import type { CSSProperties } from "react";
import { LoadingState, Skeleton } from "@/components/kit/primitives";

const delay = (ms: number) => ({ "--skeleton-delay": `${ms}ms` }) as CSSProperties;

export default function PanelLoading() {
  return (
    <div className="rise space-y-5" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading this section…</span>
      <div className="space-y-3">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-8 w-72 rounded-lg" style={delay(80)} />
        <Skeleton className="h-3.5 w-full max-w-xl" style={delay(160)} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <Skeleton className="h-3 w-24" style={delay(i * 100)} />
              <Skeleton className="size-8 rounded-lg" style={delay(i * 100 + 50)} />
            </div>
            <Skeleton className="mt-4 h-7 w-28" style={delay(i * 100 + 100)} />
            <Skeleton className="mt-3 h-3 w-32" style={delay(i * 100 + 150)} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card xl:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-52" style={delay(80)} />
            </div>
            <Skeleton className="h-8 w-24 rounded-lg" style={delay(120)} />
          </div>
          <div className="mt-6 flex h-48 items-end gap-3 px-2">
            {[42, 58, 36, 72, 50, 84, 64, 90, 55, 70].map((h, i) => (
              <Skeleton
                key={i}
                className="flex-1 rounded-lg"
                style={{ height: `${h}%`, "--skeleton-delay": `${i * 70}ms` } as CSSProperties}
              />
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card shadow-card">
          <div className="space-y-2 px-5 pt-4 pb-3 sm:px-6">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-44" style={delay(80)} />
          </div>
          <LoadingState rows={4} />
        </div>
      </div>
    </div>
  );
}
