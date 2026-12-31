"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarPlus,
  CalendarX2,
  Camera,
  Clock,
  Compass,
  Info,
  MapPin,
  ShieldAlert,
  Telescope,
  TriangleAlert,
} from "lucide-react";
import { EmptyState, ErrorState } from "@/components/data/empty-state";
import { ProvenanceTag } from "@/components/data/provenance-tag";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LocationPill } from "@/features/location/location-pill";
import { useLocation } from "@/features/location/location-provider";
import type { AppLocation } from "@/features/location/types";
import { getEventReferencePhoto } from "../reference-photos";
import { buildEventIcsHref, ICS_LEAD_OPTIONS, reminderLabel } from "../snapshot";
import { EVENT_CATEGORY_META, type SkyEvent } from "@/lib/events/types";
import { EventVisibilityPanel } from "./event-visibility-panel";
import { SaveEventButton } from "./save-event-button";
import { eventDateBadge, eventKeyYear, eventTimeLabel } from "../format";
import { useEventsWindow } from "../use-events-window";

const CATEGORY_TEXT_STYLE: Record<string, string> = {
  "meteor-shower": "text-cyan",
  "lunar-eclipse": "text-starlight",
  "solar-eclipse": "text-warning",
  conjunction: "text-primary",
  opposition: "text-cyan",
  other: "text-success",
};

/**
 * Event detail: loads the computed event for the key's year from `/api/events` for the
 * visitor's location, then shows local times, location-specific visibility, what to expect,
 * equipment, solar safety, ICS download and save/reminder controls.
 */
