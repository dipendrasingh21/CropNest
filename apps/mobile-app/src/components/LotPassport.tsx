import { Copy, QrCode, ShieldCheck } from "lucide-react";
import type { ProduceLot } from "../types";
import { Badge, Card, IconButton } from "./ui";

function passportCode(lotId: string): string {
  const digits = lotId.replace(/\D/g, "").slice(-4) || "0000";
  let hash = 0;
  for (let index = 0; index < lotId.length; index += 1) {
    hash = (hash * 31 + lotId.charCodeAt(index)) % 65536;
  }
  return `CN-${digits}-${hash.toString(16).toUpperCase().padStart(4, "0")}`;
}

export function LotPassport({ lot, onCopy }: { lot: ProduceLot; onCopy: () => void }) {
  return (
    <Card className="mt-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Lot passport
          </p>
          <h3 className="mt-0.5 text-[15px] font-bold">Traceable produce credential</h3>
        </div>
        <Badge tone={lot.verified ? "success" : "warning"}>
          <ShieldCheck className="h-3 w-3" /> {lot.verified ? "Verified" : "Pending"}
        </Badge>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-surface2 p-3">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-surface text-brand shadow-card dark:text-mintStrong">
          <QrCode className="h-9 w-9" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
            Passport ID
          </p>
          <p className="tnum mt-0.5 truncate text-[13px] font-bold">{passportCode(lot.id)}</p>
          <p className="mt-1 text-[11px] text-muted">Scan-ready · simulated credential</p>
        </div>
        <IconButton label="Copy passport ID" onClick={onCopy} className="h-9 w-9">
          <Copy className="h-4 w-4" />
        </IconButton>
      </div>
    </Card>
  );
}
