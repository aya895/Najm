"use client";

import * as React from "react";
import { CalendarX2, Info, Loader2, MapPin } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/data/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LocationPill } from "@/features/location/location-pill";
import { useLocation } from "@/features/location/location-provider";
import { addDaysISO, localParts } from "@/lib/astronomy/time";
import { EVENT_CATEGORY_META, type EventCategory, type SkyEvent } from "@/lib/events/types";
import { EventCard } from "./event-card";
import { countEventsByCategory, EventsFilterBar, type CategoryFilter } from "./events-filter-bar";
import { eventLocalDate, shiftMonth } from "../format";
import { MonthCalendar } from "./month-calendar";
import { useEventsWindow } from "../use-events-window";

type SavedChangeHandler = (eventKey: string, saved: boolean) => void;

function effectiveTime(event: SkyEvent): number {
  return new Date(event.visibility.bestTimeUtc ?? event.peakUtc).getTime();
}

function isSameEvent(a: SkyEvent, b: SkyEvent): boolean {
  return a.key === b.key;
}

/**
 * Events explorer: upcoming highlights (next 180 days) plus a browsable monthly calendar, both
 * filtered by category and (for signed-in visitors) saved state. Everything is computed by
 * `/api/events` for the visitor's current location; local times follow that location's zone.
 */
