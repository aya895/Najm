/**
 * Progression rules shared by the client UI, server actions, the local SQLite backend and the
 * Supabase SQL functions (see `xp_level` in supabase/migrations). Keep this file in sync with SQL.
 */
export const XP_PER_UNLOCK = 100;
export const XP_PER_LEVEL = 200;
export const STARTER_OBJECTS = 3;
export const OBJECTS_PER_LEVEL = 2;
/** Number of objects in the MVP catalog. */
export const CATALOG_SIZE = 25;
/** Highest `required_level` assigned in the MVP catalog. */
export const MAX_CATALOG_REQUIRED_LEVEL = 12;
/** Highest level reachable with 25 objects (2500 XP → level 13). */
export const MAX_REACHABLE_LEVEL = 13;

export const QUIZ_QUESTION_COUNT = 5;
export const QUIZ_PASS_SCORE = 4;

/** level = floor(totalXP / 200) + 1 */
export function xpLevel(totalXp: number): number {
  return Math.floor(Math.max(0, totalXp) / XP_PER_LEVEL) + 1;
}

/** Total XP required to reach a level (level 1 → 0, level 2 → 200, …). */
export function xpForLevel(level: number): number {
  return Math.max(0, level - 1) * XP_PER_LEVEL;
}

/**
 * Catalog unlock tier for an object at a 1-based sort position (unlock order):
 * positions 1–3 → level 1 (starter trio); positions 4–5 → level 2; 6–7 → level 3; …; 24–25 → level 12.
 */
export function requiredLevelForPosition(position1Based: number): number {
  if (position1Based <= STARTER_OBJECTS) return 1;
  return 2 + Math.floor((position1Based - STARTER_OBJECTS - 1) / OBJECTS_PER_LEVEL);
}

/** How many catalog objects are available at a level: min(total, 3 + 2 × (level − 1)). */
export function availableCount(level: number, totalObjects = CATALOG_SIZE): number {
  return Math.min(totalObjects, STARTER_OBJECTS + OBJECTS_PER_LEVEL * Math.max(0, level - 1));
}

/** Level required to make the object at a 1-based position available. */
export function unlockLevelForPosition(position1Based: number): number {
  return requiredLevelForPosition(position1Based);
}

export type LevelProgress = {
  level: number;
  title: string;
  totalXp: number;
  levelStartXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  xpToNextLevel: number;
  /** 0–1 fraction of the way to the next level. */
  progress: number;
  progressPercent: number;
  isMaxCatalogLevel: boolean;
};

const LEVEL_TITLES = [
  "Sky Novice",
  "Night Watcher",
  "Stargazer",
  "Star Navigator",
  "Constellation Reader",
  "Deep-Sky Scout",
  "Planetary Observer",
  "Celestial Cartographer",
  "Nebula Hunter",
  "Galaxy Voyager",
  "Cosmic Archivist",
  "Event Horizon",
  "Master of the Sky",
] as const;

export function levelTitle(level: number): string {
  const safe = Math.max(1, Math.floor(level));
  return LEVEL_TITLES[Math.min(safe, LEVEL_TITLES.length) - 1];
}

/** Full progression summary from a total XP value. */
export function computeLevelProgress(totalXp: number): LevelProgress {
  const xp = Math.max(0, Math.floor(totalXp));
  const level = xpLevel(xp);
  const levelStartXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const xpIntoLevel = xp - levelStartXp;
  const xpForNextLevel = nextLevelXp - levelStartXp;
  const progress = Math.min(1, Math.max(0, xpIntoLevel / xpForNextLevel));
  return {
    level,
    title: levelTitle(level),
    totalXp: xp,
    levelStartXp,
    nextLevelXp,
    xpIntoLevel,
    xpForNextLevel,
    xpToNextLevel: Math.max(0, nextLevelXp - xp),
    progress,
    progressPercent: Math.round(progress * 100),
    isMaxCatalogLevel: level >= MAX_REACHABLE_LEVEL,
  };
}

/** The 2-object unlock tier introduced at a given level (levels 2–12), by 1-based catalog position. */
export function positionsUnlockedAtLevel(level: number): [number, number] | null {
  if (level < 2 || level > MAX_CATALOG_REQUIRED_LEVEL) return null;
  const first = STARTER_OBJECTS + (level - 2) * OBJECTS_PER_LEVEL + 1;
  return [first, first + 1];
}
