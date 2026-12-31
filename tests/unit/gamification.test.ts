import { describe, expect, it } from "vitest";
import {
  BADGES,
  BADGE_BY_CODE,
  BADGE_CODES,
  evaluateQuizBadges,
  type BadgeCode,
} from "@/lib/gamification/badges";
import {
  availableCount,
  CATALOG_SIZE,
  computeLevelProgress,
  levelTitle,
  MAX_CATALOG_REQUIRED_LEVEL,
  MAX_REACHABLE_LEVEL,
  OBJECTS_PER_LEVEL,
  positionsUnlockedAtLevel,
  QUIZ_PASS_SCORE,
  QUIZ_QUESTION_COUNT,
  requiredLevelForPosition,
  STARTER_OBJECTS,
  unlockLevelForPosition,
  XP_PER_LEVEL,
  XP_PER_UNLOCK,
  xpForLevel,
  xpLevel,
} from "@/lib/gamification/levels";
import { FIRST_PASS_ACK_LABEL, FIRST_PASS_NOTICE, FIRST_PASS_SHORT, RULES_NOTICE } from "@/lib/gamification/rules";

describe("progression constants", () => {
  it("matches the approved rules", () => {
    expect(XP_PER_UNLOCK).toBe(100);
    expect(XP_PER_LEVEL).toBe(200);
    expect(STARTER_OBJECTS).toBe(3);
    expect(OBJECTS_PER_LEVEL).toBe(2);
    expect(CATALOG_SIZE).toBe(25);
    expect(QUIZ_QUESTION_COUNT).toBe(5);
    expect(QUIZ_PASS_SCORE).toBe(4);
    expect(MAX_CATALOG_REQUIRED_LEVEL).toBe(12);
    expect(MAX_REACHABLE_LEVEL).toBe(13);
  });
});

describe("level curve: level = floor(totalXP / 200) + 1", () => {
  it("maps XP to levels at the documented boundaries", () => {
    const cases: [number, number][] = [
      [0, 1],
      [99, 1],
      [100, 1],
      [199, 1],
      [200, 2],
      [399, 2],
      [400, 3],
      [600, 4],
      [1000, 6],
      [1800, 10],
      [2000, 11],
      [2200, 12],
      [2400, 13],
      [2500, 13],
    ];
    for (const [xp, level] of cases) expect(xpLevel(xp), `${xp} XP`).toBe(level);
    expect(xpLevel(-50)).toBe(1);
  });

  it("agrees with xpForLevel across the whole reachable range", () => {
    for (let level = 1; level <= MAX_REACHABLE_LEVEL; level++) {
      const threshold = xpForLevel(level);
      expect(threshold).toBe((level - 1) * 200);
      expect(xpLevel(threshold)).toBe(level);
      if (level > 1) expect(xpLevel(threshold - 1)).toBe(level - 1);
    }
  });

  it("reaches exactly Level 13 with all 25 first-pass unlocks and never Level 14", () => {
    const allPassXp = CATALOG_SIZE * XP_PER_UNLOCK;
    expect(allPassXp).toBe(2500);
    expect(xpLevel(allPassXp)).toBe(MAX_REACHABLE_LEVEL);
    expect(xpLevel(allPassXp + XP_PER_UNLOCK)).toBe(MAX_REACHABLE_LEVEL + 1); // 26 unlocks would be needed
  });
});

