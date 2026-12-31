/**
 * Validates the versioned catalog content (25 objects, 125 questions) before seeding.
 * Run with `npm run validate:content`. Exits non-zero on any error.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { CATALOG_OBJECTS } from "../src/content/catalog";
import { CATEGORY_META, OBJECT_CATEGORIES, SOLAR_BODIES, type CatalogObject } from "../src/features/catalog/types";
import {
  availableCount,
  CATALOG_SIZE,
  MAX_CATALOG_REQUIRED_LEVEL,
  QUIZ_PASS_SCORE,
  QUIZ_QUESTION_COUNT,
  requiredLevelForPosition,
} from "../src/lib/gamification/levels";

export type ContentValidationOptions = {
  /** When true (default) every image.src must exist under public/. */
  checkImages?: boolean;
  /** Root used to resolve image paths (defaults to process.cwd()). */
  rootDir?: string;
};

export type ContentValidationResult = {
  errors: string[];
  warnings: string[];
  stats: {
    objects: number;
    questions: number;
    byCategory: Record<string, number>;
    byLevel: Record<number, number>;
  };
};

const EXPECTED_CATEGORY_COUNTS: Record<string, number> = {
  planets: 7,
  stars: 3,
  constellations: 4,
  nebulae: 3,
  galaxies: 2,
  "star-clusters": 2,
  "black-holes": 2,
  other: 2,
};

/** 1-based sort position → expected object id (the approved unlock tiers). */
export const EXPECTED_TIER_IDS: Record<number, string> = {
  1: "moon",
  2: "jupiter",
  3: "sirius",
  4: "saturn",
  5: "orion",
  6: "mars",
  7: "orion-nebula",
  8: "venus",
  9: "pleiades",
  10: "betelgeuse",
  11: "andromeda-galaxy",
  12: "polaris",
  13: "ursa-major",
  14: "mercury",
  15: "hercules-cluster",
  16: "neptune",
  17: "ring-nebula",
  18: "uranus",
  19: "lagoon-nebula",
  20: "cassiopeia",
  21: "whirlpool-galaxy",
  22: "scorpius",
  23: "sun",
  24: "sagittarius-a-star",
  25: "m87-black-hole",
};

