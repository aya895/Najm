"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock, Flame, Globe2, MapPin, Moon, Orbit, RefreshCw, Sun } from "lucide-react";
import { VisibilityBadge, visibilityToneForStatus } from "@/components/data/visibility-badge";
import { Reveal } from "@/components/fx/reveal";
import { EventIllustration } from "@/components/illustrations/astronomy-illustration";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LocationPill } from "@/features/location/location-pill";
import { useLocation } from "@/features/location/location-provider";
import { DEFAULT_LOCATION } from "@/features/location/types";
import { addDaysISO, localDateISO } from "@/lib/astronomy/time";
import { EVENT_CATEGORY_META, type EventCategory, type EventsResponse, type SkyEvent } from "@/lib/events/types";
import { eventDateBadge, eventTimeLabel } from "@/features/events/format";
import { eventsApiUrl } from "@/features/events/use-events-window";

const EVENT_ICONS: Record<EventCategory, typeof Moon> = {
  "meteor-shower": Flame,
  "lunar-eclipse": Moon,
  "solar-eclipse": Sun,
  conjunction: Orbit,
  opposition: Globe2,
  other: CalendarDays,
};

function effectiveTime(event: SkyEvent): number {
  return new Date(event.visibility.bestTimeUtc ?? event.peakUtc).getTime();
}

