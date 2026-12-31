import type { AppLocation } from "@/features/location/types";
import { VisibilityBadge, visibilityToneForStatus } from "@/components/data/visibility-badge";
import { formatAltitude } from "@/lib/astronomy/coordinates";
import { formatLocalDateTime } from "@/lib/astronomy/time";
import type { SkyEvent } from "@/lib/events/types";

/**
 * Location-specific visibility panel for an event detail page: status badge, summary, the
 *"why" reasons (including"not visible from X because…"), best window, direction, altitude,
 * Sun altitude and Moon interference.
 */
export function EventVisibilityPanel({
  event,
  location,
}: {
  event: SkyEvent;
  location: Pick<AppLocation, "label" | "timezone">;
}) {
  const v = event.visibility;
  const tz = location.timezone;
  const tone = visibilityToneForStatus(v.status);
  const rows: { label: string; value: string }[] = [];
  if (v.maxAltitudeDeg != null) rows.push({ label: "Maximum altitude", value: formatAltitude(v.maxAltitudeDeg) });
  if (v.bestDirection) rows.push({ label: "Best direction", value: v.bestDirection });
  if (v.bestTimeLocal) rows.push({ label: "Best time to look", value: v.bestTimeLocal });
  if (v.windowStartLocal && v.windowEndLocal) {
    rows.push({ label: "Viewing window", value: `${v.windowStartLocal} → ${v.windowEndLocal}` });
  }
  if (v.sunAltitudeAtBestDeg != null) {
    rows.push({ label: "Sun altitude at best time", value: formatAltitude(v.sunAltitudeAtBestDeg) });
  }
  if (v.moonIlluminationPercent != null) {
    const moonAlt =
      v.moonAltitudeAtBestDeg != null ? ` · Moon altitude ${formatAltitude(v.moonAltitudeAtBestDeg)}` : "";
    rows.push({ label: "Moon at best time", value: `${Math.round(v.moonIlluminationPercent)}% illuminated${moonAlt}` });
  }

  const headline =
    v.status === "not_visible"
      ? `Not visible from ${location.label}`
      : v.status === "global"
        ? "Visible worldwide at the right local time"
        : v.status === "partial"
          ? `Partly visible from ${location.label}`
          : `Visible from ${location.label}`;

  return (
    <section
      className="surface-card rounded-2xl p-5 sm:p-6"
      aria-labelledby="event-visibility-heading"
      data-testid="event-visibility"
      data-status={v.status}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <VisibilityBadge tone={tone}>{v.label}</VisibilityBadge>
      </div>
      <h2
        id="event-visibility-heading"
        className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-ink"
      >
        {headline}
      </h2>
      <p className="mt-2 text-sm leading-6 text-ink-2" data-testid="event-visibility-summary">
        {v.summary}
      </p>

      {v.reasons.length > 0 && (
        <ul
          className="mt-4 list-disc space-y-1.5 pl-5 text-sm leading-6 text-ink-2"
          data-testid="event-visibility-reasons"
        >
          {v.reasons.map((reason, index) => (
            <li key={index}>{reason}</li>
          ))}
        </ul>
      )}

      {rows.length > 0 && (
        <dl className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {rows.map((row) => (
            <div key={row.label} className="pb-2.5">
              <dt className="text-xs font-medium text-muted">{row.label}</dt>
              <dd className="mt-1 text-sm font-medium leading-6 tabular-nums text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-4 rounded-xl bg-abyss/40 px-3.5 py-3 text-xs leading-5 text-muted">
        <p>
          <span className="font-medium text-ink-2">Practical note: </span>
          {v.practicalNote}
        </p>
        {(event.activityStartUtc || event.activityEndUtc) && (
          <p className="mt-2" data-testid="event-activity-window">
            <span className="font-medium text-ink-2">Activity window (local): </span>
            {event.activityStartUtc ? formatLocalDateTime(event.activityStartUtc, tz) : "—"} →{" "}
            {event.activityEndUtc ? formatLocalDateTime(event.activityEndUtc, tz) : "—"}
          </p>
        )}
        <p className="mt-2">
          Times use {tz} for {location.label}. Visibility is calculated without weather; a forecast may change what you
          actually see.
        </p>
      </div>
    </section>
  );
}
