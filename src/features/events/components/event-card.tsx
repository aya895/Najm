import Link from "next/link";
import { CalendarDays, Clock, Flame, Globe2, Moon, Orbit, Sun, type LucideIcon } from "lucide-react";
import { VisibilityBadge, visibilityToneForStatus } from "@/components/data/visibility-badge";
import { cn } from "@/lib/class-names";
import { EVENT_CATEGORY_META, type EventCategory, type SkyEvent } from "@/lib/events/types";
import type { AppLocation } from "@/features/location/types";
import { eventDateBadge, eventTimeLabel } from "../format";
import { SaveEventButton } from "./save-event-button";

const EVENT_TYPE_ICONS: Record<EventCategory, LucideIcon> = {
  "meteor-shower": Flame,
  "lunar-eclipse": Moon,
  "solar-eclipse": Sun,
  conjunction: Orbit,
  opposition: Globe2,
  other: CalendarDays,
};

/**
 * Redesigned event card prioritizing:
 * - Prominent date number and month
 * - Event name and type
 * - Bold date/time readout
 * - Visibility badge
 * - Distinct relevant astronomy icon on the right side
 * Technical coordinates, longitudes, and measurements stay on the dedicated detail page.
 */
export function EventCard({
  event,
  location,
  saved,
  signedIn,
  reminderLeadMinutes,
  nextPath,
  onSavedChange,
  className,
}: {
  event: SkyEvent;
  location: Pick<AppLocation, "label" | "latitude" | "longitude" | "timezone" | "bortleEstimate">;
  saved: boolean;
  signedIn: boolean;
  reminderLeadMinutes: number;
  nextPath: string;
  onSavedChange?: (eventKey: string, saved: boolean) => void;
  className?: string;
}) {
  const meta = EVENT_CATEGORY_META[event.category];
  const badge = eventDateBadge(event, location.timezone);
  const tone = visibilityToneForStatus(event.visibility.status);
  const TypeIcon = EVENT_TYPE_ICONS[event.category] ?? Orbit;
  const detailsHref = signedIn
    ? `/events/${event.key}`
    : `/login?next=${encodeURIComponent(`/events/${event.key}`)}`;

  return (
    <article
      data-testid="event-card"
      data-event-key={event.key}
      data-category={event.category}
      data-saved={saved ? "true" : "false"}
      className={cn("cream-edge group relative overflow-hidden rounded-2xl bg-surface/70 p-4 sm:p-5", className)}
    >
      <div className="flex items-start gap-4 sm:gap-5">
        {/* Prominent Date Block */}
        <div className="flex w-16 shrink-0 flex-col items-center justify-center py-2.5 text-center sm:w-[4.75rem] sm:py-3">
          <span className="font-display text-xs font-bold uppercase tracking-[0.12em] text-cyan">{badge.month}</span>
          <span className="mt-0.5 font-display text-3xl font-bold leading-none tabular-nums text-ink sm:text-[2.2rem]">
            {badge.day}
          </span>
          <span className="mt-1 text-[11px] font-medium text-muted">{badge.weekday}</span>
        </div>

        {/* Main prioritized info */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold tracking-wide" style={{ color: meta.accent }}>
              {meta.label}
            </span>
            <VisibilityBadge tone={tone} title={`${event.visibility.label}: ${event.visibility.summary}`}>
              {event.visibility.label}
            </VisibilityBadge>
          </div>

          <h3 className="font-display text-xl font-semibold leading-snug tracking-[-0.015em] text-ink sm:text-[1.35rem]">
            <Link
              href={detailsHref}
              className="rounded-sm underline-offset-4 transition-colors hover:text-cyan hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
            >
              {event.title}
            </Link>
          </h3>

          <p className="flex items-center gap-2 font-display text-sm font-bold text-ink-2 sm:text-base">
            <Clock className="size-4 shrink-0 text-cyan" aria-hidden="true" />
            <span>{eventTimeLabel(event, location.timezone)}</span>
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Link
              href={detailsHref}
              className="inline-flex min-h-9 items-center rounded-lg text-sm font-medium text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
            >
              {signedIn ? "View photo & full details" : "Sign in for photo & full details"}
            </Link>
            <SaveEventButton
              event={event}
              location={location}
              saved={saved}
              signedIn={signedIn}
              reminderLeadMinutes={reminderLeadMinutes}
              nextPath={nextPath}
              onSavedChange={onSavedChange}
              compact
            />
          </div>
        </div>

        {/* Distinct relevant astronomy icon on the right side */}
        <div
          aria-hidden="true"
          className="hidden size-14 shrink-0 items-center justify-center self-center rounded-2xl bg-void/65 transition-transform duration-300 group-hover:scale-105 sm:flex"
        >
          <TypeIcon className="size-7" style={{ color: meta.accent }} />
        </div>
      </div>
    </article>
  );
}
