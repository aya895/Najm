export const OBJECT_CATEGORIES = [
  "planets",
  "stars",
  "constellations",
  "nebulae",
  "galaxies",
  "star-clusters",
  "black-holes",
  "other",
] as const;

export type ObjectCategory = (typeof OBJECT_CATEGORIES)[number];

export const CATEGORY_META: Record<
  ObjectCategory,
  { label: string; plural: string; description: string; accent: string }
> = {
  planets: {
    label: "Planet",
    plural: "Planets",
    description: "Worlds of our Solar System, from the scorched inner planets to the ice giants.",
    accent: "#6FE3FF",
  },
  stars: {
    label: "Star",
    plural: "Stars",
    description: "Self-luminous spheres of plasma, from nearby neighbours to supergiants.",
    accent: "#FFD27D",
  },
  constellations: {
    label: "Constellation",
    plural: "Constellations",
    description: "IAU sky regions and the star patterns that have guided observers for millennia.",
    accent: "#8B7CFF",
  },
  nebulae: {
    label: "Nebula",
    plural: "Nebulae",
    description: "Clouds of gas and dust where stars are born and where they end their lives.",
    accent: "#C06CF0",
  },
  galaxies: {
    label: "Galaxy",
    plural: "Galaxies",
    description: "Vast gravitationally bound systems of stars, gas, dust and dark matter.",
    accent: "#5B8CFF",
  },
  "star-clusters": {
    label: "Star cluster",
    plural: "Star clusters",
    description: "Families of stars born together: open clusters and ancient globulars.",
    accent: "#7EE8C5",
  },
  "black-holes": {
    label: "Black hole",
    plural: "Black holes",
    description: "Regions where gravity is so strong that nothing, not even light, can escape.",
    accent: "#C9CFE8",
  },
  other: {
    label: "Other",
    plural: "Other notable objects",
    description: "The Sun, the Moon and other landmarks of the sky.",
    accent: "#B3A1FF",
  },
};

export const SOLAR_BODIES = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
] as const;

export type SolarBodyName = (typeof SOLAR_BODIES)[number];

export type ObjectKind =
  | "planet"
  | "sun"
  | "moon"
  | "star"
  | "constellation"
  | "nebula"
  | "galaxy"
  | "cluster"
  | "black-hole";

export type SkyAnchor =
  | { kind: "solar"; body: SolarBodyName }
  | {
      kind: "fixed";
      /** J2000 right ascension in degrees. */
      raDeg: number;
      /** J2000 declination in degrees. */
      decDeg: number;
      /** Brightness used for rendering size (visual magnitude for markers). */
      magnitude: number;
      renderAs: "star" | "deep-sky" | "marker";
    };

export type QuizQuestion = {
  /** Stable id, e.g. "jupiter-q1". */
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: "easy" | "medium";
};

export type CatalogSource = {
  label: string;
  url: string;
};

export type CatalogObject = {
  /** URL-safe slug, e.g. "jupiter". */
  id: string;
  name: string;
  category: ObjectCategory;
  /** Level at which the object becomes available (1 = starter trio). */
  requiredLevel: number;
  sortOrder: number;
  kind: ObjectKind;
  /** One-line science hook shown on cards. */
  tagline: string;
  /** 2-3 short paragraphs, separated by blank lines. */
  description: string;
  /** Human-readable distance from Earth (or note that it varies). */
  distanceText: string;
  /** Apparent magnitude from a documented source; null when not meaningful. */
  magnitude: number | null;
  /** Required when magnitude is null or variable; explains how magnitude is handled. */
  magnitudeNote?: string;
  /** Constellation the object lies in / belongs to. */
  constellation: string;
  /** Short guidance on the best time of year / conditions to observe. */
  bestViewing: string;
  /** Practical observation tips (equipment, dark adaptation, etc.). */
  observationTips: string;
  /** Documented Arabic / Roman / classical history when it exists; omit otherwise. */
  history?: string;
  image: {
    /** Local path served from /public, e.g. "/images/catalog/jupiter.jpg". */
    src: string;
    alt: string;
  };
  sources: CatalogSource[];
  relatedIds: string[];
  sky: SkyAnchor;
  quiz: QuizQuestion[];
};

export type CatalogImageCredit = {
  credit: string;
  license: string;
  sourceUrl: string;
};
