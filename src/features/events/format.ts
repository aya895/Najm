import { DateTime } from "luxon";
import { formatLocalDateTime, localDateISO, localParts } from "@/lib/astronomy/time";

function safeZone(timezone: string): string {
  try {
    if (DateTime.now().setZone(timezone).isValid) return timezone;
  } catch {
    // fall through
  }
  return "UTC";
}

/** Local calendar date (YYYY-MM-DD) of the best viewing time (or the peak when none exists). */
export function eventLocalDate(
  event: { peakUtc: string; visibility?: { bestTimeUtc: string | null } },
  timezone: string,
): string {
  const instant = event.visibility?.bestTimeUtc ?? event.peakUtc;
  return localDateISO(new Date(instant), safeZone(timezone));
}

/** Extract the primary year encoded in an event key (mirrors `yearFromEventKey` in the server compute module). */
export function eventKeyYear(key: string): number | null {
  const match = /(?:^|-)(\d{4})(?:-\d{2}-\d{2})?$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  return year >= 1900 && year <= 2200 ? year : null;
}

/** Full local date/time label, prefixed with "≈" when the instant is approximate. */
export function eventTimeLabel(event: { peakUtc: string; peakIsApprox: boolean }, timezone: string): string {
  const label = formatLocalDateTime(event.peakUtc, safeZone(timezone));
  return event.peakIsApprox ? `≈ ${label}` : label;
}

/** Date badge pieces for event cards, e.g. { day: "12", month: "Dec", weekday: "Sat" }. */
export function eventDateBadge(
  event: { peakUtc: string },
  timezone: string,
): { day: string; month: string; weekday: string } {
  const parts = localParts(new Date(event.peakUtc), safeZone(timezone));
  return { day: String(parts.dayNumber), month: parts.monthShort, weekday: parts.weekdayShort };
}

/** Group events by their local calendar date. */
export function groupEventsByLocalDate<T extends { peakUtc: string; visibility?: { bestTimeUtc: string | null } }>(
  events: readonly T[],
  timezone: string,
): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const event of events) {
    const key = eventLocalDate(event, timezone);
    const list = map.get(key);
    if (list) list.push(event);
    else map.set(key, [event]);
  }
  return map;
}

/** "December 2026" for calendar headers. */
export function monthLabel(year: number, month1: number): string {
  return DateTime.fromObject({ year, month: month1, day: 1 }, { zone: "utc" }).toFormat("LLLL yyyy");
}

/** "Sat, 12 Dec 2026" for a YYYY-MM-DD calendar day. */
export function dayLabel(dateISO: string): string {
  const dt = DateTime.fromISO(dateISO, { zone: "utc" });
  return dt.isValid ? dt.toFormat("ccc, d LLL yyyy") : dateISO;
}

export function isoDate(year: number, month1: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Shift a {year, month} pair by whole months. */
export function shiftMonth(year: number, month1: number, delta: number): { year: number; month: number } {
  const index = year * 12 + (month1 - 1) + delta;
  return { year: Math.floor(index / 12), month: (((index % 12) + 12) % 12) + 1 };
}

export function monthDiff(a: { year: number; month: number }, b: { year: number; month: number }): number {
  return (a.year - b.year) * 12 + (a.month - b.month);
}

/**
 * Calendar grid cells (Monday first). Each entry is either a YYYY-MM-DD date in the month or null
 * for padding. Always returns whole weeks (5 or 6 rows).
 */
export function calendarCells(year: number, month1: number): (string | null)[] {
  const first = new Date(Date.UTC(year, month1 - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday = 0
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(isoDate(year, month1, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

/** Local {year, month, day} for an instant in a zone. */
export function localYearMonth(instant: Date, timezone: string): { year: number; month: number; dateISO: string } {
  const parts = localParts(instant, safeZone(timezone));
  const [year, month] = parts.dateISO.split("-").map(Number);
  return { year: year || 2000, month: month || 1, dateISO: parts.dateISO };
}