describe("catalog availability", () => {
  it("starts with 3 objects and adds exactly 2 per level, capped at 25", () => {
    const expected = [3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25];
    for (let level = 1; level <= 12; level++) {
      expect(availableCount(level)).toBe(expected[level - 1]);
      const gained = availableCount(level) - (level === 1 ? 0 : availableCount(level - 1));
      expect(gained).toBe(level === 1 ? 3 : 2);
    }
    expect(availableCount(13)).toBe(25);
    expect(availableCount(99)).toBe(25);
    expect(availableCount(0)).toBe(3);
  });

  it("assigns unlock tiers: 1–3 → L1, 4–5 → L2, …, 24–25 → L12", () => {
    expect(requiredLevelForPosition(1)).toBe(1);
    expect(requiredLevelForPosition(3)).toBe(1);
    expect(requiredLevelForPosition(4)).toBe(2);
    expect(requiredLevelForPosition(5)).toBe(2);
    expect(requiredLevelForPosition(6)).toBe(3);
    expect(requiredLevelForPosition(7)).toBe(3);
    expect(requiredLevelForPosition(24)).toBe(12);
    expect(requiredLevelForPosition(25)).toBe(12);
    for (let pos = 1; pos <= CATALOG_SIZE; pos++) {
      expect(unlockLevelForPosition(pos)).toBe(requiredLevelForPosition(pos));
      expect(availableCount(requiredLevelForPosition(pos))).toBeGreaterThanOrEqual(Math.min(pos, 25));
      if (pos > 3) expect(availableCount(requiredLevelForPosition(pos) - 1)).toBeLessThan(pos);
    }
  });

  it("lists the 2-object tiers introduced at each level", () => {
    expect(positionsUnlockedAtLevel(1)).toBeNull();
    expect(positionsUnlockedAtLevel(2)).toEqual([4, 5]);
    expect(positionsUnlockedAtLevel(3)).toEqual([6, 7]);
    expect(positionsUnlockedAtLevel(12)).toEqual([24, 25]);
    expect(positionsUnlockedAtLevel(13)).toBeNull();
  });

  it("derives the approved tier list from position rules", () => {
    const tiers: Record<number, string[]> = {
      1: ["Moon", "Jupiter", "Sirius"],
      2: ["Saturn", "Orion"],
      3: ["Mars", "Orion Nebula"],
      4: ["Venus", "Pleiades"],
      5: ["Betelgeuse", "Andromeda Galaxy"],
      6: ["Polaris", "Ursa Major"],
      7: ["Mercury", "Hercules Cluster"],
      8: ["Neptune", "Ring Nebula"],
      9: ["Uranus", "Lagoon Nebula"],
      10: ["Cassiopeia", "Whirlpool Galaxy"],
      11: ["Scorpius", "Sun"],
      12: ["Sagittarius A*", "M87*"],
    };
    const expectedIds: Record<number, string[]> = {
      1: ["moon", "jupiter", "sirius"],
      2: ["saturn", "orion"],
      3: ["mars", "orion-nebula"],
      4: ["venus", "pleiades"],
      5: ["betelgeuse", "andromeda-galaxy"],
      6: ["polaris", "ursa-major"],
      7: ["mercury", "hercules-cluster"],
      8: ["neptune", "ring-nebula"],
      9: ["uranus", "lagoon-nebula"],
      10: ["cassiopeia", "whirlpool-galaxy"],
      11: ["scorpius", "sun"],
      12: ["sagittarius-a-star", "m87-black-hole"],
    };
    for (let level = 1; level <= 12; level++) {
      expect(tiers[level].length).toBe(expectedIds[level].length);
      const positions = Array.from({ length: CATALOG_SIZE }, (_, i) => i + 1).filter(
        (p) => requiredLevelForPosition(p) === level,
      );
      expect(positions.length).toBe(level === 1 ? 3 : 2);
    }
  });
});

describe("level progress summaries", () => {
  it("computes in-level progress and XP to the next level", () => {
    const p = computeLevelProgress(300);
    expect(p.level).toBe(2);
    expect(p.title).toBe("Night Watcher");
    expect(p.levelStartXp).toBe(200);
    expect(p.nextLevelXp).toBe(400);
    expect(p.xpIntoLevel).toBe(100);
    expect(p.xpForNextLevel).toBe(200);
    expect(p.xpToNextLevel).toBe(100);
    expect(p.progress).toBeCloseTo(0.5, 10);
    expect(p.progressPercent).toBe(50);
    expect(p.isMaxCatalogLevel).toBe(false);
  });

  it("handles 0 XP, negative input and max level", () => {
    const zero = computeLevelProgress(0);
    expect(zero.level).toBe(1);
    expect(zero.title).toBe("Sky Novice");
    expect(zero.xpToNextLevel).toBe(200);
    expect(zero.progress).toBe(0);

    const neg = computeLevelProgress(-40);
    expect(neg.totalXp).toBe(0);

    const max = computeLevelProgress(2500);
    expect(max.level).toBe(13);
    expect(max.title).toBe("Master of the Sky");
    expect(max.isMaxCatalogLevel).toBe(true);
    expect(max.levelStartXp).toBe(2400);
    expect(max.xpToNextLevel).toBe(100);
  });

  it("gives every level 1–14 a title", () => {
    for (let level = 1; level <= 14; level++) {
      expect(levelTitle(level).length).toBeGreaterThan(3);
    }
    expect(levelTitle(1)).toBe("Sky Novice");
    expect(levelTitle(13)).toBe("Master of the Sky");
  });
});

