import type { DatabaseSync } from "node:sqlite";
import type { CatalogObject } from "@/features/catalog/types";
import { BADGES } from "@/lib/gamification/badges";
import {
  availableCount,
  CATALOG_SIZE,
  MAX_CATALOG_REQUIRED_LEVEL,
  requiredLevelForPosition,
} from "@/lib/gamification/levels";

/**
 * Sync catalog content into the local database: catalog_objects (with unlock tiers), the 125
 * quiz questions and badge definitions. Idempotent; run at startup / before seeding.
 * Returns a list of tier mismatches (empty when content matches the progression rules).
 */
export function seedLocalDatabase(db: DatabaseSync, objects: readonly CatalogObject[]): string[] {
  const warnings: string[] = [];
  const ordered = [...objects].sort((a, b) => a.sortOrder - b.sortOrder);

  db.exec("BEGIN IMMEDIATE");
  try {
    const upsertBadge = db.prepare(
      `INSERT INTO badges (code, name, description, icon, criteria_note) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (code) DO UPDATE SET name = excluded.name, description = excluded.description,
         icon = excluded.icon, criteria_note = excluded.criteria_note`,
    );
    for (const badge of BADGES) {
      upsertBadge.run(badge.code, badge.name, badge.description, badge.icon, badge.hint);
    }

    const upsertObject = db.prepare(
      `INSERT INTO catalog_objects (id, name, category, required_level, sort_order) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name, category = excluded.category,
         required_level = excluded.required_level, sort_order = excluded.sort_order`,
    );
    db.exec("DELETE FROM quiz_questions");
    const insertQuestion = db.prepare(
      `INSERT INTO quiz_questions (object_id, position, id, prompt, options, correct_index, explanation, difficulty)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    ordered.forEach((object, index) => {
      const position = index + 1;
      const expectedLevel = Math.min(requiredLevelForPosition(position), MAX_CATALOG_REQUIRED_LEVEL);
      if (object.requiredLevel !== expectedLevel) {
        warnings.push(
          `Object "${object.id}" at position ${position} has requiredLevel ${object.requiredLevel}, expected ${expectedLevel}.`,
        );
      }
      upsertObject.run(object.id, object.name, object.category, object.requiredLevel, object.sortOrder);
      object.quiz.forEach((question, qIndex) => {
        insertQuestion.run(
          object.id,
          qIndex,
          `${object.id}-q${qIndex + 1}`,
          question.prompt,
          JSON.stringify(question.options),
          question.correctIndex,
          question.explanation,
          question.difficulty,
        );
      });
    });

    if (ordered.length !== CATALOG_SIZE) {
      warnings.push(`Catalog has ${ordered.length} objects; expected ${CATALOG_SIZE}.`);
    }
    for (let level = 1; level <= MAX_CATALOG_REQUIRED_LEVEL; level++) {
      const actual = (
        db.prepare("SELECT COUNT(*) AS n FROM catalog_objects WHERE required_level = ?").get(level) as { n: number }
      ).n;
      const expected = availableCount(level) - (level === 1 ? 0 : availableCount(level - 1));
      if (actual < expected) {
        warnings.push(`Level ${level} has ${actual} objects, expected at least ${expected}.`);
      }
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return warnings;
}
