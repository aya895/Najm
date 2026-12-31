import type { ObjectCategory } from "@/features/catalog/types";

export const BADGE_CODES = [
  "first_light",
  "pathfinder",
  "deep_sky_explorer",
  "planetary_scholar",
  "perfect_five",
  "night_planner",
  "sky_storyteller",
] as const;

export type BadgeCode = (typeof BADGE_CODES)[number];

export type BadgeDefinition = {
  code: BadgeCode;
  name: string;
  description: string;
  /** How to earn it, shown on locked badge cards. */
  hint: string;
  /** Lucide icon name used by the UI. */
  icon: "sun" | "compass" | "telescope" | "orbit" | "star" | "calendar-days" | "book-open";
};

export const BADGES: readonly BadgeDefinition[] = [
  {
    code: "first_light",
    name: "First Light",
    description: "Unlock your first catalog object.",
    hint: "Pass the quiz for any available object (4/5 or better).",
    icon: "sun",
  },
  {
    code: "pathfinder",
    name: "Pathfinder",
    description: "Unlock five catalog objects.",
    hint: "Unlock 5 objects across any categories.",
    icon: "compass",
  },
  {
    code: "deep_sky_explorer",
    name: "Deep Sky Explorer",
    description: "Unlock a nebula, a galaxy and a star cluster.",
    hint: "Unlock at least one nebula, one galaxy and one star cluster.",
    icon: "telescope",
  },
  {
    code: "planetary_scholar",
    name: "Planetary Scholar",
    description: "Unlock all seven planets in the catalog.",
    hint: "Unlock Mercury, Venus, Mars, Jupiter, Saturn, Uranus and Neptune.",
    icon: "orbit",
  },
  {
    code: "perfect_five",
    name: "Perfect Five",
    description: "Score 5/5 on any object quiz.",
    hint: "Answer all five questions correctly in a single attempt.",
    icon: "star",
  },
  {
    code: "night_planner",
    name: "Night Planner",
    description: "Save your first celestial event.",
    hint: "Save any event from the Events calendar.",
    icon: "calendar-days",
  },
  {
    code: "sky_storyteller",
    name: "Sky Storyteller",
    description: "Unlock all four constellation entries.",
    hint: "Unlock Orion, Ursa Major, Cassiopeia and Scorpius.",
    icon: "book-open",
  },
] as const;

export const BADGE_BY_CODE: Record<BadgeCode, BadgeDefinition> = Object.fromEntries(
  BADGES.map((badge) => [badge.code, badge]),
) as Record<BadgeCode, BadgeDefinition>;

export type BadgeEvaluationInput = {
  /** Objects whose quiz has been passed. */
  unlockedIds: readonly string[];
  /** Category for each unlocked object. */
  unlockedCategories: readonly ObjectCategory[];
  /** Best quiz score per object (1–5). */
  bestScores: Readonly<Record<string, number>>;
};

/**
 * Badges earned from quiz progress. `night_planner` is awarded separately when an event is saved.
 * The same rules are implemented in SQL (`evaluate_quiz_badges`) and in the local backend.
 */
export function evaluateQuizBadges(input: BadgeEvaluationInput): BadgeCode[] {
  const earned: BadgeCode[] = [];
  const unlockedCount = input.unlockedIds.length;
  const categories = new Set(input.unlockedCategories);
  const scores = Object.values(input.bestScores);

  if (unlockedCount >= 1) earned.push("first_light");
  if (unlockedCount >= 5) earned.push("pathfinder");
  if (categories.has("nebulae") && categories.has("galaxies") && categories.has("star-clusters")) {
    earned.push("deep_sky_explorer");
  }
  const planetCount = input.unlockedCategories.filter((c) => c === "planets").length;
  if (planetCount >= 7) earned.push("planetary_scholar");
  if (scores.some((score) => score >= 5)) earned.push("perfect_five");
  const constellationCount = input.unlockedCategories.filter((c) => c === "constellations").length;
  if (constellationCount >= 4) earned.push("sky_storyteller");
  return earned;
}