export function EventsExplorer({
  initialSavedKeys,
  reminderLeadMinutes,
  signedIn,
}: {
  initialSavedKeys: string[];
  reminderLeadMinutes: number;
  signedIn: boolean;
}) {
  const { location, hydrated } = useLocation();
  const [saved, setSaved] = React.useState<Set<string>>(() => new Set(initialSavedKeys));
  const [category, setCategory] = React.useState<CategoryFilter>("all");
  const [savedOnly, setSavedOnly] = React.useState(false);
  const [showAll, setShowAll] = React.useState(false);
  const [selectedDate, setSelectedDate] = React.useState<string>("");
  const [month, setMonth] = React.useState<{ year: number; month: number } | null>(null);

  React.useEffect(() => {
    setSaved(new Set(initialSavedKeys));
  }, [initialSavedKeys]);

  const tz = location.timezone;
  const todayParts = React.useMemo(() => localParts(new Date(), tz), [tz]);
  const today = todayParts.dateISO || `${todayParts.year}-01-01`;
  const todayMonth = Number(today.slice(5, 7)) || 1;

  // Reset the calendar to"today" whenever the effective time zone changes.
  const [lastTz, setLastTz] = React.useState(tz);
  if (lastTz !== tz) {
    setLastTz(tz);
    setMonth(null);
    setSelectedDate("");
  }
  const viewMonth = month ?? { year: todayParts.year, month: todayMonth };
  const activeDate = selectedDate || today;

  const upcomingFrom = React.useMemo(() => addDaysISO(today, -1), [today]);
  const upcomingTo = React.useMemo(() => addDaysISO(today, 183), [today]);
  const monthAnchor = `${viewMonth.year}-${String(viewMonth.month).padStart(2, "0")}-01`;
  const monthFrom = addDaysISO(monthAnchor, -2);
  const monthTo = addDaysISO(addDaysISO(monthAnchor, 33), 2);

  const loc = hydrated
    ? {
        label: location.label,
        latitude: location.latitude,
        longitude: location.longitude,
        timezone: location.timezone,
        bortleEstimate: location.bortleEstimate,
      }
    : null;
  const upcoming = useEventsWindow(loc, upcomingFrom, upcomingTo);
  const monthly = useEventsWindow(loc, monthFrom, monthTo);

  const onSavedChange = React.useCallback<SavedChangeHandler>((eventKey, isSaved) => {
    setSaved((prev) => {
      const next = new Set(prev);
      if (isSaved) next.add(eventKey);
      else next.delete(eventKey);
      return next;
    });
  }, []);

  const allEvents = React.useMemo(() => {
    const merged: SkyEvent[] = [];
    for (const event of [...(monthly.data?.events ?? []), ...(upcoming.data?.events ?? [])]) {
      if (!merged.some((existing) => isSameEvent(existing, event))) merged.push(event);
    }
    return merged.sort((a, b) => effectiveTime(a) - effectiveTime(b));
  }, [monthly.data, upcoming.data]);

  const paginate = React.useCallback(() => setShowAll((v) => !v), []);

  if (!hydrated) {
    return <EventsSkeleton />;
  }

  const firstLoad = (upcoming.loading && !upcoming.data) || (monthly.loading && !monthly.data);
  const fatalError = upcoming.error && monthly.error && !upcoming.data && !monthly.data;

  if (firstLoad && !fatalError) return <EventsSkeleton />;
  if (fatalError) {
    return (
      <ErrorState
        title="Celestial events could not be loaded"
        message={upcoming.error ?? monthly.error ?? "Please try again."}
        onRetry={() => {
          upcoming.retry();
          monthly.retry();
        }}
      />
    );
  }

  const savedFiltered = savedOnly ? allEvents.filter((event) => saved.has(event.key)) : allEvents;
  const counts = countEventsByCategory(savedFiltered);
  const filtered = category === "all" ? savedFiltered : savedFiltered.filter((event) => event.category === category);

  const upcomingCutoff = new Date(`${upcomingTo}T23:59:59Z`).getTime() + 86_400_000;
  const isUpcoming = (event: SkyEvent) => eventLocalDate(event, tz) >= today && effectiveTime(event) <= upcomingCutoff;
  const upcomingFiltered = filtered.filter(isUpcoming);
  const shownUpcoming = showAll ? upcomingFiltered : upcomingFiltered.slice(0, 8);
  const refreshing = upcoming.loading || monthly.loading;

  const renderCard = (event: SkyEvent, compactDate = false) => (
    <EventCard
      key={event.key}
      event={event}
      location={location}
      saved={saved.has(event.key)}
      signedIn={signedIn}
      reminderLeadMinutes={reminderLeadMinutes}
      nextPath="/events"
      onSavedChange={onSavedChange}
      className={compactDate ? "bg-void/40" : undefined}
    />
  );

  const clearFilters = () => {
    setCategory("all");
    setSavedOnly(false);
  };

  return (
    <div className="space-y-6" data-testid="events-explorer">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-2">
            <MapPin className="size-4 shrink-0 text-cyan" aria-hidden="true" />
            <span>
              Events for{" "}
              <span className="font-medium text-ink" data-testid="events-location-label">
                {location.label}
              </span>
            </span>
            <span className="font-mono text-xs text-muted">· {location.timezone}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {refreshing && <Loader2 className="size-4 animate-spin text-muted" aria-label="Updating events" />}
          <LocationPill
            variant="hud"
            dialogTab="search"
            className="border border-cream shadow-[0_0_16px_-6px_rgba(196,179,102,0.65)] hover:border-cream-soft"
          />
        </div>
      </div>

      <EventsFilterBar
        value={category}
        onChange={(next) => {
          setCategory(next);
          setShowAll(false);
        }}
        counts={counts}
        total={filtered.length}
        savedOnly={savedOnly}
        onSavedOnlyChange={(next) => {
          setSavedOnly(next);
          setShowAll(false);
        }}
        savedCount={allEvents.filter((event) => saved.has(event.key)).length}
        signedIn={signedIn}
      />

      {(upcoming.error || monthly.error) && (
        <ErrorState
          title="Some events could not be refreshed"
          message={upcoming.error ?? monthly.error ?? ""}
          onRetry={() => {
            if (upcoming.error) upcoming.retry();
            if (monthly.error) monthly.retry();
          }}
        />
      )}

      {allEvents.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title="No celestial events in this window"
          description="There are no computed highlights for this location in the selected period. Try neighbouring months on the calendar or check back soon."
          action={
            <Button variant="secondary" onClick={() => setMonth(shiftMonth(viewMonth.year, viewMonth.month, 1))}>
              Look at next month
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title={savedOnly ? "No saved events match these filters" : "No events match these filters"}
          description={
            savedOnly
              ? "Save events from the calendar or upcoming list (or clear the filters) to see them here."
              : "Try another category or clear the filters to see every computed event."
          }
          action={
            <Button variant="secondary" onClick={clearFilters} data-testid="events-clear-filters">
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_440px]">
          <section aria-labelledby="upcoming-heading" className="min-w-0" data-testid="upcoming-events">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2
                  id="upcoming-heading"
                  className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em] text-ink"
                >
                  Upcoming events
                </h2>
              </div>
              <p className="text-xs text-muted">Next 6 months · local times</p>
            </div>

            {shownUpcoming.length === 0 ? (
              <p className="mt-4 rounded-2xl px-4 py-6 text-sm leading-6 text-muted">
                No matching events fall in the next six months for {location.label}. Browse the calendar by month for
                further ahead — eclipses and oppositions often need more lead time.
              </p>
            ) : (
              <ul className="mt-4 grid gap-3" data-testid="upcoming-events-list">
                {shownUpcoming.map((event) => (
                  <li key={event.key}>{renderCard(event)}</li>
                ))}
              </ul>
            )}
            {upcomingFiltered.length > 8 && (
              <div className="mt-3 flex justify-center">
                <Button variant="ghost" size="sm" onClick={paginate} data-testid="upcoming-show-all">
                  {showAll ? "Show fewer events" : `Show all ${upcomingFiltered.length} upcoming events`}
                </Button>
              </div>
            )}

            <p className="mt-5 flex items-start gap-2 rounded-2xl bg-abyss/40 px-3.5 py-3 text-xs leading-5 text-muted">
              <Info className="mt-0.5 size-3.5 shrink-0 text-cyan" aria-hidden="true" />
              <span>
                Visibility is calculated for {location.label} and does not include weather. A “visible” badge means the
                event is above the horizon in dark enough skies; check the event page for exact local times, direction
                and practical notes.{" "}
                <span className="text-ink-2">
                  {category === "all"
                    ? "All categories shown."
                    : `${EVENT_CATEGORY_META[category as EventCategory].label} filter active.`}
                </span>
              </span>
            </p>
          </section>

          <div className="min-w-0 space-y-6">
            <MonthCalendar
              year={viewMonth.year}
              month={viewMonth.month}
              timezone={tz}
              events={filtered}
              selectedDate={activeDate}
              todayDate={today}
              onSelectDate={setSelectedDate}
              onMonthChange={(delta) => {
                const next = shiftMonth(viewMonth.year, viewMonth.month, delta);
                setMonth(next);
                setSelectedDate("");
              }}
              renderEvent={(event) => renderCard(event, true)}
              idPrefix="events"
            />
            <p className="text-center text-xs text-muted">
              Calendar months show events computed for {location.label}. Times follow {location.timezone}.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function EventsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading celestial events" data-testid="events-loading">
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-12 w-full rounded-full" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
        <div className="space-y-6">
          <Skeleton className="h-[480px] w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
