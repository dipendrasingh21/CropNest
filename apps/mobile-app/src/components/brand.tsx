import { cn } from "../lib/cn";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 17.5C6 23.5 10.6 27 16 27s10-3.5 11.5-9.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M16 21.5C11.2 20.6 8 17.2 7.4 11.6c4.8.8 8 4 8.6 9.9Z"
        fill="currentColor"
      />
      <path
        d="M16 21.5C16.2 14.8 19.1 8.9 24.8 6.6c.6 6.9-2.6 12.6-8.8 14.9Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function WordMark({ className }: { className?: string }) {
  return (
    <span className={cn("font-bold tracking-tight", className)}>
      Crop<span className="text-accent">Nest</span>
    </span>
  );
}
