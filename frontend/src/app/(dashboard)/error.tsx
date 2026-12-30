"use client";

import { ErrorState } from "@/components/shared/error-state";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 md:px-8">
      <ErrorState error={error} onRetry={reset} />
    </div>
  );
}
