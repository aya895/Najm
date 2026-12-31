import tzlookup from "tz-lookup";
import { z } from "zod";

/**
 * Geocoding via Nominatim (OpenStreetMap). The browser only talks to our /api/geocode proxy,
 * which sets an identifying User-Agent, throttles to <= 1 request per second and caches replies.
 */
export const NOMINATIM_ATTRIBUTION = "Search by OpenStreetMap Nominatim (ODbL)";

export type PlaceResult = {
  /** Short human label, e.g. "London, England, United Kingdom". */
  label: string;
  /** Short name only, e.g. "London". */
  name: string;
  latitude: number;
  longitude: number;
  /** IANA time zone derived from the coordinates (tz-lookup). */
  timezone: string;
  country: string | null;
};

export function isFiniteLatitude(value: number): boolean {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isFiniteLongitude(value: number): boolean {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}

/** IANA time zone for coordinates, with a safe fallback. */
export function timezoneForCoordinates(latitude: number, longitude: number): string {
  try {
    return tzlookup(latitude, longitude) || "UTC";
  } catch {
    return "UTC";
  }
}

/** Sanitised place label derived from coordinates when reverse geocoding is unavailable. */
export function coordinateLabel(latitude: number, longitude: number): string {
  const ns = latitude >= 0 ? "N" : "S";
  const ew = longitude >= 0 ? "E" : "W";
  return `${Math.abs(latitude).toFixed(2)}°${ns}, ${Math.abs(longitude).toFixed(2)}°${ew}`;
}

const nominatimAddressSchema = z
  .object({
    city: z.string().optional(),
    town: z.string().optional(),
    village: z.string().optional(),
    municipality: z.string().optional(),
    hamlet: z.string().optional(),
    county: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
  })
  .passthrough();

const nominatimItemSchema = z.object({
  lat: z.string(),
  lon: z.string(),
  display_name: z.string(),
  name: z.string().optional(),
  address: nominatimAddressSchema.optional(),
});

const nominatimSearchSchema = z.array(nominatimItemSchema);

export type NominatimItem = z.infer<typeof nominatimItemSchema>;

export function labelFromNominatim(
  item: NominatimItem,
  maxParts = 3,
): { name: string; label: string; country: string | null } {
  const a = item.address;
  const primary =
    item.name?.trim() ||
    a?.city ||
    a?.town ||
    a?.village ||
    a?.municipality ||
    a?.hamlet ||
    a?.county ||
    item.display_name.split(",")[0]?.trim() ||
    "Selected place";
  const parts: string[] = [primary];
  const secondary = [a?.state, a?.country].filter((p): p is string => Boolean(p && p !== primary));
  for (const part of secondary) {
    if (!parts.includes(part)) parts.push(part);
  }
  const label = parts.slice(0, maxParts).join(", ") || item.display_name;
  return { name: primary, label, country: a?.country ?? null };
}

export function normalizeNominatimItem(item: NominatimItem): PlaceResult | null {
  const latitude = Number(item.lat);
  const longitude = Number(item.lon);
  if (!isFiniteLatitude(latitude) || !isFiniteLongitude(longitude)) return null;
  const { name, label, country } = labelFromNominatim(item);
  return {
    label,
    name,
    latitude: Math.round(latitude * 10000) / 10000,
    longitude: Math.round(longitude * 10000) / 10000,
    timezone: timezoneForCoordinates(latitude, longitude),
    country,
  };
}

const USER_AGENT = "Najm/1.0 (astronomy-education web app; geocoding proxy)";
const CACHE_SECONDS = 60 * 60 * 24 * 30; // 30 days

/** Serialised <= 1 request/second throttle for Nominatim's usage policy. */
let lastRequestAt = 0;
let queue: Promise<unknown> = Promise.resolve();

function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = Math.max(0, 1100 - (Date.now() - lastRequestAt));
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequestAt = Date.now();
    return task();
  });
  queue = run.catch(() => undefined);
  return run;
}

export class GeocodeError extends Error {
  readonly status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = "GeocodeError";
    this.status = status;
  }
}

export async function searchPlaces(
  query: string,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<PlaceResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  if (q.length > 120) throw new GeocodeError("Search text is too long.", 400);
  const doFetch = options.fetchImpl ?? fetch;
  const url = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({
    q,
    format: "jsonv2",
    addressdetails: "1",
    limit: "6",
    "accept-language": "en",
  }).toString()}`;
  try {
    const data = await throttled(async () => {
      const res = await doFetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(options.timeoutMs ?? 7000),
        next: { revalidate: CACHE_SECONDS },
      } as RequestInit);
      if (!res.ok) throw new GeocodeError(`Place search failed (HTTP ${res.status}).`, res.status === 429 ? 429 : 502);
      return res.json();
    });
    const parsed = nominatimSearchSchema.safeParse(data);
    if (!parsed.success) throw new GeocodeError("Place search returned an unexpected response.");
    const seen = new Set<string>();
    const results: PlaceResult[] = [];
    for (const item of parsed.data) {
      const place = normalizeNominatimItem(item);
      if (!place) continue;
      const key = `${place.label}|${place.latitude.toFixed(2)}|${place.longitude.toFixed(2)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push(place);
    }
    return results;
  } catch (error) {
    if (error instanceof GeocodeError) throw error;
    throw new GeocodeError(
      "Place search is unavailable right now. Check your connection or enter coordinates manually.",
    );
  }
}

const reverseSchema = nominatimItemSchema;

export async function reverseGeocode(
  latitude: number,
  longitude: number,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<PlaceResult | null> {
  if (!isFiniteLatitude(latitude) || !isFiniteLongitude(longitude)) {
    throw new GeocodeError("Coordinates are out of range.", 400);
  }
  const doFetch = options.fetchImpl ?? fetch;
  const url = `https://nominatim.openstreetmap.org/reverse?${new URLSearchParams({
    lat: latitude.toFixed(5),
    lon: longitude.toFixed(5),
    format: "jsonv2",
    zoom: "10",
    addressdetails: "1",
    "accept-language": "en",
  }).toString()}`;
  try {
    const data = await throttled(async () => {
      const res = await doFetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(options.timeoutMs ?? 7000),
        next: { revalidate: CACHE_SECONDS },
      } as RequestInit);
      if (res.status === 404) return null;
      if (!res.ok)
        throw new GeocodeError(`Reverse geocoding failed (HTTP ${res.status}).`, res.status === 429 ? 429 : 502);
      return res.json();
    });
    if (data == null) return null;
    const parsed = reverseSchema.safeParse(data);
    if (!parsed.success) return null;
    return normalizeNominatimItem(parsed.data);
  } catch (error) {
    if (error instanceof GeocodeError) throw error;
    throw new GeocodeError("Reverse geocoding is unavailable right now.");
  }
}

export type GeocodeResponse =
  | { mode: "search"; results: PlaceResult[]; attribution: string }
  | { mode: "reverse"; result: PlaceResult | null; fallback: PlaceResult; attribution: string };
