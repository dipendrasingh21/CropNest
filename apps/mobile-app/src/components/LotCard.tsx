import { ChevronRight, Droplets, MapPin, ShieldCheck } from "lucide-react";
import { cropImage, formatINR, formatQty, gradeTone } from "../lib/format";
import type { ProduceLot } from "../types";
import { Badge } from "./ui";

const statusLabel: Record<
  ProduceLot["status"],
  { label: string; tone: "success" | "info" | "accent" | "neutral" }
> = {
  ready: { label: "Ready", tone: "success" },
  in_storage: { label: "In storage", tone: "info" },
  listed: { label: "Listed", tone: "accent" },
  sold: { label: "Sold", tone: "neutral" },
};

export function ProduceCard({ lot, onSelect }: { lot: ProduceLot; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex w-full flex-col overflow-hidden rounded-card border border-line/70 bg-surface text-left shadow-card transition active:scale-[0.99]"
    >
      <div className="relative h-32 w-full overflow-hidden">
        <img
          src={cropImage(lot.crop)}
          alt={`${lot.variety} ${lot.crop}`}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent" />
        <div className="absolute left-2.5 top-2.5 flex gap-1.5">
          <Badge tone={gradeTone[lot.grade]}>Grade {lot.grade}</Badge>
          {lot.verified ? (
            <Badge tone="brand" className="bg-surface/95">
              <ShieldCheck className="h-3 w-3" /> Verified
            </Badge>
          ) : null}
        </div>
        <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold capitalize">
              {lot.crop} · {lot.variety}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/85">
              <MapPin className="h-3 w-3" /> {lot.village}, {lot.district}
            </p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 px-3.5 py-3">
        <div>
          <p className="tnum text-[15px] font-bold leading-none">
            {formatINR(lot.pricePerQuintal)}
            <span className="text-[11px] font-medium text-muted">/qtl</span>
          </p>
          <p className="tnum mt-1.5 flex items-center gap-2 text-[11px] font-medium text-muted">
            <span>{formatQty(lot.qtyQuintal)}</span>
            <span className="flex items-center gap-0.5">
              <Droplets className="h-3 w-3" /> {lot.moisturePct}%
            </span>
          </p>
        </div>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mint text-brand transition group-active:translate-x-0.5 dark:text-brandInk">
          <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
        </span>
      </div>
    </button>
  );
}

export function LotRow({ lot, onSelect }: { lot: ProduceLot; onSelect: () => void }) {
  const status = statusLabel[lot.status];
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-center gap-3 rounded-card border border-line/70 bg-surface p-3 text-left shadow-card transition active:scale-[0.99]"
    >
      <img
        src={cropImage(lot.crop)}
        alt={`${lot.variety} ${lot.crop}`}
        loading="lazy"
        className="h-16 w-16 shrink-0 rounded-2xl object-cover"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[14px] font-bold capitalize">
            {lot.crop} · {lot.variety}
          </p>
          <Badge tone={gradeTone[lot.grade]}>{lot.grade}</Badge>
        </div>
        <p className="tnum mt-1 text-[12px] font-medium text-muted">
          {formatQty(lot.qtyQuintal)} · {formatINR(lot.pricePerQuintal)}/qtl
        </p>
        <div className="mt-1.5 flex items-center gap-1.5">
          <Badge tone={status.tone}>{status.label}</Badge>
          <span className="truncate text-[11px] font-medium text-muted">{lot.id}</span>
        </div>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
    </button>
  );
}
