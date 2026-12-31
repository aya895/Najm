import { availableCount } from "@/lib/gamification/levels";

/** Three distinct card states: level gate met (not yet passed), level-locked, or quiz passed. */
export type CatalogObjectStatus = "available" | "locked" | "unlocked";

export type StatusInput = {
  id: string;
  requiredLevel: number;
};

/** Objects whose quiz has been passed (unlocked). */
export function unlockedIdSet(ids: readonly string[] | ReadonlySet<string> | undefined): Set<string> {
  if (!ids) return new Set();
  return ids instanceof Set ? new Set(ids) : new Set(ids);
}

export function getObjectStatus(
  object: StatusInput,
  level: number,
  unlockedIds: ReadonlySet<string> | readonly string[] | undefined,
): CatalogObjectStatus {
  const unlocked = unlockedIds instanceof Set ? unlockedIds : unlockedIdSet(unlockedIds);
  if (unlocked.has(object.id)) return "unlocked";
  if (object.requiredLevel <= level) return "available";
  return "locked";
}

export type CatalogStats = {
  total: number;
  available: number;
  unlocked: number;
  locked: number;
  /** Objects currently available (level gate met) but whose quiz is not yet passed. */
  readyToChallenge: number;
};

/** Counts for the catalog header: available = level gate met (includes unlocked). */
export function computeCatalogStats(
  objects: readonly StatusInput[],
  level: number,
  unlockedIds: ReadonlySet<string> | readonly string[] | undefined,
): CatalogStats {
  const unlockedSet = unlockedIds instanceof Set ? unlockedIds : unlockedIdSet(unlockedIds);
  let unlocked = 0;
  let levelOpen = 0;
  for (const object of objects) {
    if (object.requiredLevel <= level) levelOpen += 1;
    if (unlockedSet.has(object.id)) unlocked += 1;
  }
  const available = Math.min(objects.length, Math.max(levelOpen, availableCount(level, objects.length)));
  return {
    total: objects.length,
    available,
    unlocked,
    locked: Math.max(0, objects.length - available),
    readyToChallenge: Math.max(0, levelOpen - unlocked),
  };
}

/** Human status label used on cards, chips and detail pages. */
export function statusLabel(status: CatalogObjectStatus): string {
  if (status === "unlocked") return "Unlocked";
  if (status === "available") return "Available";
  return "Locked";
}
