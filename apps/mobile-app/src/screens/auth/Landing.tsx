import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  FlaskConical,
  Handshake,
  Moon,
  ScanLine,
  Snowflake,
  Sprout,
  Sun,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { BrandMark, WordMark } from "../../components/brand";
import { Button, Card, IconButton } from "../../components/ui";
import { roleProfiles } from "../../data/mock";
import { compactINR, formatINR } from "../../lib/format";
import { useStore } from "../../store/store";
import type { RoleKey } from "../../types";

const roleOrder: RoleKey[] = ["farmer", "buyer", "transporter", "storage", "fpo"];

const roleIcons: Record<RoleKey, typeof Sprout> = {
  farmer: Sprout,
  buyer: Handshake,
  transporter: Truck,
  storage: Snowflake,
  fpo: Users,
};

const capabilities = [
  {
    icon: ScanLine,
    title: "Verified lot passports",
    body: "Every lot carries grade, moisture, weight and origin — ready to share with buyers.",
  },
  {
    icon: Snowflake,
    title: "Storage you can trust",
    body: "Find chambers, book space and watch temperature and humidity in one place.",
  },
  {
    icon: Wallet,
    title: "Transparent payments",
    body: "Escrow-style payment milestones, invoices and transaction history for every order.",
  },
  {
    icon: Truck,
    title: "Farm-to-buyer logistics",
    body: "Post transport requests, compare quotes and track deliveries with proof of delivery.",
  },
];

const steps = [
  { title: "Add produce", body: "Create a lot from a harvest with AI-assisted grade preview." },
  { title: "Store or list", body: "Book a chamber or publish the lot to verified buyers." },
  { title: "Negotiate & sell", body: "Receive bids, counter-offer and confirm the best deal." },
  { title: "Move & get paid", body: "Book transport, confirm delivery and track settlements." },
];

