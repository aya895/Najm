"use client";

import Link from "next/link";
import { ArrowRight, MonitorX, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocationPill } from "@/features/location/location-pill";
import { VisibleNowList, type VisibleNowItem } from "./visible-now-list";

/**
 * WebGL fallback: explains why the 3D canvas is unavailable and provides the full accessible
 * list of catalog objects with calculated altitude/direction and practical visibility. The rest
 * of the app keeps working without WebGL.
 */
export function SkyFallback({
  reason,
  items,
  locationLabel,
  localLabel,
  locked = false,
}: {
  reason: "unsupported" | "error";
  items: readonly VisibleNowItem[];
  locationLabel: string;
  localLabel: string;
  locked?: boolean;
}) {
  return (
    <div className="h-full overflow-y-auto px-4 pb-44 pt-5 sm:px-6 sm:pb-40 lg:px-8" data-testid="sky-fallback">
      <div className="mx-auto max-w-3xl space-y-4">
        <div role="alert" className="rounded-2xl border border-cyan/30 bg-[#082230]/90 p-5 backdrop-blur-md sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {reason === "unsupported" ? (
              <MonitorX className="mt-1 size-5 shrink-0 text-warning" aria-hidden="true" />
            ) : (
              <TriangleAlert className="mt-1 size-5 shrink-0 text-warning" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <h1 className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
                The interactive 3D sky could not start on this device
              </h1>
              <p className="mt-2 text-sm leading-6 text-ink-2">
                {reason === "unsupported"
                  ? "Your browser or device did not provide a WebGL graphics context, so the drawn sky dome is hidden. Nothing else changes: the calculated positions, visibility and catalog are still available below."
                  : "The 3D view stopped unexpectedly. Its calculated positions and visibility are still listed below, and reloading the page may bring the canvas back."}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <LocationPill
                  variant="plain"
                  dialogTab="search"
                  locked={locked}
                  label={locationLabel}
                  lockedHint="Sign in to explore the sky for your own location"
                />
                <span className="font-mono text-[11px] text-muted">
                  {localLabel} · {locationLabel}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button asChild variant="secondary" size="sm">
                  <Link href="/catalog">
                    Browse the catalog <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => window.location.reload()}>
                  Reload page
                </Button>
              </div>
            </div>
          </div>
          <p className="mt-4 rounded-xl border border-cyan/20 bg-cyan/[0.07] px-3.5 py-2.5 text-xs leading-5 text-muted">
            Idealized clear-sky view — calculated positions, not a photograph. Light pollution and weather are not
            applied. The list below uses the time and location selected in the time dock.
          </p>
        </div>

        <div className="rounded-2xl border border-cyan/30 bg-[#082230]/90 p-4 backdrop-blur-md sm:p-5">
          <VisibleNowList items={items} testIdPrefix="sky-fallback" />
        </div>
      </div>
    </div>
  );
}
