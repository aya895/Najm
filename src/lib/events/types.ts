export const EVENT_CATEGORIES = [
  "meteor-shower",
  "lunar-eclipse",
  "solar-eclipse",
  "conjunction",
  "opposition",
  "other",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_CATEGORY_META: Record<
  EventCategory,
  { label: string; plural: string; accent: string; description: string }
> = {
  "meteor-shower": {
    label: "Meteor shower",
    plural: "Meteor showers",
    accent: "#6FE3FF",
    description: "Annual showers produced by dust trails left by comets and asteroids.",
  },
  "lunar-eclipse": {
    label: "Lunar eclipse",
    plural: "Lunar eclipses",
    accent: "#FFD27D",
    description: "The Moon passes into Earth's shadow and darkens.",
  },
  "solar-eclipse": {
    label: "Solar eclipse",
    plural: "Solar eclipses",
    accent: "#F5B95B",
    description: "The Moon covers part or all of the Sun's disc as seen from Earth.",
  },
  conjunction: {
    label: "Conjunction",
    plural: "Conjunctions",
    accent: "#8B7CFF",
    description: "Two planets appear close together in the sky.",
  },
  opposition: {
    label: "Opposition",
    plural: "Oppositions",
    accent: "#5B8CFF",
    description: "A planet lies opposite the Sun and is closest to its yearly all-night visibility.",
  },
  other: {
    label: "Season marker",
    plural: "Season markers",
    accent: "#7EE8C5",
    description: "Equinoxes and solstices — global markers with local times.",
  },
};

export type EventVisibilityStatus = "visible" | "partial" | "not_visible" | "global";

export type EventVisibility = {
  status: EventVisibilityStatus;
  /** Short badge text, e.g. "Visible from London" or "Not visible from London". */
  label: string;
  summary: string;
  reasons: string[];
  bestTimeUtc: string | null;
  /** Localised, e.g. "Sat, 12 Dec 2027 · 02:15 (GMT)". */
  bestTimeLocal: string | null;
  bestAzimuthDeg: number | null;
  bestDirection: string | null;
  maxAltitudeDeg: number | null;
  windowStartUtc: string | null;
  windowEndUtc: string | null;
  windowStartLocal: string | null;
  windowEndLocal: string | null;
  sunAltitudeAtBestDeg: number | null;
  moonIlluminationPercent: number | null;
  moonAltitudeAtBestDeg: number | null;
  practicalNote: string;
};

export type EventSource = {
  label: string;
  confidence: "high" | "medium";
  note: string;
};

export type SkyEvent = {
  /** Stable identifier, e.g. "meteor-perseids-2027" or "conjunction-venus-jupiter-2027-08-12". */
  key: string;
  category: EventCategory;
  title: string;
  /** One-line subtitle for cards. */
  subtitle: string;
  /** What to expect (2–3 short sentences). */
  description: string;
  /** Exact event instant in UTC (ISO). For season markers/oppositions this is the defining instant. */
  peakUtc: string;
  /** True when the listed instant is an approximation (meteor shower peaks, oppositions). */
  peakIsApprox: boolean;
  /** Approximate start of the broader activity window (meteor showers) or eclipse phases. */
  activityStartUtc: string | null;
  activityEndUtc: string | null;
  source: EventSource;
  equipment: string;
  safetyNote: string | null;
  details: { label: string; value: string }[];
  visibility: EventVisibility;
};

export type EventsQuery = {
  latitude: number;
  longitude: number;
  timezone: string;
  /** Location label used in visibility copy (e.g. "London"). */
  label: string;
  bortleEstimate?: number | null;
  from: string;
  to: string;
};

export type EventsResponse = {
  generatedAt: string;
  from: string;
  to: string;
  location: { label: string; latitude: number; longitude: number; timezone: string; bortleEstimate: number | null };
  events: SkyEvent[];
};

/** Snapshot persisted when a user saves an event (lets lists render without recomputation). */
export type SavedEventSnapshot = {
  key: string;
  title: string;
  category: EventCategory;
  subtitle: string;
  peakUtc: string;
  peakIsApprox: boolean;
  visibilityStatus: EventVisibilityStatus;
  visibilityLabel: string;
  bestTimeLocal: string | null;
  locationLabel: string;
  timezone: string;
  url: string;
};
