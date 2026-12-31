# HTTP API

All route handlers live under `src/app/api/**/route.ts`, declare `export const dynamic = "force-dynamic"`
and validate input with Zod. They return JSON (except the `.ics` download) and set explicit
`Cache-Control` headers. Server actions used by forms/buttons are internal React Server Actions and
are not part of this HTTP contract.

Errors use `{ "error": string }` (or `{ "ok": false, "code", "error" }` for APOD) with status codes
noted below.

---

## `GET /api/geocode`

Server-side proxy to OpenStreetMap Nominatim (keeps a descriptive User-Agent server-side, avoids
CORS, adds caching). Provide either `q` (place search) or both `lat` and `lng` (reverse lookup).

| Param | Rules |
| --- | --- |
| `q` | 2–120 characters after trimming. |
| `lat` | -90…90 decimal degrees. |
| `lng` | -180…180 decimal degrees. |

Responses (200, `Cache-Control: public, max-age=300, s-maxage=86400, stale-while-revalidate=3600`):

```jsonc
// ?q=Manchester
{ "mode": "search", "results": [{ "name": "Manchester", "label": "Manchester, England, United Kingdom", "latitude": 53.47, "longitude": -2.24, "timezone": "Europe/London", "countryCode": "GB", "type": "city" }], "attribution": "…" }

// ?lat=53.47&lng=-2.24
{ "mode": "reverse", "result": { "…PlaceResult…" } /* or null */, "fallback": "53.47°N, 2.24°W", "attribution": "…" }
```

Errors: `400` for invalid/too-short query or bad coordinates; upstream failures return
`502`/`429`/`503` as mapped by `GeocodeError` with a friendly message. Every coordinate result
includes an IANA timezone resolved with `tz-lookup`.

---

## `GET /api/environment`

Observing-condition snapshot for a location, assembled by `getEnvironmentSnapshot()`.

| Param | Rules |
| --- | --- |
| `lat`, `lng` | Required, decimal degrees in range. |
| `bortle` | Optional integer 1–9 or empty. |

Response 200 (`Cache-Control: public, max-age=300, s-maxage=1800, stale-while-revalidate=600`):
`{ ok: true, weather, lightPollution, moon, generatedAt, … }` where each section carries its own
status and provenance:

- `weather`: Open-Meteo current/tonight cloud cover, temperature, humidity, wind — or
  `available: false` with a reason when the provider fails. Never fabricated.
- `lightPollution`: the self-reported Bortle estimate + source, or `unavailable` with a clear note.
- `moon`: phase name, illumination fraction and rise/set computed with Astronomy Engine.

Errors: `400 { ok: false, error }` on schema failure; `502 { ok: false, error }` if the snapshot
cannot be assembled at all.

---

## `GET /api/events`

Location-aware celestial events for a window (eclipses, conjunctions, oppositions, season markers
and curated IMO meteor showers), with visibility computed per location. Results are cached
in-process (LRU, max 64 entries, coordinates rounded to 0.01°) and via `Cache-Control`
(`public, max-age=600, s-maxage=3600, stale-while-revalidate=600`).

| Param | Rules |
| --- | --- |
| `lat`, `lng` | Required decimal degrees. |
| `tz` | Required valid IANA timezone (e.g. `Europe/London`). |
| `from`, `to` | Required; `YYYY-MM-DD` (midnight UTC) or ISO instants. `to` must be after `from`; window ≤ 750 days; years 1900–2100. |
| `label` | Optional place label (sanitized, max 120 chars) used in localized copy. Defaults to a coordinate label. |
| `bortle` | Optional 1–9, included in practical visibility estimates. |

Response 200 is an `EventsResponse` containing the window, location, and an `events` array where
each event has a stable `key`, `title`, `category`, UTC start/peak/end instants, localized times for
the timezone, description, and a visibility assessment (`label`, `tone`, `basis`, `provenance`,
reasons). Errors: `400 { error }` for invalid parameters; `500 { error }` if computation throws.

An event key resolves on the detail page and in the ICS endpoint.

---

## `GET /api/events/[key]/calendar.ics`

Downloads one event as an RFC 5545 iCalendar file with a `VALARM` reminder.

| Param | Rules |
| --- | --- |
| `lat`, `lng` | Required decimal degrees. |
| `tz` | Required valid IANA timezone. |
| `label` | Optional; sanitized to ≤120 chars (falls back to coordinate label). |
| `lead` | Optional reminder lead time in minutes, `0`–`10080`; when > 0 a `VALARM` trigger `-PT{lead}M` is emitted. |

Response 200: `Content-Type: text/calendar; charset=utf-8`,
`Content-Disposition: attachment; filename="<slug>.ics"`; body starts with `BEGIN:VCALENDAR`, contains
`VEVENT` with UTC `DTSTART`/`DTEND`, localized description, and `BEGIN:VALARM` when a reminder is
requested. Text fields are escaped per RFC 5545.

Errors are plain text: `400` for an invalid key/query, `404` when the key does not match a computable
event for the location/window, `500` on unexpected failure.

---

## `GET /api/apod`

NASA Astronomy Picture of the Day for one date (used by the Observatory's Cosmic Birthday panel).

| Param | Rules |
| --- | --- |
| `date` | Required `YYYY-MM-DD`; must be a real date, not in the future, and on/after the archive start `1995-06-16`. |

Successful response 200:

```jsonc
{
  "ok": true,
  "payload": {
    "date": "1995-07-04",
    "title": "…",
    "explanation": "…",
    "mediaKind": "image" | "video" | "other",
    "mediaType": "image/jpeg" | "video" | "interactive" | "other",
    "url": "https://…" | null,
    "hdUrl": "https://…" | null,
    "thumbnailUrl": "https://…" | null,
    "copyright": "…" | null,
    "sourceUrl": "https://science.nasa.gov/image-article/apod-…/",
    "sourceName": "NASA Astronomy Picture of the Day"
  },
  "cached": false,
  "archiveStart": "1995-06-16"
}
```

- The payload is cached in `apod_cache` (local SQLite table or Supabase table via the backend), so
  repeat requests do not hit NASA. The upstream endpoint is the keyless WordPress APOD feed at
  `https://science.nasa.gov/wp-json/wp/v2/apod-basic/{YYMMDD}` (active from late 2026).
  Responses use `permalink` for the source link, `hdurl` for the image asset, and HTML
  `explanation`/credit strings, which are normalised to plain text and our stable payload shape.
- Failure responses use `{ ok: false, code, error }` with statuses: `missing`/`invalid`/`future`/
  `before_archive` → `400`, `not_found` → `404`, `rate_limited` → `429`, `provider` → `502`.
- UI wording always makes clear the image was **published on** the selected birth date and may have
  been captured earlier; media safety is checked with `isSafeMediaUrl` before linking, and non-image
  APOD entries (videos/interactive) are presented as links rather than broken embeds.

---

## Outgoing requests

| Target | Used by | Notes |
| --- | --- | --- |
| `https://nominatim.openstreetmap.org` | `/api/geocode` | Search + reverse geocoding. Mocked in e2e tests. |
| `https://api.open-meteo.com` | `/api/environment` | Weather only; failures degrade to `available: false`. |
| `https://science.nasa.gov/wp-json/wp/v2/apod-basic/{YYMMDD}` | `/api/apod` | Keyless; cached; mocked in e2e tests. |

Everything else — sky positions, events, ICS, visibility — is computed locally with Astronomy Engine
and bundled data, so `/sky`, `/events` and `/events/[key]` work without external network access.
