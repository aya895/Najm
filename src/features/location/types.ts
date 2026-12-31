export type AppLocation = {
  label: string;
  latitude: number;
  longitude: number;
  /** IANA time zone, e.g. "Europe/London". */
  timezone: string;
  bortleEstimate: number | null;
  bortleSource: "user" | "dataset" | null;
  source: "default" | "gps" | "manual" | "profile";
};

export const LOCATION_STORAGE_KEY = "sky.location.v1";

/**
 * Neutral fallback used until the visitor picks a location (or grants geolocation).
 * It is always labelled as a default so nothing pretends to know where the user is.
 */
export const DEFAULT_LOCATION: AppLocation = {
  label: "London (default location)",
  latitude: 51.5072,
  longitude: -0.1276,
  timezone: "Europe/London",
  bortleEstimate: null,
  bortleSource: null,
  source: "default",
};

export function isAppLocation(value: unknown): value is AppLocation {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.label === "string" &&
    v.label.length > 0 &&
    v.label.length <= 140 &&
    typeof v.latitude === "number" &&
    Number.isFinite(v.latitude) &&
    v.latitude >= -90 &&
    v.latitude <= 90 &&
    typeof v.longitude === "number" &&
    Number.isFinite(v.longitude) &&
    v.longitude >= -180 &&
    v.longitude <= 180 &&
    typeof v.timezone === "string" &&
    v.timezone.length > 0 &&
    (v.bortleEstimate === null ||
      v.bortleEstimate === undefined ||
      (typeof v.bortleEstimate === "number" && v.bortleEstimate >= 1 && v.bortleEstimate <= 9)) &&
    (v.source === "default" || v.source === "gps" || v.source === "manual" || v.source === "profile")
  );
}

export function normalizeAppLocation(value: AppLocation): AppLocation {
  return {
    label: value.label,
    latitude: value.latitude,
    longitude: value.longitude,
    timezone: value.timezone,
    bortleEstimate: value.bortleEstimate ?? null,
    bortleSource: value.bortleSource ?? null,
    source: value.source ?? "manual",
  };
}

export const BORTLE_OPTIONS: { value: number; label: string; short: string }[] = [
  { value: 1, label: "Bortle 1 — Excellent dark-sky site", short: "Excellent dark sky" },
  { value: 2, label: "Bortle 2 — Typical truly dark site", short: "Truly dark site" },
  { value: 3, label: "Bortle 3 — Rural sky", short: "Rural sky" },
  { value: 4, label: "Bortle 4 — Rural/suburban transition", short: "Rural/suburban" },
  { value: 5, label: "Bortle 5 — Suburban sky", short: "Suburban sky" },
  { value: 6, label: "Bortle 6 — Bright suburban sky", short: "Bright suburban" },
  { value: 7, label: "Bortle 7 — Suburban/urban transition", short: "Suburban/urban" },
  { value: 8, label: "Bortle 8 — City sky", short: "City sky" },
  { value: 9, label: "Bortle 9 — Inner-city sky", short: "Inner-city sky" },
];