function EventCardBody({
  event,
  timezone,
  localized,
  signedIn,
}: {
  event: SkyEvent;
  timezone: string;
  localized: boolean;
  signedIn: boolean;
}) {
  const meta = EVENT_CATEGORY_META[event.category];
  const badge = eventDateBadge(event, timezone);
  const Icon = EVENT_ICONS[event.category] ?? Orbit;
  const href = signedIn ? `/events/${event.key}` : `/login?next=${encodeURIComponent(`/events/${event.key}`)}`;

  return (
    <article
      className="group flex h-full flex-col overflow-hidden rounded-2xl"
      data-testid="landing-event-card"
      data-event-key={event.key}
    >
      {/* Bespoke astronomy illustration instead of a photograph on landing cards */}
      <div className="relative aspect-[16/9] overflow-hidden bg-void">
        <EventIllustration
          category={event.category}
          className="transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void/85 via-transparent to-transparent"
        />
        <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-void/85 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm"
            style={{ color: meta.accent }}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {meta.label}
          </span>
        </div>
        <div className="absolute bottom-3 left-3.5 flex items-baseline gap-1.5">
          <span className="font-display text-3xl font-bold leading-none tabular-nums text-ink">{badge.day}</span>
          <span className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-cyan">
            {badge.month}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        <h3 className="font-sans text-lg font-semibold leading-6 text-ink">
          <Link
            href={href}
            className="rounded-sm underline-offset-4 transition-colors hover:text-cyan hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
          >
            {event.title}
          </Link>
        </h3>
        <p className="flex items-center gap-1.5 font-sans text-sm font-semibold text-ink-2">
          <Clock className="size-4 shrink-0 text-cyan" aria-hidden="true" />
          <span className="truncate">{eventTimeLabel(event, timezone)}</span>
        </p>
        <p className="line-clamp-2 text-sm leading-6 text-muted">{event.subtitle}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          {localized ? (
            <span className="min-w-0" data-testid="landing-event-visibility">
              <VisibilityBadge tone={visibilityToneForStatus(event.visibility.status)} title={event.visibility.summary}>
                {event.visibility.label}
              </VisibilityBadge>
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1.5 text-xs text-ink-2"
              data-testid="landing-event-set-location"
            >
              <MapPin className="size-3.5 shrink-0 text-warning" aria-hidden="true" /> Set your location to see
              visibility
            </span>
          )}
          <Link
            href={href}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg text-sm font-medium text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
          >
            {signedIn ? "Details" : "Sign in"} <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function UpcomingEvents({ globalEvents, signedIn = false }: { globalEvents: SkyEvent[]; signedIn?: boolean }) {
  const { location: providerLocation, hydrated, hasUserLocation } = useLocation();
  const [data, setData] = React.useState<EventsResponse | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [nonce, setNonce] = React.useState(0);

  // Guests always see the London default; signed-in visitors get their saved location.
  const location = signedIn ? providerLocation : DEFAULT_LOCATION;
  const localized = signedIn ? hydrated && hasUserLocation : true;
  const today = localDateISO(new Date(), location.timezone);
  const url = React.useMemo(
    () =>
      localized
        ? eventsApiUrl(
            {
              label: location.label,
              latitude: location.latitude,
              longitude: location.longitude,
              timezone: location.timezone,
              bortleEstimate: location.bortleEstimate,
            },
            addDaysISO(today, -1),
            addDaysISO(today, 120),
          )
        : null,
    [
      localized,
      location.label,
      location.latitude,
      location.longitude,
      location.timezone,
      location.bortleEstimate,
      today,
    ],
  );

  React.useEffect(() => {
    if (!url) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const res = await fetch(url, { signal: controller.signal });
        let body: (EventsResponse & { error?: string }) | null = null;
        try {
          body = (await res.json()) as EventsResponse & { error?: string };
        } catch {
          throw new Error("Events could not be loaded.");
        }
        if (!res.ok || !body || !Array.isArray(body.events)) throw new Error(body?.error ?? "Events could not be loaded.");
        setData(body);
        setLoading(false);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Events could not be loaded.");
        setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [url, nonce]);

  // eslint-disable-next-line react-hooks/purity
  const now = Date.now() - 6 * 3600_000;
  const localizedEvents = React.useMemo(
    () =>
      (data?.events ?? [])
        .filter((event) => effectiveTime(event) >= now)
        .sort((a, b) => effectiveTime(a) - effectiveTime(b))
        .slice(0, 3),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data],
  );
  const showLocalized = localized && localizedEvents.length > 0;
  const displayLocalized = showLocalized || !signedIn;
  const events = showLocalized ? localizedEvents : globalEvents;
  const tz = showLocalized ? location.timezone : DEFAULT_LOCATION.timezone;

  return (
    <section aria-labelledby="upcoming-heading" data-testid="landing-upcoming">
      <Reveal className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="upcoming-heading"
            className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[2.35rem]"
          >
            Coming up in the sky
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!signedIn ? (
            <LocationPill
              variant="hud"
              locked
              label="London (default location)"
              lockedHint="Sign in to see events for another city"
            />
          ) : showLocalized ? (
            <LocationPill variant="hud" dialogTab="search" />
          ) : (
            <LocationPill variant="hud" label="Set your location" dialogTab="gps" />
          )}
          <Button asChild variant="ghost" size="sm">
            <Link href="/events">
              All events <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Reveal>

      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        {!signedIn
          ? "London's next three sky highlights in local time (Europe/London). Sign in to see events for another city."
          : showLocalized
            ? `Your next three sky highlights calculated for ${location.label} in local time (${location.timezone}).`
            : "Three upcoming cosmic highlights for London until you choose a city."}
      </p>

      {localized && loading && !data ? (
        <div
          className="mt-5 grid gap-5 md:grid-cols-3"
          aria-busy="true"
          aria-label="Loading upcoming events for your location"
        >
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-80 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          {localized && error && (
            <p
              role="alert"
              className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-warning/10 px-3.5 py-2.5 text-xs leading-5 text-warning"
            >
              Localized events could not be loaded right now ({error}).{" "}
              {signedIn ? "Showing global times instead." : "Showing London times instead."}
              <Button variant="ghost" size="sm" onClick={() => setNonce((n) => n + 1)}>
                <RefreshCw className="size-3.5" aria-hidden="true" /> Retry
              </Button>
            </p>
          )}
          <ul className="mt-6 grid list-none gap-5 md:grid-cols-3" data-testid="landing-events-list">
            {events.map((event, idx) => (
              <Reveal
                key={event.key}
                as="li"
                delay={idx * 0.08}
                className="surface-card surface-card-interactive cream-edge overflow-hidden rounded-2xl"
              >
                <EventCardBody event={event} timezone={tz} localized={displayLocalized} signedIn={signedIn} />
              </Reveal>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
