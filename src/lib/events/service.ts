import { z } from "zod";
import { isValidTimeZone } from "@/lib/astronomy/time";
import { coordinateLabel } from "@/lib/geocoding";
import { computeEvents } from "./compute";
import type { EventsResponse } from "./types";

/**
 * Server-side events service: deterministic computation with a small in-process LRU cache.
 * Cache keys round coordinates to 0.01° because event visibility changes slowly over ~1°.
 */
export const EVENTS_CACHE_MAX_ENTRIES = 64;
/** Longest window one request may compute (2 years), so a hostile query cannot block the server. */
export const EVENTS_MAX_WINDOW_DAYS = 750;

export type EventsWindowInput = {
  latitude: number;
  longitude: number;
  timezone: string;
  label: string;
  bortleEstimate: number | null;
  from: Date;
  to: Date;
};

const eventsCache = new Map<string, EventsResponse>();

export function eventsCacheKey(input: EventsWindowInput): string {
  const label = input.label.trim().toLowerCase().slice(0, 80);
  return [
    "events",
    input.latitude.toFixed(2),
    input.longitude.toFixed(2),
    input.timezone,
    input.from.toISOString(),
    input.to.toISOString(),
    input.bortleEstimate == null ? "bnone" : `b${input.bortleEstimate}`,
    label,
  ].join(":");
}

/** Return events for the window, reusing a cached response when available (LRU order refreshed). */
export function getEventsWindow(input: EventsWindowInput): EventsResponse {
  const key = eventsCacheKey(input);
  const hit = eventsCache.get(key);
  if (hit) {
    eventsCache.delete(key);
    eventsCache.set(key, hit);
    return hit;
  }
  const events = computeEvents({
    from: input.from,
    to: input.to,
    location: {
      label: input.label,
      latitude: input.latitude,
      longitude: input.longitude,
      timezone: input.timezone,
      bortleEstimate: input.bortleEstimate,
    },
  });
  const response: EventsResponse = {
    generatedAt: new Date().toISOString(),
    from: input.from.toISOString(),
    to: input.to.toISOString(),
    location: {
      label: input.label,
      latitude: input.latitude,
      longitude: input.longitude,
      timezone: input.timezone,
      bortleEstimate: input.bortleEstimate,
    },
    events,
  };
  eventsCache.set(key, response);
  while (eventsCache.size > EVENTS_CACHE_MAX_ENTRIES) {
    const oldest = eventsCache.keys().next().value;
    if (oldest == null) break;
    eventsCache.delete(oldest);
  }
  return response;
}

/** Test helper: drop every cached response. */
export function clearEventsCache(): void {
  eventsCache.clear();
}

export type ParseEventsQueryResult = { ok: true; value: EventsWindowInput } | { ok: false; error: string };

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseInstant(raw: string | null): Date | null {
  if (!raw) return null;
  const value = raw.trim();
  if (ISO_DATE_RE.test(value)) {
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const optionalInt = z
  .string()
  .trim()
  .regex(/^\d{1,2}$/)
  .transform((v) => Number(v))
  .refine((v) => v >= 1 && v <= 9, "Bortle estimate must be an integer from 1 to 9.");

function parseCoordinate(raw: string | null, min: number, max: number): number | null {
  if (raw == null || raw.trim() === "") return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max) return null;
  return value;
}

/** Validate the shared `/api/events` query contract. */
export function parseEventsQuery(params: URLSearchParams): ParseEventsQueryResult {
  const latitude = parseCoordinate(params.get("lat"), -90, 90);
  const longitude = parseCoordinate(params.get("lng"), -180, 180);
  if (latitude == null || longitude == null) {
    return { ok: false, error: "Provide lat (-90 to 90) and lng (-180 to 180) in decimal degrees." };
  }
  const timezone = (params.get("tz") ?? "").trim();
  if (!timezone || !isValidTimeZone(timezone)) {
    return { ok: false, error: "Provide a valid IANA time zone in tz, for example Europe/London." };
  }
  const from = parseInstant(params.get("from"));
  const to = parseInstant(params.get("to"));
  if (!from || !to) {
    return { ok: false, error: "Provide from and to as YYYY-MM-DD dates or ISO instants." };
  }
  if (to.getTime() <= from.getTime()) {
    return { ok: false, error: "The end of the window must be after its start." };
  }
  const windowDays = (to.getTime() - from.getTime()) / 86_400_000;
  if (windowDays > EVENTS_MAX_WINDOW_DAYS) {
    return { ok: false, error: `The window may span at most ${EVENTS_MAX_WINDOW_DAYS} days.` };
  }
  if (from.getUTCFullYear() < 1900 || to.getUTCFullYear() > 2100) {
    return { ok: false, error: "Events can be computed for years between 1900 and 2100." };
  }
  const rawLabel = (params.get("label") ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const label = rawLabel.length > 0 ? rawLabel.slice(0, 120) : coordinateLabel(latitude, longitude);
  let bortleEstimate: number | null = null;
  const rawBortle = params.get("bortle");
  if (rawBortle != null && rawBortle.trim() !== "") {
    const parsed = optionalInt.safeParse(rawBortle);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid Bortle estimate." };
    bortleEstimate = parsed.data;
  }
  return {
    ok: true,
    value: { latitude, longitude, timezone, label, bortleEstimate, from, to },
  };
}

/** Window helper: UTC bounds covering a local calendar month (with a one-day margin for zone offsets). */
export function monthWindow(year: number, month1: number): { from: Date; to: Date } {
  return {
    from: new Date(Date.UTC(year, month1 - 1, 1) - 86_400_000),
    to: new Date(Date.UTC(year, month1, 1) + 86_400_000),
  };
}
