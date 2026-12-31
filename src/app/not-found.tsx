import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Home, LibraryBig, Telescope } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
  description: "That page could not be found. Head back to the Sky explorer, catalog or events calendar.",
};

export default function NotFound() {
  return (
    <div className="nebula-field flex flex-1 items-center justify-center px-4 py-20">
      <div className="surface-card w-full max-w-xl rounded-2xl p-6 text-center sm:p-10" data-testid="not-found">
        <Telescope className="mx-auto mt-4 size-7 text-muted" aria-hidden="true" />
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-[2.6rem]">
          This patch of sky is <span className="text-cyan">empty</span>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-ink-2">
          The page you were looking for could not be found. It may have moved, or the link may be mistyped. Here are a
          few well-charted places to head next.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button asChild>
            <Link href="/sky">
              <Compass className="size-4" aria-hidden="true" /> Explore the sky
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/catalog">
              <LibraryBig className="size-4" aria-hidden="true" /> Browse the catalog
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/">
              <Home className="size-4" aria-hidden="true" /> Home
            </Link>
          </Button>
        </div>
        <p className="mt-6 text-xs text-muted">Looking for a specific object? Try searching the catalog.</p>
      </div>
    </div>
  );
}
