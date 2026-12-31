import { z } from "zod";

/** First date in the NASA Astronomy Picture of the Day archive. */
export const APOD_ARCHIVE_START = "1995-06-16";
/** Earliest date users can request (the archive start). */
export const APOD_MIN_DATE = APOD_ARCHIVE_START;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Today's date as YYYY-MM-DD in UTC (APOD dates follow US Eastern publication dates; UTC is close enough for bounds checks). */
export function todayIsoDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export type ApodDateValidation =
  | { ok: true; date: string; clampedFrom?: string }
  | { ok: false; reason: "missing" | "invalid" | "future" | "before_archive"; message: string };

/**
 * Validate a requested APOD date. Rules:
 * - must be a real calendar date in YYYY-MM-DD
 * - not in the future
 * - the archive starts on 1995-06-16
 */
export function validateApodDate(input: string | null | undefined, now: Date = new Date()): ApodDateValidation {
  const raw = (input ?? "").trim();
  if (!raw) return { ok: false, reason: "missing", message: "Choose a date to see its Astronomy Picture of the Day." };
  if (!isValidIsoDate(raw)) {
    return {
      ok: false,
      reason: "invalid",
      message: "That date is not valid. Use the date picker or the YYYY-MM-DD format.",
    };
  }
  if (raw < APOD_ARCHIVE_START) {
    return {
      ok: false,
      reason: "before_archive",
      message: `The APOD archive begins on 16 June 1995 — there is no picture of the day before that date. Try ${APOD_ARCHIVE_START} instead.`,
    };
  }
  const today = todayIsoDate(now);
  if (raw > today) {
    return {
      ok: false,
      reason: "future",
      message: "That date is in the future — the picture of the day is only published on the day itself.",
    };
  }
  return { ok: true, date: raw };
}

/**
 * Would this flag be needed? (kept for the local backend's date check)
 * Local mirror of the SQL `date` check — no timezone surprises.
 */
export function apodDateForBirthday(birthDate: string, now: Date = new Date()): ApodDateValidation {
  return validateApodDate(birthDate, now);
}

const apodRawSchema = z.object({
  date: z.string().nullable().optional(),
  title: z.string(),
  explanation: z.string(),
  media_type: z.string().nullable().optional(),
  // Legacy api.nasa.gov fields (kept so old-shaped fixtures still parse).
  url: z.string().nullable().optional(),
  hdurl: z.string().nullable().optional(),
  thumbnail_url: z.string().nullable().optional(),
  service_version: z.string().nullable().optional(),
  // New science.nasa.gov WordPress APOD endpoint fields.
  post_id: z.number().nullable().optional(),
  permalink: z.string().nullable().optional(),
  credit: z.string().nullable().optional(),
  copyright: z.string().nullable().optional(),
  alt: z.string().nullable().optional(),
  basic_html: z.string().nullable().optional(),
  basic_html_url: z.string().nullable().optional(),
});

/**
 * The WordPress APOD feed is active from late 2026 and takes the publication date as a
 * YYMMDD path segment rather than a `date` query parameter. It needs no API key.
 */
export function apodApiUrl(date: string): string {
  const yymmdd = date.slice(2).replace(/-/g, "");
  return `https://science.nasa.gov/wp-json/wp/v2/apod-basic/${yymmdd}`;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/gi, "&");
}

/** Convert the new endpoint's HTML explanation/credit strings into safe plain text. */
export function htmlToPlainText(input: string): string {
  const withBreaks = input
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "");
  return decodeHtmlEntities(withBreaks)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function isLikelyDirectMediaUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    return /\.(?:jpe?g|png|gif|webp|avif|svg|mp4|webm|mov|m4v)(?:$|[?#])/i.test(parsed.pathname + parsed.search);
  } catch {
    return false;
  }
}

function legacyApodSourceUrl(date: string): string {
  return `https://apod.nasa.gov/apod/ap${date.slice(2).replace(/-/g, "")}.html`;
}

export type ApodMediaKind = "image" | "video" | "other";

/** Normalised APOD payload stored in the cache and sent to the client. */
export type ApodPayload = {
  date: string;
  title: string;
  explanation: string;
  mediaKind: ApodMediaKind;
  /** Original media_type string from NASA. */
  mediaType: string;
  /** Direct media URL (image URL, or video URL). */
  url: string | null;
  hdUrl: string | null;
  thumbnailUrl: string | null;
  copyright: string | null;
  sourceUrl: string;
  sourceName: string;
};

