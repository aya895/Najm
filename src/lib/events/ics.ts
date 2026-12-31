import type { SkyEvent } from "./types";

/** Escape text for an iCalendar TEXT property (RFC 5545 §3.3.11). */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/** Fold a content line to at most 75 octets per physical line (RFC 5545 §3.1). */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;
  // First line allows 75 octets; continuation lines start with a space (so 74 octets of content).
  let limit = 75;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (currentBytes + bytes > limit) {
      chunks.push(current);
      current = "";
      currentBytes = 0;
      limit = 74;
    }
    current += char;
    currentBytes += bytes;
  }
  if (current.length > 0) chunks.push(current);
  return chunks.join("\r\n ");
}

/** Format an instant as an iCalendar UTC date-time, e.g. 20270812T220000Z. */
export function formatIcsUtc(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

export type IcsOptions = {
  /** Reminder lead time in minutes; 0 or negative omits the VALARM. */
  reminderMinutes?: number;
  /** Display location placed in LOCATION. */
  locationLabel?: string;
  /** Optional public URL for the event page. */
  url?: string;
  /** Override DTSTAMP (tests). */
  now?: Date;
  /** UID domain; defaults to najm.app. */
  uidDomain?: string;
};

/**
 * Build an RFC 5545 iCalendar file for one celestial event, with a VALARM reminder.
 * All times are emitted in UTC so the calendar client renders them in the viewer's zone.
 */
export function buildEventIcs(event: SkyEvent, options: IcsOptions = {}): string {
  const now = options.now ?? new Date();
  const peakMs = new Date(event.peakUtc).getTime();
  const vis = event.visibility;

  let startMs: number;
  let endMs: number;
  if (
    (event.category === "solar-eclipse" || event.category === "lunar-eclipse") &&
    vis.windowStartUtc &&
    vis.windowEndUtc
  ) {
    startMs = new Date(vis.windowStartUtc).getTime();
    endMs = new Date(vis.windowEndUtc).getTime();
  } else {
    startMs = new Date(vis.bestTimeUtc ?? event.peakUtc).getTime();
    endMs = peakMs + 2 * 60 * 60 * 1000;
  }
  if (!(endMs > startMs)) endMs = startMs + 60 * 60 * 1000;

  const descriptionParts: string[] = [];
  descriptionParts.push(event.description);
  descriptionParts.push("");
  descriptionParts.push(`Visibility: ${vis.label}. ${vis.summary}`);
  if (vis.bestTimeLocal) descriptionParts.push(`Best local time: ${vis.bestTimeLocal}`);
  if (vis.practicalNote) descriptionParts.push(`Practical note: ${vis.practicalNote}`);
  if (event.safetyNote) descriptionParts.push(`Safety: ${event.safetyNote}`);
  if (event.equipment) descriptionParts.push(`Equipment: ${event.equipment}`);
  descriptionParts.push("");
  descriptionParts.push(`Source: ${event.source.label}. ${event.source.note}`);
  if (options.url) descriptionParts.push(options.url);
  descriptionParts.push("Times are stored in UTC and display in your calendar's time zone.");

  const reminder = options.reminderMinutes ?? 60;
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Najm//Celestial Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(`Najm — ${event.title}`)}`,
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(`${event.key}@${options.uidDomain ?? "najm.app"}`)}`,
    `DTSTAMP:${formatIcsUtc(now)}`,
    `DTSTART:${formatIcsUtc(new Date(startMs))}`,
    `DTEND:${formatIcsUtc(new Date(endMs))}`,
    `SUMMARY:${escapeIcsText(`Najm: ${event.title}`)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join("\n"))}`,
  ];
  if (options.locationLabel) {
    lines.push(`LOCATION:${escapeIcsText(options.locationLabel)}`);
  }
  if (options.url) {
    lines.push(`URL:${options.url}`);
  }
  lines.push("STATUS:CONFIRMED", "TRANSP:TRANSPARENT");
  if (reminder > 0) {
    lines.push(
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(`Upcoming: ${event.title}`)}`,
      `TRIGGER:-PT${Math.round(reminder)}M`,
      "END:VALARM",
    );
  }
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}

/** Safe filename for a downloaded .ics file. */
export function icsFileName(event: SkyEvent): string {
  return `${event.key}.ics`;
}
