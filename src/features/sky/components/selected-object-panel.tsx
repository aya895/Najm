"use client";

import Link from "next/link";
import { ArrowUpRight, Compass, Eye, Info, Lock, Telescope, X } from "lucide-react";
import { VisibilityBadge } from "@/components/data/visibility-badge";
import { Button } from "@/components/ui/button";
import { CategoryChip, CategoryIcon } from "@/features/catalog/components/category-chip";
import { ImageCreditBadge } from "@/features/catalog/components/image-credit";
import { ObjectArt } from "@/features/catalog/components/object-art";
import { StatusPill, magnitudeShort } from "@/features/catalog/components/object-card";
import type { CatalogImageCredit } from "@/features/catalog/types";
import type { CatalogObjectStatus } from "@/features/catalog/status";
import { QuizFlow } from "@/features/quiz/components/quiz-flow";
import { compassDirection, formatAltitude, formatAzimuth } from "@/lib/astronomy/coordinates";
import type { PracticalVisibility } from "@/lib/astronomy/types";
import { cn } from "@/lib/class-names";
import type { SkyMarker } from "../compute";
import { practicalTone } from "./visible-now-list";

/**
 * Selected-object panel (desktop right side panel ≥1024 px, bottom sheet below that).
 * Shows calculated live position, astronomical above/below-horizon state, and a separate,
 * explained practical-visibility estimate, then the catalog/challenge actions.
 */