export class ApodPayloadError extends Error {}

/** Parse a raw NASA APOD JSON object into our normalised payload. Throws ApodPayloadError. */
export function normalizeApodPayload(raw: unknown, fallbackDate: string): ApodPayload {
  const parsed = apodRawSchema.safeParse(raw);
  if (!parsed.success) throw new ApodPayloadError("NASA returned an unexpected APOD response.");
  const r = parsed.data;
  const rawMediaType = (r.media_type ?? "other").trim() || "other";
  const mediaType = rawMediaType.toLowerCase();
  const mediaKind: ApodMediaKind =
    mediaType === "image" || mediaType.startsWith("image/")
      ? "image"
      : mediaType === "video" || mediaType.startsWith("video/")
        ? "video"
        : "other";
  const date = r.date && isValidIsoDate(r.date) ? r.date : fallbackDate;

  // New science.nasa.gov entries link `url` to the APOD article and put the full asset in
  // `hdurl`; legacy api.nasa.gov entries used `url` as the direct media URL itself.
  const isWordPressSchema =
    r.permalink != null || r.post_id != null || r.credit != null || r.basic_html != null;
  const directImageUrl = r.hdurl ?? (isLikelyDirectMediaUrl(r.url) ? r.url : null);
  const mediaUrl =
    mediaKind === "image"
      ? isWordPressSchema
        ? directImageUrl
        : (r.url ?? directImageUrl)
      : isWordPressSchema
        ? (r.permalink ?? r.url ?? null)
        : (r.url ?? null);
  const hdUrl = mediaKind === "image" ? (r.hdurl ?? (isWordPressSchema ? null : directImageUrl)) : null;

  const rawExplanation = htmlToPlainText(r.explanation);
  const explanation = rawExplanation.replace(/^\s*Explanation:\s*/i, "").trim() || rawExplanation;
  const title = htmlToPlainText(r.title) || r.title;
  const copyrightSource = r.copyright?.trim() ? r.copyright : r.credit;
  const copyright = copyrightSource ? htmlToPlainText(copyrightSource) || null : null;
  const sourceCandidate = r.permalink ?? (isWordPressSchema ? r.url : null);
  const sourceUrl =
    sourceCandidate && isSafeMediaUrl(sourceCandidate) ? sourceCandidate : legacyApodSourceUrl(date);

  return {
    date,
    title,
    explanation,
    mediaKind,
    mediaType: rawMediaType,
    url: mediaUrl && isSafeMediaUrl(mediaUrl) ? mediaUrl : null,
    hdUrl: hdUrl && isSafeMediaUrl(hdUrl) ? hdUrl : null,
    thumbnailUrl: r.thumbnail_url && isSafeMediaUrl(r.thumbnail_url) ? r.thumbnail_url : null,
    copyright,
    sourceUrl,
    sourceName: "NASA Astronomy Picture of the Day",
  };
}

/** Validate a cached payload read back from storage (defensive: old or corrupt rows are ignored). */
export function parseCachedApod(value: unknown): ApodPayload | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (typeof v.date !== "string" || typeof v.title !== "string" || typeof v.explanation !== "string") return null;
  if (v.mediaKind !== "image" && v.mediaKind !== "video" && v.mediaKind !== "other") return null;
  return {
    date: v.date,
    title: v.title,
    explanation: v.explanation,
    mediaKind: v.mediaKind,
    mediaType: typeof v.mediaType === "string" ? v.mediaType : v.mediaKind,
    url: typeof v.url === "string" ? v.url : null,
    hdUrl: typeof v.hdUrl === "string" ? v.hdUrl : null,
    thumbnailUrl: typeof v.thumbnailUrl === "string" ? v.thumbnailUrl : null,
    copyright: typeof v.copyright === "string" ? v.copyright : null,
    sourceUrl: typeof v.sourceUrl === "string" ? v.sourceUrl : "https://science.nasa.gov/astronomy-picture-of-the-day/",
    sourceName: typeof v.sourceName === "string" ? v.sourceName : "NASA Astronomy Picture of the Day",
  };
}

/** Validate an external media URL before rendering it (http/https only). */
export function isSafeMediaUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** UI copy helper: APOD dates are *publication* dates, never capture dates. */
export function apodDateLabel(date: string): string {
  return `Published for ${date}`;
}
