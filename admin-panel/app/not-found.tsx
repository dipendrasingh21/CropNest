import { Sprout } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Sprout className="size-6" aria-hidden="true" />
      </span>
      <div>
        <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          CropNest Admin · 404
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-foreground">
          This workspace does not exist
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          The page you were looking for has moved or never existed. Head back to the dashboard to
          pick up where you left off.
        </p>
      </div>
      <Link
        href="/"
        className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
      >
        Back to dashboard
      </Link>
    </main>
  );
}
