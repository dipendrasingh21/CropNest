import { cn } from "@/lib/utils";

/** Tiny sprouting seed used in zero-result states; wags its leaf and blinks gently. */
export function SproutMascot({ className }: { className?: string }) {
  return (
    <span
      className={cn("mascot inline-flex items-center justify-center", className)}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="size-14" fill="none">
        <ellipse cx="32" cy="56" rx="14" ry="3" fill="var(--brand-soft)" opacity="0.7" />
        <g className="mascot-leaf mascot-leaf-left">
          <path
            d="M31.5 26C25 25.2 19.8 21 18.6 14.6c6.6.2 12.1 4.3 13.9 10.4"
            fill="var(--brand)"
          />
        </g>
        <g className="mascot-leaf mascot-leaf-right">
          <path
            d="M32.5 27c6.4-1.6 10.9-6 11.9-12.4-6.4.7-11.3 5-12.8 11"
            fill="var(--brand-soft)"
            stroke="var(--brand)"
            strokeWidth="1.4"
          />
        </g>
        <path d="M32 30.5V25" stroke="var(--brand-dark)" strokeWidth="2.4" strokeLinecap="round" />
        <circle
          cx="32"
          cy="43"
          r="12.5"
          fill="var(--brand-soft)"
          stroke="var(--brand)"
          strokeWidth="1.5"
        />
        <g className="mascot-eyes">
          <circle cx="27.5" cy="41.5" r="1.7" fill="var(--brand-ink)" />
          <circle cx="36.5" cy="41.5" r="1.7" fill="var(--brand-ink)" />
        </g>
        <path
          d="M29.5 46.5c1.6 1.6 3.4 1.6 5 0"
          stroke="var(--brand-ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
