"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Route error boundary for unexpected failures (rendering, data loading). Offers retry + escape routes. */
export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Najm route error:", error);
  }, [error]);

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-20">
      <div
        className="surface-card w-full max-w-lg rounded-2xl p-6 text-center sm:p-8"
        role="alert"
        data-testid="route-error"
      >
        <TriangleAlert className="mx-auto size-6 text-danger" aria-hidden="true" />
        <h1 className="mt-4 font-display text-3xl font-medium text-ink">This page hit an unexpected error</h1>
        <p className="mt-2 text-sm leading-6 text-ink-2">
          Rendering stopped before the view finished loading. Your progress is safe — retry below, or return to a stable
          page.
        </p>
        {error.digest && <p className="mt-2 font-mono text-[11px] text-muted">Reference: {error.digest}</p>}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={reset} data-testid="route-error-retry">
            <RotateCcw className="size-4" aria-hidden="true" /> Try again
          </Button>
          <Button asChild variant="secondary">
            <Link href="/">Go home</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/sky">Open the sky</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
