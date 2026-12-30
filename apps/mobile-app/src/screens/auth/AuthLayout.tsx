import { Check, Moon, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BrandMark, WordMark } from "../../components/brand";
import { IconButton } from "../../components/ui";
import { useStore } from "../../store/store";

const highlights = [
  "Verified lot passports with AI-assisted grading",
  "Cold storage monitoring for chambers and inventory",
  "Bids, counter-offers, orders and escrow-style payments",
];

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { theme, toggleTheme } = useStore();

  return (
    <div className="min-h-dvh bg-bg lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand p-10 text-brandInk lg:flex">
        <div className="grain pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <Link to="/" className="relative inline-flex w-fit items-center gap-2.5">
          <BrandMark className="h-8 w-8" />
          <span className="text-brandInk">
            <WordMark className="font-display text-[20px]" />
          </span>
        </Link>

        <div className="relative max-w-md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brandInk/70">
            Storage · Trade · Transport
          </p>
          <h2 className="mt-4 font-display text-[38px] font-extrabold leading-[1.08] tracking-tight text-balance">
            One workspace for every step from harvest to payment.
          </h2>
          <p className="mt-4 text-[14px] leading-relaxed text-brandInk/80">
            CropNest brings farmers, buyers, transporters, storage owners and FPOs together with
            traceable produce and transparent trade.
          </p>
          <ul className="mt-8 flex flex-col gap-3 text-[13.5px] font-medium">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brandInk/15">
                  <Check className="h-3 w-3" strokeWidth={2.8} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[12px] leading-relaxed text-brandInk/60">
          Frontend demo · sample data for Mathura, Agra &amp; nearby mandis. No real payments are
          processed.
        </p>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between px-5 pt-5 lg:px-10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 lg:hidden"
            aria-label="CropNest home"
          >
            <BrandMark className="h-8 w-8 text-brand" />
            <WordMark className="font-display text-[18px]" />
          </Link>
          <span className="hidden text-[12px] font-semibold uppercase tracking-wide text-muted lg:inline">
            CropNest account
          </span>
          <IconButton
            label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            tone="plain"
            onClick={toggleTheme}
          >
            {theme === "dark" ? (
              <Sun className="h-[18px] w-[18px]" />
            ) : (
              <Moon className="h-[18px] w-[18px]" />
            )}
          </IconButton>
        </header>

        <main className="flex flex-1 items-start justify-center px-5 py-8 lg:items-center lg:px-10">
          <div className="w-full max-w-[460px]">
            <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-balance lg:text-[32px]">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{subtitle}</p>
            ) : null}
            <p className="mt-3 inline-flex rounded-full border border-warning/30 bg-warning/5 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-warning">
              Demo only · no production authentication
            </p>
            <div className="mt-6">{children}</div>
            {footer ? <div className="mt-5">{footer}</div> : null}
          </div>
        </main>
      </div>
    </div>
  );
}
