/**
 * Seeds the Supabase reference tables (catalog_objects, quiz_questions, badges) from the
 * versioned content in src/content. Idempotent: safe to re-run after content edits.
 *
 * Usage: `npm run seed`
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.
 * The service-role key is server-only — never expose it to the browser or commit it.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { CATALOG_OBJECTS } from "../src/content/catalog";
import { BADGES } from "../src/lib/gamification/badges";
import { validateCatalogContent } from "./validate-content";

/** Load `.env.local` then `.env` without overriding variables already set in the shell. */
function loadEnvFiles(): void {
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.join(process.cwd(), filename);
    if (!existsSync(filePath)) continue;
    const content = readFileSync(filePath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIndex = line.indexOf("=");
      if (eqIndex <= 0) continue;
      const key = line.slice(0, eqIndex).trim();
      let value = line.slice(eqIndex + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
}

async function main(): Promise<void> {
  loadEnvFiles();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Set both in .env.local or .env before running `npm run seed`.",
    );
    process.exit(1);
  }

  const validation = validateCatalogContent(CATALOG_OBJECTS, { checkImages: false });
  if (validation.errors.length > 0) {
    console.error(`Refusing to seed: content validation failed with ${validation.errors.length} error(s).`);
    for (const error of validation.errors) console.error(`  - ${error}`);
    process.exit(1);
  }
  if (validation.warnings.length > 0) {
    for (const warning of validation.warnings) console.warn(`  warning: ${warning}`);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Catalog metadata (public read-only reference table).
  const catalogRows = CATALOG_OBJECTS.map((object) => ({
    id: object.id,
    name: object.name,
    category: object.category,
    required_level: object.requiredLevel,
    sort_order: object.sortOrder,
  }));
  const { error: catalogError } = await supabase
    .from("catalog_objects")
    .upsert(catalogRows, { onConflict: "id" });
  if (catalogError) {
    if (catalogError.code === "PGRST205" || /schema cache/i.test(catalogError.message)) {
      throw new Error(
        `Supabase schema is not applied yet (${catalogError.message}). Apply the SQL files in supabase/migrations/ in filename order first, then re-run \`npm run seed\`.`,
      );
    }
    throw new Error(`catalog_objects upsert failed: ${catalogError.message}`);
  }

  // 2. Quiz questions (answer keys live only in Supabase; no client grants).
  // Rows are keyed by the unique (object_id, position) pair so question UUIDs stay stable
  // across re-seeds and previously recorded answers keep referring to the same row.
  const questionRows = CATALOG_OBJECTS.flatMap((object) =>
    object.quiz.map((question, position) => ({
      object_id: object.id,
      prompt: question.prompt,
      options: question.options,
      correct_index: question.correctIndex,
      explanation: question.explanation,
      difficulty: question.difficulty,
      position,
    })),
  );
  const { error: questionError } = await supabase
    .from("quiz_questions")
    .upsert(questionRows, { onConflict: "object_id,position" });
  if (questionError) throw new Error(`quiz_questions upsert failed: ${questionError.message}`);

  // Drop stale rows left behind by removed objects or shortened quizzes.
  const objectIds = CATALOG_OBJECTS.map((object) => object.id);
  const { error: staleObjectError } = await supabase
    .from("catalog_objects")
    .delete()
    .not("id", "in", `(${objectIds.map((id) => `"${id}"`).join(",")})`);
  if (staleObjectError) throw new Error(`catalog_objects cleanup failed: ${staleObjectError.message}`);

  for (const object of CATALOG_OBJECTS) {
    const { error: staleQuestionError } = await supabase
      .from("quiz_questions")
      .delete()
      .eq("object_id", object.id)
      .gte("position", object.quiz.length);
    if (staleQuestionError) throw new Error(`quiz_questions cleanup failed: ${staleQuestionError.message}`);
  }

  // 3. Badge definitions (public read-only reference table).
  const badgeRows = BADGES.map((badge) => ({
    code: badge.code,
    name: badge.name,
    description: badge.description,
    icon: badge.icon,
    criteria_note: badge.hint,
  }));
  const { error: badgeError } = await supabase.from("badges").upsert(badgeRows, { onConflict: "code" });
  if (badgeError) throw new Error(`badges upsert failed: ${badgeError.message}`);

  // 4. Verify counts so a partial/permission-blocked seed fails loudly.
  const [{ count: catalogCount, error: countError }, { count: questionCount }, { count: badgeCount }] =
    await Promise.all([
      supabase.from("catalog_objects").select("id", { count: "exact", head: true }),
      supabase.from("quiz_questions").select("id", { count: "exact", head: true }),
      supabase.from("badges").select("code", { count: "exact", head: true }),
    ]);
  if (countError) throw new Error(`verification failed: ${countError.message}`);
  if (catalogCount !== CATALOG_OBJECTS.length) {
    throw new Error(`expected ${CATALOG_OBJECTS.length} catalog objects after seed, found ${catalogCount ?? 0}.`);
  }
  const expectedQuestions = CATALOG_OBJECTS.reduce((sum, object) => sum + object.quiz.length, 0);
  if (questionCount !== expectedQuestions) {
    throw new Error(`expected ${expectedQuestions} quiz questions after seed, found ${questionCount ?? 0}.`);
  }
  if (badgeCount !== BADGES.length) {
    throw new Error(`expected ${BADGES.length} badges after seed, found ${badgeCount ?? 0}.`);
  }

  console.log(
    `Seeded ${catalogCount} catalog objects, ${questionCount} quiz questions and ${badgeCount} badges into ${url}.`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
