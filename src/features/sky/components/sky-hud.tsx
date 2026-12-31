"use client";

import { Clock, Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LocationPill } from "@/features/location/location-pill";
import type { LocalDateTimeParts } from "@/lib/astronomy/time";

export const IDEALIZED_VIEW_STATEMENT =
  "Idealized clear-sky view — calculated positions, not a photograph. Light pollution and weather are not applied.";

/**
 * Sky HUD (top-left): location pill, compact info icon button that reveals ONLY the concise
 * idealized clear-sky statement on interaction, and local date/time card.
 */
export function SkyHud({
  local,
  lightPhase,
  timezone,
  moonSummary,
  locked = false,
  locationLabel,
}: {
  local: LocalDateTimeParts;
  lightPhase: string;
  timezone: string;
  moonSummary: string;
  locked?: boolean;
  locationLabel?: string;
}) {
  return (
    <div className="pointer-events-none absolute bottom-auto left-3 top-3 z-20 flex max-w-[calc(100%-9rem)] flex-col items-start gap-2 sm:left-4 sm:top-4 sm:max-w-none">
      <div className="pointer-events-auto flex items-center gap-2">
        <LocationPill
          variant="hud"
          dialogTab="search"
          locked={locked}
          label={locationLabel}
          lockedHint="Sign in to explore the sky for your own location"
        />
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-cyan/35 bg-[#082230]/90 text-cyan backdrop-blur-md transition-colors hover:bg-[#0e3247] focus-visible:outline-2 focus-visible:outline-cyan"
              aria-label="About the idealized clear-sky view"
              title="About this sky view"
              data-testid="idealized-badge"
            >
              <Info className="size-4" aria-hidden="true" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-[min(20rem,calc(100vw-1.5rem))] p-3.5">
            <p className="font-display text-sm font-semibold text-ink">About this view</p>
            <p className="mt-1.5 text-xs leading-5 text-ink-2">
              Idealized clear-sky view — calculated positions, not a photograph. Light pollution, twilight, moonlight
              and weather never dim or hide anything here.
            </p>
          </PopoverContent>
        </Popover>
      </div>

      <p
        className="pointer-events-auto max-w-full rounded-xl border border-cyan/30 bg-[#082230]/90 px-2.5 py-1.5 text-[10px] leading-4 text-ink-2 backdrop-blur-md sm:max-w-[17rem]"
        data-testid="idealized-statement"
      >
        {IDEALIZED_VIEW_STATEMENT}
      </p>

      <div
        className="pointer-events-auto rounded-2xl border border-cyan/35 bg-[#082230]/90 px-3.5 py-2.5 backdrop-blur-md"
        data-testid="sky-clock"
      >
        <div className="flex items-center gap-2.5">
          <Clock className="size-4 shrink-0 text-cyan" aria-hidden="true" />
          <div className="min-w-0">
            <p
              className="font-display text-lg font-semibold leading-6 tracking-[-0.01em] text-ink"
              data-testid="sky-local-time"
            >
              {local.timeLabel}
              <span className="ml-2 font-mono text-[11px] font-normal text-muted">{local.zoneAbbr}</span>
            </p>
            <p className="font-mono text-[11px] leading-4 text-ink-2" data-testid="sky-local-date">
              {local.dateLabel} · {timezone}
            </p>
          </div>
        </div>
        <p className="mt-1.5 max-w-[17rem] text-[11px] leading-4 text-muted">
          {lightPhase} · {moonSummary}
        </p>
      </div>
    </div>
  );
}
