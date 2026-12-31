import type { AppLocation } from "@/features/location/types";
import type { SavedEventSnapshot, SkyEvent } from "@/lib/events/types";

/**
 * Build the display snapshot persisted with a saved event, so the observatory can list saved
 * events without recomputing astronomy. `url` is a relative app path.
 */
export function buildEventSnapshot(
  event: SkyEvent,
  location: Pick<AppLocation, "label" | "timezone">,
): SavedEventSnapshot {
  return {
    key: event.key,
    title: event.title,
    category: event.category,
    subtitle: event.subtitle,
    peakUtc: event.peakUtc,
    peakIsApprox: event.peakIsApprox,
    visibilityStatus: event.visibility.status,
    visibilityLabel: event.visibility.label,
    bestTimeLocal: event.visibility.bestTimeLocal,
    locationLabel: location.label,
    timezone: location.timezone,
    url: `/events/${event.key}`,
  };
}

/** Build the query string for an event's ICS download for a specific location and reminder. */
export function buildEventIcsHref(
  eventKey: string,
  location: Pick<AppLocation, "label" | "latitude" | "longitude" | "timezone">,
  leadMinutes: number,
): string {
  const params = new URLSearchParams({
    lat: String(location.latitude),
    lng: String(location.longitude),
    tz: location.timezone,
    label: location.label,
    lead: String(Math.max(0, Math.round(leadMinutes))),
  });
  return `/api/events/${encodeURIComponent(eventKey)}/calendar.ics?${params.toString()}`;
}

/** Reminder lead-time presets shared by event details and observatory settings. */
export const REMINDER_LEAD_OPTIONS: { value: number; label: string }[] = [
  { value: 15, label: "15 minutes before" },
  { value: 30, label: "30 minutes before" },
  { value: 60, label: "1 hour before" },
  { value: 180, label: "3 hours before" },
  { value: 1440, label: "1 day before" },
  { value: 10080, label: "1 week before" },
];

/** ICS alarm lead times, including "no alarm". */
export const ICS_LEAD_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "No calendar alarm" },
  ...REMINDER_LEAD_OPTIONS,
];

export function reminderLabel(minutes: number): string {
  const match = REMINDER_LEAD_OPTIONS.find((option) => option.value === minutes);
  return match?.label ?? `${minutes} minutes before`;
}

/** Reminder instant for an event and lead time, or null when no alarm is requested. */
export function reminderInstant(event: Pick<SkyEvent, "peakUtc" | "visibility">, leadMinutes: number): string | null {
  if (leadMinutes <= 0) return null;
  const best = event.visibility.bestTimeUtc ?? event.peakUtc;
  return new Date(new Date(best).getTime() - leadMinutes * 60_000).toISOString();
}
