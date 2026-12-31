import { DateTime, IANAZone } from "luxon";

/** True when the string is a valid IANA time zone name (e.g. "Europe/London"). */
export function isValidTimeZone(timeZone: string): boolean {
  return Boolean(timeZone) && IANAZone.isValidZone(timeZone);
}

export function assertTimeZone(timeZone: string): void {
  if (!isValidTimeZone(timeZone)) {
    throw new Error(`Invalid IANA time zone: ${timeZone}`);
  }
}

/**
 * Convert a wall-clock date and time in the location's IANA zone to a UTC instant.
 *
 * Uses Luxon so daylight-saving transitions are handled: a wall time inside a spring-forward
 * gap is shifted forward by the gap, and an ambiguous fall-back time resolves to the earlier
 * (daylight) offset — Luxon's documented default.
 */
export function resolveLocalToUtc(dateISO: string, timeHHMM: string, timeZone: string): Date {
  assertTimeZone(timeZone);
  const [hourStr, minuteStr] = timeHHMM.split(":");
  const dt = DateTime.fromISO(dateISO, { zone: timeZone }).set({
    hour: Number(hourStr),
    minute: Number(minuteStr),
    second: 0,
    millisecond: 0,
  });
  if (!dt.isValid) {
    throw new Error(`Invalid local date/time: ${dateISO} ${timeHHMM} (${dt.invalidReason ?? "unknown"})`);
  }
  return dt.toUTC().toJSDate();
}

/** Local calendar date (YYYY-MM-DD) for an instant in a zone. */
export function localDateISO(instant: Date, timeZone: string): string {
  return DateTime.fromJSDate(instant, { zone: timeZone }).toISODate() ?? "";
}

/** Local wall-clock time (HH:mm) for an instant in a zone. */
export function localTimeHHMM(instant: Date, timeZone: string): string {
  return DateTime.fromJSDate(instant, { zone: timeZone }).toFormat("HH:mm");
}

/** Minutes since local midnight for an instant in a zone. */
export function localMinutesOfDay(instant: Date, timeZone: string): number {
  const dt = DateTime.fromJSDate(instant, { zone: timeZone });
  return dt.hour * 60 + dt.minute;
}

/** Build a UTC instant from a local calendar date plus minutes since local midnight. */
export function instantFromLocalMinutes(dateISO: string, minutes: number, timeZone: string): Date {
  assertTimeZone(timeZone);
  const dt = DateTime.fromISO(dateISO, { zone: timeZone }).startOf("day").plus({ minutes });
  return dt.toUTC().toJSDate();
}

/** UTC bounds of a local calendar day (handles 23- and 25-hour DST days). */
export function localDayBoundsUtc(dateISO: string, timeZone: string): { start: Date; end: Date } {
  assertTimeZone(timeZone);
  const start = DateTime.fromISO(dateISO, { zone: timeZone }).startOf("day");
  const end = start.plus({ days: 1 });
  return { start: start.toUTC().toJSDate(), end: end.toUTC().toJSDate() };
}

/** Add calendar days to a YYYY-MM-DD string (zone-independent, safe across DST). */
export function addDaysISO(dateISO: string, days: number): string {
  const dt = DateTime.fromISO(dateISO, { zone: "UTC" }).plus({ days });
  return dt.toISODate() ?? dateISO;
}

export type LocalDateTimeParts = {
  dateISO: string;
  timeHHMM: string;
  /** e.g. "Sat, 26 Dec 2026" */
  dateLabel: string;
  /** e.g. "22:15" */
  timeLabel: string;
  /** e.g. "GMT+1" or "UTC+5:30" */
  zoneAbbr: string;
  /** Full readable label, e.g. "Sat, 26 Dec 2026 · 22:15 (GMT+1)" */
  fullLabel: string;
  weekdayShort: string;
  dayNumber: number;
  monthShort: string;
  year: number;
  hour: number;
  minute: number;
  offsetMinutes: number;
};

/**
 * Deterministic short zone label. `Intl`/Luxon can format zero-offset Europe/London as
 * "GMT" on the client but "GMT+0" on the server, which would break hydration; derive it
 * from the offset instead (with the familiar London abbreviation in summer).
 */
function zoneAbbreviation(offsetMinutes: number, timeZone: string): string {
  if (timeZone === "Europe/London") return offsetMinutes === 0 ? "GMT" : "BST";
  if (offsetMinutes === 0) return "GMT";
  const sign = offsetMinutes > 0 ? "+" : "-";
  const abs = Math.abs(offsetMinutes);
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  return `GMT${sign}${hours}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""}`;
}

export function localParts(instant: Date, timeZone: string): LocalDateTimeParts {
  assertTimeZone(timeZone);
  const dt = DateTime.fromJSDate(instant, { zone: timeZone }).setLocale("en-GB");
  const dateLabel = dt.toFormat("ccc, d LLL yyyy");
  const timeLabel = dt.toFormat("HH:mm");
  const zoneAbbr = zoneAbbreviation(dt.offset, timeZone);
  return {
    dateISO: dt.toISODate() ?? "",
    timeHHMM: timeLabel,
    dateLabel,
    timeLabel,
    zoneAbbr,
    fullLabel: `${dateLabel} · ${timeLabel} (${zoneAbbr})`,
    weekdayShort: dt.toFormat("ccc"),
    dayNumber: dt.day,
    monthShort: dt.toFormat("LLL"),
    year: dt.year,
    hour: dt.hour,
    minute: dt.minute,
    offsetMinutes: dt.offset,
  };
}

/** Human label for a UTC instant in a zone, e.g. "Sat, 26 Dec 2026 · 22:00 (GMT)". */
export function formatLocalDateTime(instant: Date | string, timeZone: string): string {
  const date = typeof instant === "string" ? new Date(instant) : instant;
  return localParts(date, timeZone).fullLabel;
}

/** "YYYY-MM-DDTHH:mm" wall-clock string in the given zone (for datetime-local inputs). */
export function toLocalInputValue(instant: Date, timeZone: string): string {
  const dt = DateTime.fromJSDate(instant, { zone: timeZone });
  return `${dt.toISODate() ?? ""}T${dt.toFormat("HH:mm")}`;
}

/** Parse a "YYYY-MM-DDTHH:mm" wall-clock string as an instant in the given zone. */
export function fromLocalInputValue(value: string, timeZone: string): Date {
  const [dateISO, timeHHMM] = value.split("T");
  return resolveLocalToUtc(dateISO, timeHHMM ?? "00:00", timeZone);
}

/** Round an instant to the nearest step (minutes), e.g. 5-minute slider steps. */
export function roundToMinutes(instant: Date, stepMinutes = 5): Date {
  const ms = stepMinutes * 60_000;
  return new Date(Math.round(instant.getTime() / ms) * ms);
}

/** A readable time-zone label such as "Europe/London (GMT+1)". */
export function timeZoneDisplay(instant: Date, timeZone: string): string {
  const dt = DateTime.fromJSDate(instant, { zone: timeZone });
  return `${timeZone} (UTC${dt.toFormat("ZZ")})`;
}