export function Landing() {
  const navigate = useNavigate();
  const { theme, toggleTheme, sessionAccount, role } = useStore();

  const continueTarget = sessionAccount ? `/${sessionAccount.role}` : "/login";
  const continueLabel = sessionAccount ? "Continue to workspace" : "Sign in";

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-3 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5" aria-label="CropNest home">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-brandInk shadow-lift">
              <BrandMark className="h-5 w-5" />
            </span>
            <WordMark className="font-display text-[18px]" />
          </Link>
          <nav aria-label="Account" className="flex items-center gap-2">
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
            {sessionAccount ? (
              <Button size="sm" onClick={() => navigate(continueTarget)}>
                {continueLabel} <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <Button size="sm" variant="ghost" onClick={() => navigate("/login")}>
                  Sign in
                </Button>
                <Button size="sm" onClick={() => navigate("/register")}>
                  Create account
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-brand text-brandInk">
          <div
            className="grain pointer-events-none absolute inset-0 opacity-40"
            aria-hidden="true"
          />
          <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-5 pb-14 pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8 lg:pb-20 lg:pt-16">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-brandInk/12 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brandInk/85">
                <BadgeCheck className="h-3.5 w-3.5" /> Agriculture trade &amp; storage platform
              </p>
              <h1 className="mt-5 font-display text-[38px] font-extrabold leading-[1.05] tracking-tight text-balance lg:text-[54px]">
                Store smarter,
                <br />
                sell better.
              </h1>
              <p className="mt-4 max-w-lg text-[14.5px] leading-relaxed text-brandInk/80">
                CropNest gives farmers, buyers, transporters, storage owners and FPOs one shared
                workspace — from harvest and cold storage to bids, transport and payment.
              </p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                <Button size="lg" variant="accent" onClick={() => navigate("/register")}>
                  Create free account <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="border-brandInk/25 bg-brandInk/10 text-brandInk hover:bg-brandInk/20"
                  onClick={() => navigate("/demo-login")}
                >
                  Explore demo accounts
                </Button>
              </div>
              <p className="mt-4 text-[12px] text-brandInk/65">
                Frontend demo · five role workspaces · no setup required
              </p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="rounded-[1.75rem] border border-white/15 bg-brandInk/10 p-3 backdrop-blur-sm"
            >
              <Card className="p-4 lg:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      Live lot preview
                    </p>
                    <p className="mt-1 text-[15px] font-bold">Sharbati wheat · LOT-1042</p>
                    <p className="text-[12px] text-muted">Chhata, Mathura · 180 qtl</p>
                  </div>
                  <span className="rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-bold text-success">
                    Grade A+
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-2xl bg-surface2/70 p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      Price
                    </p>
                    <p className="tnum mt-1 text-[14px] font-bold">{formatINR(2430)}</p>
                    <p className="text-[10.5px] text-muted">per qtl</p>
                  </div>
                  <div className="rounded-2xl bg-surface2/70 p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      Moisture
                    </p>
                    <p className="tnum mt-1 text-[14px] font-bold">10.4%</p>
                    <p className="text-[10.5px] text-muted">within limit</p>
                  </div>
                  <div className="rounded-2xl bg-surface2/70 p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      Value
                    </p>
                    <p className="tnum mt-1 text-[14px] font-bold">{compactINR(437400)}</p>
                    <p className="text-[10.5px] text-muted">at asking price</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-dashed border-mintStrong bg-mint/50 p-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-brand shadow-card dark:text-mintStrong">
                    <FlaskConical className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold">Lot passport ready</p>
                    <p className="text-[11px] text-muted">
                      Passport CN-1042-7F3A · shared with 6 buyers
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted" />
                </div>
              </Card>
            </motion.div>
          </div>
        </section>

        {/* Roles */}
        <section className="mx-auto w-full max-w-6xl px-5 py-12 lg:px-8 lg:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                One platform, five workspaces
              </p>
              <h2 className="mt-2 font-display text-[26px] font-extrabold tracking-tight text-balance lg:text-[32px]">
                Built for every role in the mandi chain
              </h2>
            </div>
            {sessionAccount && role ? (
              <Button variant="outline" onClick={() => navigate(continueTarget)}>
                {continueLabel} <ArrowRight className="h-4 w-4" />
              </Button>
            ) : null}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {roleOrder.map((roleKey, index) => {
              const profile = roleProfiles[roleKey];
              const Icon = roleIcons[roleKey];
              return (
                <motion.div
                  key={roleKey}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.04, duration: 0.3, ease: "easeOut" }}
                >
                  <Link
                    to={`/login?role=${roleKey}`}
                    className="flex h-full flex-col rounded-card border border-line/70 bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                  >
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
                      <Icon className="h-5 w-5" strokeWidth={2.1} />
                    </span>
                    <h3 className="mt-3 font-display text-[16px] font-bold">{profile.label}</h3>
                    <p className="mt-1 flex-1 text-[13px] leading-relaxed text-muted">
                      {profile.blurb}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand dark:text-mintStrong">
                      Sign in as {profile.label.toLowerCase()}{" "}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                </motion.div>
              );
            })}
            <div className="flex h-full flex-col justify-between rounded-card bg-brand p-5 text-brandInk shadow-lift">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brandInk/70">
                  Just looking around?
                </p>
                <h3 className="mt-2 font-display text-[18px] font-bold leading-snug">
                  Choose a role account and sign in to its workspace.
                </h3>
              </div>
              <Button
                variant="accent"
                size="sm"
                className="mt-4 w-fit"
                onClick={() => navigate("/demo-login")}
              >
                Open demo accounts
              </Button>
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section className="border-y border-line/70 bg-surface/60">
          <div className="mx-auto w-full max-w-6xl px-5 py-12 lg:px-8 lg:py-16">
            <h2 className="font-display text-[26px] font-extrabold tracking-tight lg:text-[30px]">
              Everything from harvest to payment, in one place
            </h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {capabilities.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-card border border-line/70 bg-surface p-4 shadow-card"
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-2xl bg-mint text-brand dark:text-mintStrong">
                      <Icon className="h-5 w-5" strokeWidth={2.1} />
                    </span>
                    <h3 className="mt-3 text-[14px] font-bold">{item.title}</h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Steps */}
        <section className="mx-auto w-full max-w-6xl px-5 py-12 lg:px-8 lg:py-16">
          <h2 className="font-display text-[26px] font-extrabold tracking-tight lg:text-[30px]">
            How a CropNest trade works
          </h2>
          <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="rounded-card border border-line/70 bg-surface p-4 shadow-card"
              >
                <span className="tnum grid h-8 w-8 place-items-center rounded-full bg-brand text-[12px] font-bold text-brandInk">
                  {index + 1}
                </span>
                <h3 className="mt-3 text-[14px] font-bold">{step.title}</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* CTA */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-14 lg:px-8">
          <div className="relative overflow-hidden rounded-[1.75rem] bg-brand p-7 text-brandInk shadow-lift lg:p-10">
            <div
              className="grain pointer-events-none absolute inset-0 opacity-40"
              aria-hidden="true"
            />
            <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-display text-[24px] font-extrabold leading-tight tracking-tight text-balance lg:text-[30px]">
                  Ready to see your workspace?
                </h2>
                <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-brandInk/80">
                  Create an account in a minute, or jump straight into a demo role to explore every
                  module with sample data.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button size="lg" variant="accent" onClick={() => navigate("/register")}>
                  Create account
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="border-brandInk/25 bg-brandInk/10 text-brandInk hover:bg-brandInk/20"
                  onClick={() => navigate("/demo-login")}
                >
                  Try a demo role
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line/70 bg-surface/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 py-6 text-[12px] text-muted sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p>© 2026 CropNest · Frontend demo with sample data for Mathura &amp; Agra mandis.</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-4 font-semibold">
            <Link to="/login" className="hover:text-ink">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-ink">
              Create account
            </Link>
            <Link to="/demo-login" className="hover:text-ink">
              Demo accounts
            </Link>
            <Link to="/role-select" className="hover:text-ink">
              Role selection
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
