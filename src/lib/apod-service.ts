import {
  validateApodDate,
  normalizeApodPayload,
  parseCachedApod,
  todayIsoDate,
  apodApiUrl,
  APOD_ARCHIVE_START,
  type ApodPayload,
} from "./apod";
import type { SkyBackend } from "./backend/types";

export type ApodErrorCode =
  | "missing"
  | "invalid"
  | "future"
  | "before_archive"
  | "not_found"
  | "rate_limited"
  | "provider";

export type ApodApiResponse =
  | { ok: true; payload: ApodPayload; cached: boolean; archiveStart: string }
  | { ok: false; code: ApodErrorCode; error: string };

type ApodCacheBackend = Pick<SkyBackend, "getApodCache" | "setApodCache">;

export const APOD_PROVIDER_ERROR =
  "NASA's APOD service is not responding right now. You can open NASA's APOD website to see this date's picture.";

function shiftIsoDate(date: string, days: number): string | null {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * When NASA is unreachable, reuse a nearby cached picture rather than showing a dead end.
 * The returned payload keeps its real publication date so the UI never mislabels it.
 */
async function findCachedFallback(
  backend: ApodCacheBackend,
  requestedDate: string,
  now?: Date,
): Promise<ApodPayload | null> {
  const today = todayIsoDate(now);
  const candidates = new Set<string>();
  for (const offset of [-1, 1, -2, 2]) {
    const candidate = shiftIsoDate(requestedDate, offset);
    if (candidate && candidate >= APOD_ARCHIVE_START && candidate <= today) candidates.add(candidate);
  }
  candidates.add(today);
  const yesterday = shiftIsoDate(today, -1);
  if (yesterday) candidates.add(yesterday);

  for (const candidate of candidates) {
    if (candidate === requestedDate) continue;
    const cached = parseCachedApod(await Promise.resolve(backend.getApodCache(candidate)).catch(() => null));
    if (cached) return cached;
  }
  return null;
}

async function fetchWithRetry(doFetch: typeof fetch, url: string): Promise<Response> {
  // Keep the per-attempt timeout short so an unreachable NASA endpoint fails fast instead of
  // hanging a local dev request for half a minute. Only HTTP gateway hiccups are retried
  // once; network timeouts/DNS failures fall through immediately.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await doFetch(url, {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: "application/json", "User-Agent": "Najm/1.0 (NASA APOD client)" },
      cache: "no-store",
    } as RequestInit);
    if (attempt === 0 && (response.status === 429 || response.status >= 500)) {
      // One quick retry smooths over transient NASA/API-gateway hiccups.
      continue;
    }
    return response;
  }
  throw new Error("NASA APOD request failed");
}

/**
 * Resolve the APOD payload for a date:
 * 1. validate the date (not future, not before the archive start),
 * 2. read the server-side cache (`apod_cache`),
 * 3. call NASA's science.nasa.gov APOD endpoint (no API key) with a timeout and one retry,
 *    normalise and cache the result,
 * 4. on a provider failure, fall back to a nearby cached picture (never cached under a wrong date).
 */
export async function getApodForDate(
  rawDate: string | null | undefined,
  backend: ApodCacheBackend,
  options: { fetchImpl?: typeof fetch; now?: Date } = {},
): Promise<ApodApiResponse> {
  const validation = validateApodDate(rawDate, options.now);
  if (!validation.ok) return { ok: false, code: validation.reason, error: validation.message };
  const date = validation.date;

  const cached = parseCachedApod(await Promise.resolve(backend.getApodCache(date)).catch(() => null));
  if (cached) return { ok: true, payload: cached, cached: true, archiveStart: APOD_ARCHIVE_START };

  const doFetch = options.fetchImpl ?? fetch;

  const fallbackResponse = async (code: ApodErrorCode, error: string): Promise<ApodApiResponse> => {
    const fallback = await findCachedFallback(backend, date, options.now);
    if (fallback) return { ok: true, payload: fallback, cached: true, archiveStart: APOD_ARCHIVE_START };
    return { ok: false, code, error };
  };

  let response: Response;
  try {
    response = await fetchWithRetry(doFetch, apodApiUrl(date));
  } catch {
    return fallbackResponse("provider", APOD_PROVIDER_ERROR);
  }

  if (response.status === 400 || response.status === 404) {
    return { ok: false, code: "not_found", error: "NASA has no Astronomy Picture of the Day published for that date." };
  }
  if (response.status === 429 || response.status === 403) {
    return fallbackResponse(
      "rate_limited",
      "NASA's APOD service is rate-limited right now. You can open NASA's APOD website directly or try again in a little while.",
    );
  }
  if (!response.ok) return fallbackResponse("provider", APOD_PROVIDER_ERROR);

  let raw: unknown;
  try {
    raw = await response.json();
  } catch {
    return fallbackResponse("provider", APOD_PROVIDER_ERROR);
  }

  let payload: ApodPayload;
  try {
    payload = normalizeApodPayload(raw, date);
  } catch {
    return fallbackResponse("provider", APOD_PROVIDER_ERROR);
  }

  await Promise.resolve(backend.setApodCache(payload.date, payload)).catch(() => undefined);
  return { ok: true, payload, cached: false, archiveStart: APOD_ARCHIVE_START };
}