export function SelectedObjectPanel({
  marker,
  practical,
  status,
  signedIn,
  level,
  credit,
  onClose,
}: {
  marker: SkyMarker;
  practical: PracticalVisibility;
  status: CatalogObjectStatus;
  signedIn: boolean;
  level: number;
  credit?: CatalogImageCredit;
  onClose: () => void;
}) {
  const { object, horizontal, aboveHorizon } = marker;
  const locked = status === "locked";
  const isBlackHole = object.kind === "black-hole";
  const altText = formatAltitude(horizontal.altitude);
  const azText = `${formatAzimuth(horizontal.azimuth)} ${compassDirection(horizontal.azimuth)}`;

  return (
    <aside
      aria-label={`Selected object: ${object.name}`}
      data-testid="selected-object-panel"
      data-object-id={object.id}
      className={cn(
        "absolute inset-x-0 bottom-14 z-30 max-h-[64%] overflow-y-auto rounded-t-2xl border border-cyan/30 bg-[#082230]/96 backdrop-blur-md",
        "md:bottom-0",
        "lg:inset-x-auto lg:bottom-4 lg:right-4 lg:top-[4.6rem] lg:max-h-none lg:w-[380px] lg:rounded-2xl",
      )}
    >
      <div className="relative aspect-[16/8] w-full overflow-hidden bg-deep">
        <ObjectArt
          src={object.image.src}
          alt={object.image.alt}
          sizes="(min-width: 1024px) 380px, 100vw"
          className={cn(locked && "grayscale contrast-110 opacity-45")}
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-abyss via-abyss/20 to-transparent"
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close object details"
          data-testid="selected-object-close"
          className="absolute right-3 top-3 inline-flex size-11 items-center justify-center rounded-full bg-void/70 text-ink backdrop-blur-md transition-colors hover:bg-void focus-visible:outline-2 focus-visible:outline-cyan"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
        {credit && (
          <ImageCreditBadge
            credit={credit.credit}
            license={credit.license}
            className="absolute bottom-2 left-3 max-w-[70%]"
          />
        )}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <header>
          <div className="flex flex-wrap items-center gap-2">
            <CategoryChip category={object.category} size="sm" />
            <StatusPill status={status} />
            {locked && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                <Lock className="size-3" aria-hidden="true" /> Unlocks at Level {object.requiredLevel}
              </span>
            )}
          </div>
          <h2
            className="mt-2 flex items-center gap-2 font-display text-2xl font-medium tracking-[-0.015em] text-ink"
            data-testid="selected-object-name"
          >
            <CategoryIcon category={object.category} className="size-5" />
            <span>{object.name}</span>
          </h2>
          <p className="mt-1 text-sm leading-6 text-ink-2">{object.tagline}</p>
        </header>

        {isBlackHole && (
          <p
            className="rounded-xl bg-starlight/10 px-3 py-2.5 text-xs leading-5 text-warning"
            data-testid="black-hole-note"
          >
            Not visually observable — marker shows the position of its host region/galaxy.
          </p>
        )}

        <dl className="grid grid-cols-2 gap-4 py-3 text-xs">
          <div>
            <dt className="text-xs text-muted">Magnitude</dt>
            <dd className="mt-0.5 font-mono text-sm font-medium tabular-nums text-ink">
              {object.magnitude != null ? magnitudeShort(object) : "Varies"}
            </dd>
            {object.magnitude == null && object.magnitudeNote && (
              <dd className="mt-0.5 text-[11px] leading-4 text-muted">{object.magnitudeNote}</dd>
            )}
          </div>
          <div>
            <dt className="text-xs text-muted">Distance</dt>
            <dd className="mt-0.5 text-sm font-medium leading-5 text-ink">{object.distanceText}</dd>
          </div>
        </dl>

        {/* Live position */}
        <section className="space-y-2.5 pb-4" aria-labelledby="sky-live-position">
          <div className="flex items-center justify-between gap-2">
            <h3 id="sky-live-position" className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Compass className="size-4 text-cyan" aria-hidden="true" /> Position now
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-3 font-mono text-xs" data-testid="selected-live-position">
            <div>
              <p className="font-sans text-xs text-muted">Altitude</p>
              <p className="mt-0.5 text-sm tabular-nums text-ink" data-testid="selected-altitude">
                {altText}
              </p>
            </div>
            <div>
              <p className="font-sans text-xs text-muted">Azimuth</p>
              <p className="mt-0.5 text-sm tabular-nums text-ink" data-testid="selected-azimuth">
                {azText}
              </p>
            </div>
          </div>
          <p className="text-xs leading-5 text-ink-2" data-testid="selected-astronomical-status">
            <span className="font-medium text-ink">Above horizon (calculated): </span>
            {aboveHorizon
              ? `Yes — ${altText} above the geometric horizon.`
              : `No — ${altText} below the horizon (the ground hides it in the canvas).`}
          </p>
        </section>

        {/* Practical visibility */}
        <section
          className="space-y-2.5 pb-4"
          aria-labelledby="sky-practical-visibility"
          data-testid="selected-practical"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="sky-practical-visibility" className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Eye className="size-4 text-starlight" aria-hidden="true" />{" "}
              {practical.status === "below_horizon" ||
              practical.status === "not_practical" ||
              practical.status === "not_visually_observable" ||
              practical.status === "daylight"
                ? "Not visible"
                : "Visible"}
            </h3>
            <VisibilityBadge tone={practicalTone(practical.status)}>{practical.label}</VisibilityBadge>
          </div>
          <p className="mt-2 text-xs leading-5 text-ink-2" data-testid="selected-practical-summary">
            {practical.summary}
          </p>
        </section>

        <div className="grid gap-2">
          {locked ? (
            <>
              <div
                className="flex items-start gap-2.5 rounded-xl border border-cyan/25 bg-[#0b2a3d]/70 px-3.5 py-3 text-sm leading-6 text-ink-2"
                data-testid="selected-locked-notice"
              >
                <Lock className="mt-1 size-4 shrink-0 text-muted" aria-hidden="true" />
                <span>
                  <span className="font-medium text-ink">Unlocks at Level {object.requiredLevel}.</span> You are Level{" "}
                  {level}. Pass available challenges in the catalog to earn XP and level up.
                </span>
              </div>
              <Button asChild variant="secondary" className="w-full">
                <Link href={`/catalog/${object.id}`} data-testid="selected-open-details">
                  Open full details <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </>
          ) : (
            <>
              <QuizFlow
                objectId={object.id}
                objectName={object.name}
                signedIn={signedIn}
                status={status}
                nextPath="/sky"
                triggerVariant="primary"
                triggerClassName="w-full"
                triggerLabel={status === "unlocked" ? "Review quiz" : "Take challenge"}
              />
              <Button asChild variant="secondary" className="w-full">
                <Link
                  href={
                    signedIn ? `/catalog/${object.id}` : `/login?next=${encodeURIComponent(`/catalog/${object.id}`)}`
                  }
                  data-testid="selected-open-details"
                >
                  <Telescope className="size-4" aria-hidden="true" />{" "}
                  {signedIn ? "Open full details" : "Sign in for full details"}
                </Link>
              </Button>
            </>
          )}
          {!signedIn && !locked && (
            <p className="text-center text-xs leading-5 text-muted">
              <Info className="mr-1 inline size-3.5 text-cyan" aria-hidden="true" />
              Browsing the sky is free. Sign in to take challenges and save progress.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