export function EventDetail({
  eventKey,
  initialSavedKeys,
  defaultLeadMinutes,
  signedIn,
}: {
  eventKey: string;
  initialSavedKeys: string[];
  defaultLeadMinutes: number;
  signedIn: boolean;
}) {
  const { location, hydrated } = useLocation();
  const [saved, setSaved] = React.useState<Set<string>>(() => new Set(initialSavedKeys));
  const [lead, setLead] = React.useState<number>(
    ICS_LEAD_OPTIONS.some((o) => o.value === defaultLeadMinutes) ? defaultLeadMinutes : 60,
  );

  const year = eventKeyYear(eventKey);
  const from = year ? `${year}-01-01` : "2000-01-01";
  const to = year ? `${year + 1}-01-01` : "2001-01-01";
  const loc = hydrated
    ? {
        label: location.label,
        latitude: location.latitude,
        longitude: location.longitude,
        timezone: location.timezone,
        bortleEstimate: location.bortleEstimate,
      }
    : null;
  const { data, loading, error, retry } = useEventsWindow(loc, from, to);

  React.useEffect(() => {
    setSaved(new Set(initialSavedKeys));
  }, [initialSavedKeys]);

  const event: SkyEvent | null = data?.events.find((item) => item.key === eventKey) ?? null;

  if (!hydrated || (loading && !data)) return <EventDetailSkeleton />;
  if (error && !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ErrorState title="This event could not be loaded" message={error} onRetry={retry} />
      </div>
    );
  }
  if (!year || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <EmptyState
          icon={CalendarX2}
          title="Event not found"
          description="We couldn't find this event. It may fall outside the years the app can compute (1900–2100) or the link may be mistyped."
          action={
            <Button asChild variant="secondary">
              <Link href="/events">Browse all events</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const meta = EVENT_CATEGORY_META[event.category];
  const badge = eventDateBadge(event, location.timezone);
  const referencePhoto = getEventReferencePhoto(event.key, event.category);
  const isSolar = event.category === "solar-eclipse";
  const isCurated = event.category === "meteor-shower";
  const icsHref = buildEventIcsHref(
    event.key,
    location as Pick<AppLocation, "label" | "latitude" | "longitude" | "timezone">,
    lead,
  );
  const savedNow = saved.has(event.key);
  // eslint-disable-next-line react-hooks/purity -- view time is compared against the live clock on render
  const isPast = new Date(event.visibility.bestTimeUtc ?? event.peakUtc).getTime() < Date.now();

  return (
    <div className="flex-1 pb-28 md:pb-20">
      <div className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted">
          <Link
            href="/events"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1.5 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> All events
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate px-1 text-ink-2" aria-current="page">
            {event.title}
          </span>
        </nav>

        <header className="star-header-field relative overflow-hidden rounded-2xl">
          {/* Real reference photograph of a previous occurrence */}
          <figure className="relative aspect-[16/9] w-full overflow-hidden bg-void sm:aspect-[21/9]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={referencePhoto.src}
              alt={referencePhoto.alt}
              className="size-full object-cover"
              data-testid="event-reference-photo"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void via-void/35 to-transparent"
            />
            <figcaption className="absolute inset-x-4 bottom-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-void/80 px-2.5 py-0.5 backdrop-blur-sm">
                <Camera className="size-3.5 text-cyan" aria-hidden="true" />
                Reference photograph of a previous occurrence
              </span>
              <a
                href={referencePhoto.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-void/70 px-2.5 py-0.5 text-muted backdrop-blur-sm hover:text-cyan"
              >
                {referencePhoto.credit} · {referencePhoto.license}
              </a>
            </figcaption>
          </figure>

          <div className="p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium" style={{ color: meta.accent }}>
                {meta.label}
              </span>
              {isCurated && <ProvenanceTag kind="curated" label="Curated shower data" />}
              {isPast && <span className="rounded-full bg-void/60 px-2.5 py-0.5 text-xs text-muted">Past event</span>}
            </div>

            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="flex w-16 shrink-0 flex-col items-center pr-4 text-center">
                <span className="font-mono text-xs text-muted">{badge.month}</span>
                <span className="font-sans text-4xl font-semibold tabular-nums leading-none text-ink">{badge.day}</span>
                <span className="mt-1 text-xs text-muted">{badge.weekday}</span>
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
                  {event.title}
                </h1>
                <p className="mt-2 text-base leading-7 text-ink-2">{event.subtitle}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                    <Clock className="size-4 text-cyan" aria-hidden="true" />
                    <span>
                      Best local time:{" "}
                      <span className="text-ink">
                        {event.visibility.bestTimeLocal ?? eventTimeLabel(event, location.timezone)}
                      </span>
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                    <MapPin className="size-4 text-cyan" aria-hidden="true" />
                    {location.label} · {location.timezone}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-2xl bg-void/50 px-4 py-3 text-sm leading-6 text-ink-2">
              <p className="text-xs leading-5 text-ink-2">{referencePhoto.caption}</p>
              <p className={`mt-2 ${CATEGORY_TEXT_STYLE[event.category]}`}>
                <span className="font-medium text-ink">Source: </span>
                {event.source.label} · <span className="text-xs">{event.source.confidence} confidence</span>
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">{event.source.note}</p>
            </div>
          </div>
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="min-w-0 space-y-5">
            <EventVisibilityPanel event={event} location={location} />

            <section className="surface-card rounded-2xl p-5 sm:p-6" aria-labelledby="expect-heading">
              <h2 id="expect-heading" className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
                <Info className="size-6 shrink-0 text-cyan sm:size-7" aria-hidden="true" /> What to expect
              </h2>
              <p className="mt-3 text-[15px] leading-7 text-ink-2">{event.description}</p>
              {event.details.length > 0 && (
                <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {event.details.map((detail) => (
                    <div key={detail.label} className="pb-2.5">
                      <dt className="text-xs font-medium text-muted">{detail.label}</dt>
                      <dd className="mt-1 text-sm font-medium leading-6 text-ink">{detail.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>

            <section className="surface-card rounded-2xl p-5 sm:p-6" aria-labelledby="equipment-heading">
              <h2
                id="equipment-heading"
                className="flex items-center gap-2 font-display text-xl font-semibold text-ink"
              >
                <Telescope className="size-6 shrink-0 text-cyan sm:size-7" aria-hidden="true" /> Equipment &amp; safety
              </h2>
              <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-abyss/40 px-3.5 py-3 text-sm leading-6 text-ink-2">
                <Compass className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden="true" />
                <span>
                  <span className="font-medium text-ink">What to bring: </span>
                  {event.equipment}
                </span>
              </div>
              {(isSolar || event.safetyNote) && (
                <div
                  role="note"
                  data-testid="event-safety-note"
                  className={
                    isSolar
                      ? "mt-3 flex items-start gap-2.5 rounded-xl bg-warning/10 px-3.5 py-3 text-sm leading-6 text-warning"
                      : "mt-3 flex items-start gap-2.5 rounded-xl  bg-abyss/50 px-3.5 py-3 text-sm leading-6 text-ink-2"
                  }
                >
                  {isSolar ? (
                    <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden="true" />
                  )}
                  <span>
                    <span className="font-medium text-ink">Solar safety: </span>
                    {event.safetyNote ??
                      "Never look at the Sun without certified solar filters — eclipse glasses, a solar filter for binoculars or telescopes. Never use ordinary sunglasses."}
                  </span>
                </div>
              )}
            </section>

            <section
              className="rounded-2xl bg-abyss/40 px-4 py-3.5 text-xs leading-5 text-muted"
              aria-label="Method and attribution"
            >
              <p>
                <span className="font-medium text-ink-2">How this is computed: </span>
                Eclipses, conjunctions, oppositions and season markers come from Astronomy Engine. Meteor shower peak
                parameters are curated from the International Meteor Organization and placed on the Sun&apos;s longitude
                by calculation. Visibility uses your coordinates and self-reported Bortle estimate when set; weather is
                not included.
              </p>
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24" aria-label="Save event and calendar actions">
            <div className="surface-card rounded-2xl p-5">
              <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">Save &amp; add to calendar</h2>
              <p className="mt-1.5 text-sm leading-6 text-ink-2">
                Download this event for your calendar with a local-time alarm, or save it to your observatory for{" "}
                {location.label}.
              </p>

              <div className="mt-4 space-y-2">
                <LabelHtmlFor id="event-lead-select">Reminder lead time</LabelHtmlFor>
                <select
                  id="event-lead-select"
                  value={lead}
                  onChange={(selectEvent) => setLead(Number(selectEvent.target.value))}
                  data-testid="event-lead-select"
                  className="field-input appearance-none bg-abyss/70 pr-9"
                >
                  {ICS_LEAD_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs leading-5 text-muted">
                  {lead === 0
                    ? "No alarm will be added to the calendar file."
                    : `Calendar alarm: ${reminderLabel(lead).replace("before", "before the best viewing time")}.`}{" "}
                  {signedIn
                    ? "Your saved event uses the same lead time."
                    : "Sign in to save the event with a reminder."}
                </p>
              </div>

              <div className="mt-4 grid gap-2">
                <Button asChild variant="primary" data-testid="event-ics-download">
                  <a href={icsHref} download>
                    <CalendarPlus className="size-4" aria-hidden="true" /> Add to calendar (.ics)
                  </a>
                </Button>
                <SaveEventButton
                  event={event}
                  location={location}
                  saved={savedNow}
                  signedIn={signedIn}
                  reminderLeadMinutes={lead}
                  nextPath={`/events/${event.key}`}
                  onSavedChange={(key, isSaved) => {
                    setSaved((prev) => {
                      const next = new Set(prev);
                      if (isSaved) next.add(key);
                      else next.delete(key);
                      return next;
                    });
                  }}
                  className="w-full"
                />
              </div>
              {!signedIn && (
                <p className="mt-3 text-center text-xs leading-5 text-muted">
                  Browsing events stays free.{" "}
                  <Link
                    href={`/register?next=${encodeURIComponent(`/events/${event.key}`)}`}
                    className="font-medium text-cyan underline-offset-2 hover:underline"
                  >
                    Create an account
                  </Link>{" "}
                  to save events and get the Night Planner badge.
                </p>
              )}
            </div>

            <div className="surface-card rounded-2xl p-5">
              <div className="mt-2 flex items-center gap-2">
                <MapPin className="size-4 shrink-0 text-cyan" aria-hidden="true" />
                <span className="min-w-0 truncate text-sm font-medium text-ink">{location.label}</span>
              </div>
              <p className="mt-1 font-mono text-xs text-muted">
                {Math.abs(location.latitude).toFixed(2)}°{location.latitude >= 0 ? "N" : "S"}{" "}
                {Math.abs(location.longitude).toFixed(2)}°{location.longitude >= 0 ? "E" : "W"} · {location.timezone}
              </p>
              <p className="mt-2 text-xs leading-5 text-muted">
                Visibility, local times and the calendar file are all recalculated for this place.
              </p>
              <div className="mt-3">
                <LocationPill variant="plain" dialogTab="search" />
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile sticky action bar (sits above the bottom tab bar). */}
      <div className="fixed inset-x-0 bottom-14 z-30 flex gap-2 bg-void/95 p-3 md:hidden">
        <Button asChild variant="primary" className="flex-1">
          <a href={icsHref} download aria-label={`Add ${event.title} to your calendar`}>
            <CalendarPlus className="size-4" aria-hidden="true" /> Add to calendar
          </a>
        </Button>
        <SaveEventButton
          event={event}
          location={location}
          saved={savedNow}
          signedIn={signedIn}
          reminderLeadMinutes={lead}
          nextPath={`/events/${event.key}`}
          onSavedChange={(key, isSaved) => {
            setSaved((prev) => {
              const next = new Set(prev);
              if (isSaved) next.add(key);
              else next.delete(key);
              return next;
            });
          }}
          className="flex-1"
        />
      </div>
    </div>
  );
}

function LabelHtmlFor({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <label htmlFor={id} className="block text-sm font-medium text-ink">
      {children}
    </label>
  );
}

function EventDetailSkeleton() {
  return (
    <div
      className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="Loading event details"
    >
      <Skeleton className="h-5 w-32" />
      <Skeleton className="mt-5 h-56 w-full rounded-3xl" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    </div>
  );
}