describe("badges", () => {
  it("defines exactly the seven approved badges", () => {
    expect(BADGE_CODES).toEqual([
      "first_light",
      "pathfinder",
      "deep_sky_explorer",
      "planetary_scholar",
      "perfect_five",
      "night_planner",
      "sky_storyteller",
    ]);
    expect(BADGES.map((b) => b.name)).toEqual([
      "First Light",
      "Pathfinder",
      "Deep Sky Explorer",
      "Planetary Scholar",
      "Perfect Five",
      "Night Planner",
      "Sky Storyteller",
    ]);
    for (const code of BADGE_CODES) expect(BADGE_BY_CODE[code].hint.length).toBeGreaterThan(5);
  });

  it("awards nothing for an empty profile", () => {
    expect(evaluateQuizBadges({ unlockedIds: [], unlockedCategories: [], bestScores: {} })).toEqual([]);
  });

  it("awards First Light on the first unlock, Perfect Five on a 5/5", () => {
    expect(
      evaluateQuizBadges({ unlockedIds: ["moon"], unlockedCategories: ["other"], bestScores: { moon: 4 } }),
    ).toEqual(["first_light"]);
    expect(
      evaluateQuizBadges({ unlockedIds: ["moon"], unlockedCategories: ["other"], bestScores: { moon: 5 } }),
    ).toEqual(["first_light", "perfect_five"]);
    // A 5/5 that happened before unlocking (impossible in practice) still never drops Perfect Five.
    expect(
      evaluateQuizBadges({ unlockedIds: ["moon"], unlockedCategories: ["other"], bestScores: { moon: 4, jupiter: 5 } }),
    ).toContain("perfect_five");
  });

  it("awards Pathfinder at five unlocks", () => {
    const four: BadgeCode[] = evaluateQuizBadges({
      unlockedIds: ["moon", "jupiter", "sirius", "saturn", "orion"].slice(0, 4),
      unlockedCategories: ["planets", "planets", "stars", "planets"],
      bestScores: {},
    });
    expect(four).not.toContain("pathfinder");
    const five = evaluateQuizBadges({
      unlockedIds: ["moon", "jupiter", "sirius", "saturn", "orion"],
      unlockedCategories: ["planets", "planets", "stars", "planets", "constellations"],
      bestScores: {},
    });
    expect(five).toEqual(["first_light", "pathfinder"]);
  });

  it("awards Deep Sky Explorer only when a nebula, a galaxy and a cluster are all unlocked", () => {
    expect(
      evaluateQuizBadges({
        unlockedIds: ["orion-nebula", "andromeda-galaxy"],
        unlockedCategories: ["nebulae", "galaxies"],
        bestScores: {},
      }),
    ).not.toContain("deep_sky_explorer");
    expect(
      evaluateQuizBadges({
        unlockedIds: ["orion-nebula", "andromeda-galaxy", "pleiades"],
        unlockedCategories: ["nebulae", "galaxies", "star-clusters"],
        bestScores: {},
      }),
    ).toContain("deep_sky_explorer");
  });

  it("awards Planetary Scholar only for all seven planets and Sky Storyteller for all four constellations", () => {
    const planets = ["mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune"];
    expect(
      evaluateQuizBadges({ unlockedIds: planets.slice(0, 6), unlockedCategories: Array(6).fill("planets"), bestScores: {} }),
    ).not.toContain("planetary_scholar");
    expect(
      evaluateQuizBadges({ unlockedIds: planets, unlockedCategories: Array(7).fill("planets"), bestScores: {} }),
    ).toContain("planetary_scholar");

    const constellations = ["orion", "ursa-major", "cassiopeia", "scorpius"];
    expect(
      evaluateQuizBadges({
        unlockedIds: constellations.slice(0, 3),
        unlockedCategories: Array(3).fill("constellations"),
        bestScores: {},
      }),
    ).not.toContain("sky_storyteller");
    expect(
      evaluateQuizBadges({ unlockedIds: constellations, unlockedCategories: Array(4).fill("constellations"), bestScores: {} }),
    ).toContain("sky_storyteller");
  });

  it("never awards Night Planner from quiz progress (it is event-driven)", () => {
    const all = evaluateQuizBadges({
      unlockedIds: ["a", "b", "c", "d", "e", "f"],
      unlockedCategories: ["planets", "planets", "planets", "planets", "planets", "planets"],
      bestScores: { a: 5, b: 5 },
    });
    expect(all).not.toContain("night_planner");
  });
});

describe("first-pass rules disclosure", () => {
  it("states every required rule in the pre-quiz notice", () => {
    const text = FIRST_PASS_NOTICE;
    expect(text).toMatch(/5 questions/i);
    expect(text).toMatch(/4\/5/);
    expect(text).toMatch(/first pass unlocks this object and awards \+100 XP/i);
    expect(text).toMatch(/if you pass on this first quiz, that first quiz is your first pass/i);
    expect(text).toMatch(/Retakes after passing are practice only and give no additional XP/i);
  });

  it("uses the exact acknowledgement label and exposes the notice as structured rules", () => {
    expect(FIRST_PASS_ACK_LABEL).toBe("I understand — Start quiz");
    expect(RULES_NOTICE).toEqual({
      questionCount: 5,
      passScore: 4,
      xpPerUnlock: 100,
      message: FIRST_PASS_NOTICE,
    });
    expect(FIRST_PASS_SHORT).toMatch(/practice only/i);
  });
});
