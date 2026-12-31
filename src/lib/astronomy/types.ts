import type { ObjectKind } from "@/features/catalog/types";

/** Geographic observer. Longitude is east-positive. */
export type ObserverPoint = {
  latitude: number;
  longitude: number;
};

/** Horizontal coordinates in degrees: azimuth 0° = North, 90° = East; altitude 0° = horizon. */
export type Horizontal = {
  altitude: number;
  azimuth: number;
};

/** A location the app can compute for. */
export type AppLocation = {
  label: string;
  latitude: number;
  longitude: number;
  /** IANA time zone, e.g. "Europe/London". */
  timezone: string;
  /** Self-reported or dataset Bortle class (1–9), or null when unknown. */
  bortleEstimate?: number | null;
  bortleSource?: "user" | "dataset" | null;
};

export type SolarBodyName = "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn" | "Uranus" | "Neptune";

export type SolarObservation = {
  body: SolarBodyName;
  horizontal: Horizontal;
  /** Apparent right ascension of date, in sidereal hours. */
  raHours: number;
  /** Apparent declination of date, in degrees. */
  decDeg: number;
  /** Apparent visual magnitude (computed for the selected date). */
  magnitude: number | null;
  /** Geocentric distance in astronomical units. */
  distanceAu: number | null;
  /** Illuminated fraction 0–1 for the Moon and planets when available. */
  phaseFraction: number | null;
  /** Phase angle in degrees when available. */
  phaseAngleDeg: number | null;
  /** Earth–body distance in km when available. */
  distanceKm: number | null;
};

export type MoonInfo = {
  /** Ecliptic longitude difference from the Sun: 0 = new, 90 = first quarter, 180 = full, 270 = last quarter. */
  phaseAngleDeg: number;
  /** Illuminated fraction 0–1. */
  illumination: number;
  /** Human-readable phase name. */
  phaseName:
    | "New Moon"
    | "Waxing Crescent"
    | "First Quarter"
    | "Waxing Gibbous"
    | "Full Moon"
    | "Waning Gibbous"
    | "Last Quarter"
    | "Waning Crescent";
  /** Geocentric distance in km. */
  distanceKm: number;
  /** Horizontal position at the requested time and place. */
  horizontal: Horizontal;
  /** Fraction of the lunar disc illuminated, rounded to 0–100. */
  illuminationPercent: number;
};

export type SkyAnchorInput =
  | { kind: "solar"; body: SolarBodyName }
  | { kind: "fixed"; raDeg: number; decDeg: number; renderAs: "star" | "deep-sky" | "marker"; magnitude: number };

/** Practical visibility inputs. Never used to hide or dim the sky renderer. */
export type VisibilityInput = {
  kind: ObjectKind;
  altitudeDeg: number;
  sunAltitudeDeg: number;
  magnitude: number | null;
  bortle: number | null;
  moonIllumination: number | null;
  moonAltitudeDeg: number | null;
  cloudCoverPct?: number | null;
};

export type PracticalStatus =
  | "naked_eye_likely"
  | "aided_likely"
  | "not_practical"
  | "below_horizon"
  | "daylight"
  | "not_visually_observable"
  | "insufficient_data";

export type PracticalVisibility = {
  status: PracticalStatus;
  /** Short status label paired with an icon in the UI (never colour alone). */
  label: string;
  /** One-sentence plain-language summary. */
  summary: string;
  /** Why the classifier reached this result. */
  reasons: string[];
  /** Assumptions and provenance, e.g. which Bortle class was used. */
  provenance: string;
  /** Effective naked-eye limiting magnitude used, when applicable. */
  limitingMagnitude: number | null;
};
