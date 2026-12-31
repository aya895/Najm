"use client";

import { ArrowUpRight, Compass, Eye, Lock } from "lucide-react";
import { ProvenanceTag } from "@/components/data/provenance-tag";
import { VisibilityBadge, type VisibilityTone } from "@/components/data/visibility-badge";
import { CATEGORY_META } from "@/features/catalog/types";
import { compassDirection, formatAltitude, formatAzimuth } from "@/lib/astronomy/coordinates";
import type { PracticalStatus, PracticalVisibility } from "@/lib/astronomy/types";
import { cn } from "@/lib/class-names";
import type { SkyMarker } from "../compute";

export type VisibleNowItem = { marker: SkyMarker; practical: PracticalVisibility };

export function practicalTone(status: PracticalStatus): VisibilityTone {
  if (status === "naked_eye_likely") return "visible";
  if (status === "aided_likely") return "partial";
  if (status === "daylight") return "daylight";
  if (status === "below_horizon" || status === "not_practical") return "not-visible";
  return "neutral";
}

/**
 * Accessible list of every catalog object with its live calculated altitude/direction and
 * separate practical-visibility result. Used in the"Visible now" dialog, the WebGL fallback,
 * and as the keyboard-friendly alternative to the canvas. Below-horizon objects remain listed.
 */
export function VisibleNowList({
  items,
  onSelect,
  compact = false,
  testIdPrefix = "visible-now",
}: {
  items: readonly VisibleNowItem[];
  onSelect?: (objectId: string) => void;
  compact?: boolean;
  testIdPrefix?: string;
}) {
  const sorted = [...items].sort((a, b) => {
    if (a.marker.aboveHorizon !== b.marker.aboveHorizon) return a.marker.aboveHorizon ? -1 : 1;
    return b.marker.horizontal.altitude - a.marker.horizontal.altitude;
  });
  const above = sorted.filter((item) => item.marker.aboveHorizon);
  const below = sorted.filter((item) => !item.marker.aboveHorizon);

  return (
    <div className="space-y-4" data-testid={`${testIdPrefix}-list`}>
      <p className="rounded-xl bg-abyss/50 px-3 py-2 text-[11px] leading-5 text-ink-2">
        <span className="font-medium text-ink">Above horizon ≠ visible to the naked eye.</span> Altitudes are calculated
        without refraction. Practical visibility is a separate estimate from altitude, twilight, moonlight and your
        Bortle estimate.
      </p>

      <ListGroup
        title={`Above the horizon (${above.length})`}
        empty="No catalog objects are above the horizon at this time. Try another hour or date."
        items={above}
        onSelect={onSelect}
        compact={compact}
        testIdPrefix={`${testIdPrefix}-above`}
      />
      <ListGroup
        title={`Below the horizon (${below.length})`}
        empty="Every catalog object is above the horizon right now."
        items={below}
        onSelect={onSelect}
        compact={compact}
        testIdPrefix={`${testIdPrefix}-below`}
        muted
      />
      <p className="flex flex-wrap items-center gap-2 text-[11px] leading-5 text-muted">
        <ProvenanceTag kind="calculated" label="Calculated" />
        <span>Astronomy Engine (airless geometric horizon) · practical estimate uses Bortle if set.</span>
      </p>
    </div>
  );
}

function ListGroup({
  title,
  empty,
  items,
  onSelect,
  compact,
  testIdPrefix,
  muted = false,
}: {
  title: string;
  empty: string;
  items: readonly VisibleNowItem[];
  onSelect?: (objectId: string) => void;
  compact: boolean;
  testIdPrefix: string;
  muted?: boolean;
}) {
  return (
    <section aria-label={title} data-testid={`${testIdPrefix}-group`}>
      <h3 className="font-sans text-xs font-semibold text-muted">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-2 rounded-xl bg-abyss/50 px-3 py-3 text-xs leading-5 text-muted">{empty}</p>
      ) : (
        <ul className={cn("mt-2 grid gap-1.5", compact && "sm:grid-cols-2")}>
          {items.map(({ marker, practical }) => {
            const meta = CATEGORY_META[marker.object.category];
            const locked = marker.object.kind === "black-hole";
            const body = (
              <>
                <span
                  className="mt-0.5 inline-block size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: meta.accent }}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-sm font-medium", muted ? "text-ink-2" : "text-ink")}>
                    {marker.object.name}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] leading-4 text-muted">
                    <span>{meta.label}</span>
                    <span className="inline-flex items-center gap-1">
                      <Compass className="size-3" aria-hidden="true" />
                      {formatAltitude(marker.horizontal.altitude)} · {compassDirection(marker.horizontal.azimuth)} (
                      {formatAzimuth(marker.horizontal.azimuth)})
                    </span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {locked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] leading-4 text-muted">
                      <Lock className="size-3" aria-hidden="true" />
                      Not visually observable
                    </span>
                  ) : (
                    <VisibilityBadge tone={practicalTone(practical.status)} title={practical.summary}>
                      {practical.label}
                    </VisibilityBadge>
                  )}
                  {onSelect && <ArrowUpRight className="size-3.5 text-muted" aria-hidden="true" />}
                </span>
              </>
            );
            return (
              <li key={marker.id}>
                {onSelect ? (
                  <button
                    type="button"
                    onClick={() => onSelect(marker.id)}
                    data-testid={`${testIdPrefix}-item`}
                    data-object-id={marker.id}
                    className="flex min-h-11 w-full items-start gap-2.5 rounded-xl border border-cyan/20 bg-cyan/[0.07] px-3 py-2 text-left transition-colors hover:bg-cyan/[0.14] focus-visible:outline-2 focus-visible:outline-cyan"
                  >
                    {body}
                  </button>
                ) : (
                  <div
                    className="flex min-h-11 items-start gap-2.5 rounded-xl border border-cyan/20 bg-cyan/[0.07] px-3 py-2"
                    data-testid={`${testIdPrefix}-item`}
                    data-object-id={marker.id}
                  >
                    {body}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Icon used to hint the list is the accessible alternative to the visual sky. */
export function VisibleNowHint() {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
      <Eye className="size-3.5 text-cyan" aria-hidden="true" /> Every object is also listed in Visible now.
    </span>
  );
}
