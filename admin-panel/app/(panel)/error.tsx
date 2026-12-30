"use client";

import { ErrorState } from "@/components/kit/primitives";

export default function PanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-card shadow-card">
      <ErrorState
        title="This workspace could not load"
        description={
          error?.message
            ? `The view reported: ${error.message}`
            : "Something interrupted the admin console. Retry to reload this section — your other records are unaffected."
        }
        onRetry={reset}
      />
    </div>
  );
}