function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function validateCatalogContent(
  objects: readonly CatalogObject[],
  options: ContentValidationOptions = {},
): ContentValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const checkImages = options.checkImages ?? true;
  const rootDir = options.rootDir ?? process.cwd();

  const byCategory: Record<string, number> = {};
  const byLevel: Record<number, number> = {};
  let questionCount = 0;

  if (objects.length !== CATALOG_SIZE) errors.push(`Expected ${CATALOG_SIZE} objects, found ${objects.length}.`);

  const seenIds = new Set<string>();
  const seenOrders = new Set<number>();
  const seenQuestionIds = new Set<string>();

  for (const object of objects) {
    const where = `Object "${object.id || "(missing id)"}"`;
    if (!object.id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(object.id)) errors.push(`${where}: id must be a lowercase URL slug.`);
    if (seenIds.has(object.id)) errors.push(`${where}: duplicate id.`);
    seenIds.add(object.id);
    if (!Number.isInteger(object.sortOrder) || object.sortOrder < 1 || object.sortOrder > CATALOG_SIZE) {
      errors.push(`${where}: sortOrder must be an integer 1–${CATALOG_SIZE}.`);
    }
    if (seenOrders.has(object.sortOrder)) errors.push(`${where}: duplicate sortOrder ${object.sortOrder}.`);
    seenOrders.add(object.sortOrder);

    if (!OBJECT_CATEGORIES.includes(object.category)) errors.push(`${where}: unknown category "${object.category}".`);
    byCategory[object.category] = (byCategory[object.category] ?? 0) + 1;
    byLevel[object.requiredLevel] = (byLevel[object.requiredLevel] ?? 0) + 1;

    for (const field of ["name", "tagline", "description", "distanceText", "constellation", "bestViewing", "observationTips"] as const) {
      if (typeof object[field] !== "string" || object[field].trim().length === 0) errors.push(`${where}: "${field}" is empty.`);
    }
    if (object.tagline.length > 180) warnings.push(`${where}: tagline is ${object.tagline.length} characters (keep hooks short).`);

    if (object.magnitude === null && !object.magnitudeNote?.trim()) {
      errors.push(`${where}: magnitude is null but no magnitudeNote explains why.`);
    }
    if (object.history !== undefined && object.history.trim().length < 20) {
      warnings.push(`${where}: history is very short — omit it if there is nothing documented.`);
    }

    if (!object.image || !object.image.src || !object.image.alt) {
      errors.push(`${where}: image.src and image.alt are required.`);
    } else {
      if (!object.image.src.startsWith("/images/catalog/")) {
        errors.push(`${where}: image.src should live under /images/catalog/ (got "${object.image.src}").`);
      }
      if (checkImages) {
        const diskPath = path.join(rootDir, "public", object.image.src.replace(/^\//, ""));
        if (!existsSync(diskPath)) errors.push(`${where}: image file is missing on disk (public${object.image.src}).`);
      }
      if (object.image.alt.length < 12) warnings.push(`${where}: image.alt is very short — describe the image for screen readers.`);
    }

    if (!Array.isArray(object.sources) || object.sources.length === 0) {
      errors.push(`${where}: at least one source is required.`);
    } else {
      for (const source of object.sources) {
        if (!source.label?.trim()) errors.push(`${where}: source label is empty.`);
        if (!isHttpUrl(source.url)) errors.push(`${where}: source URL is invalid ("${source.url}").`);
      }
    }

    // Sky anchor
    if (!object.sky) {
      errors.push(`${where}: missing sky anchor.`);
    } else if (object.sky.kind === "solar") {
      if (!(SOLAR_BODIES as readonly string[]).includes(object.sky.body)) errors.push(`${where}: unknown solar body "${object.sky.body}".`);
    } else if (object.sky.kind === "fixed") {
      if (!(object.sky.raDeg >= 0 && object.sky.raDeg < 360)) errors.push(`${where}: raDeg must be in [0, 360).`);
      if (!(object.sky.decDeg >= -90 && object.sky.decDeg <= 90)) errors.push(`${where}: decDeg must be in [-90, 90].`);
      if (!["star", "deep-sky", "marker"].includes(object.sky.renderAs)) errors.push(`${where}: invalid renderAs.`);
      if (!Number.isFinite(object.sky.magnitude)) errors.push(`${where}: sky.magnitude must be a number.`);
    } else {
      errors.push(`${where}: sky.kind must be "solar" or "fixed".`);
    }

    // Quiz
    if (!Array.isArray(object.quiz) || object.quiz.length !== QUIZ_QUESTION_COUNT) {
      errors.push(`${where}: expected exactly ${QUIZ_QUESTION_COUNT} quiz questions, found ${object.quiz?.length ?? 0}.`);
    } else {
      object.quiz.forEach((question, index) => {
        const qw = `${where} question ${index + 1}`;
        questionCount++;
        if (!question.id?.trim()) errors.push(`${qw}: missing id.`);
        else if (seenQuestionIds.has(question.id)) errors.push(`${qw}: duplicate question id "${question.id}".`);
        else seenQuestionIds.add(question.id);
        if (!question.prompt?.trim()) errors.push(`${qw}: prompt is empty.`);
        if (!Array.isArray(question.options) || question.options.length !== 4) {
          errors.push(`${qw}: needs exactly 4 options.`);
        } else {
          const trimmed = question.options.map((o) => o.trim());
          if (trimmed.some((o) => o.length === 0)) errors.push(`${qw}: options must not be empty.`);
          if (new Set(trimmed.map((o) => o.toLowerCase())).size !== 4) errors.push(`${qw}: options must be unique.`);
        }
        if (![0, 1, 2, 3].includes(question.correctIndex)) errors.push(`${qw}: correctIndex must be 0–3.`);
        if (!question.explanation?.trim()) errors.push(`${qw}: explanation is empty.`);
        if (question.difficulty !== "easy" && question.difficulty !== "medium") errors.push(`${qw}: difficulty must be easy or medium.`);
      });
      const correctPositions = object.quiz.map((q) => q.correctIndex);
      if (new Set(correctPositions).size === 1 && object.quiz.length >= 4) {
        warnings.push(`${where}: every correct answer is at index ${correctPositions[0]} — consider shuffling authored answers.`);
      }
    }
  }

  for (const category of OBJECT_CATEGORIES) {
    const expected = EXPECTED_CATEGORY_COUNTS[category];
    const actual = byCategory[category] ?? 0;
    if (actual !== expected) errors.push(`Category "${CATEGORY_META[category].plural}" has ${actual} objects, expected ${expected}.`);
  }
  for (const category of Object.keys(byCategory)) {
    if (!OBJECT_CATEGORIES.includes(category as (typeof OBJECT_CATEGORIES)[number])) {
      errors.push(`Unknown category "${category}".`);
    }
  }

  // Tier rules: exactly 3 at level 1, 2 per level for 2–12, and the approved ids at each position.
  const ordered = [...objects].sort((a, b) => a.sortOrder - b.sortOrder);
  for (let level = 1; level <= MAX_CATALOG_REQUIRED_LEVEL; level++) {
    const expected = availableCount(level) - (level === 1 ? 0 : availableCount(level - 1));
    const actual = byLevel[level] ?? 0;
    if (actual !== expected) errors.push(`Level ${level} has ${actual} objects, expected exactly ${expected}.`);
  }
  ordered.forEach((object, index) => {
    const position = index + 1;
    const expectedLevel = Math.min(requiredLevelForPosition(position), MAX_CATALOG_REQUIRED_LEVEL);
    if (object.requiredLevel !== expectedLevel) {
      errors.push(`Position ${position} (${object.id}): requiredLevel is ${object.requiredLevel}, expected ${expectedLevel}.`);
    }
    const expectedId = EXPECTED_TIER_IDS[position];
    if (expectedId && object.id !== expectedId) {
      errors.push(`Position ${position}: expected "${expectedId}" per the unlock tiers, found "${object.id}".`);
    }
  });

  // Related objects must exist.
  for (const object of objects) {
    for (const related of object.relatedIds ?? []) {
      if (!seenIds.has(related)) errors.push(`Object "${object.id}": relatedIds references unknown object "${related}".`);
      if (related === object.id) errors.push(`Object "${object.id}": relatedIds must not reference itself.`);
    }
  }

  // The pass mark must be achievable with the question count.
  if (!(QUIZ_PASS_SCORE > 0 && QUIZ_PASS_SCORE <= QUIZ_QUESTION_COUNT)) errors.push("Quiz pass score is out of range.");

  return { errors, warnings, stats: { objects: objects.length, questions: questionCount, byCategory, byLevel } };
}

function main(): void {
  const result = validateCatalogContent(CATALOG_OBJECTS);
  console.log(`Catalog: ${result.stats.objects} objects, ${result.stats.questions} questions`);
  console.log("By category:", JSON.stringify(result.stats.byCategory));
  console.log("By level:", JSON.stringify(result.stats.byLevel));
  if (result.warnings.length > 0) {
    console.log(`\n${result.warnings.length} warning(s):`);
    for (const warning of result.warnings) console.log("  ⚠ " + warning);
  }
  if (result.errors.length > 0) {
    console.error(`\n${result.errors.length} error(s):`);
    for (const error of result.errors) console.error("  ✖ " + error);
    process.exit(1);
  }
  console.log("\n✔ Content is valid.");
}

const isDirectRun = process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/validate-content.ts");
if (isDirectRun) main();
