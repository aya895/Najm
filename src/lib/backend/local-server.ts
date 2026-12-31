import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { seedLocalDatabase } from "./local-seed";
import { openLocalDatabase } from "./local-db";

type LocalDbState = { db: DatabaseSync; seeded: boolean; warnings: string[] };

const globalStore = globalThis as unknown as { __skyLocalDb?: LocalDbState };

/**
 * Process-wide local SQLite database (kept on globalThis so Next.js dev hot reloads reuse it).
 * Catalog content is synced on first use so catalog_objects/quiz_questions always match the
 * versioned content files.
 */
export async function getLocalDb(): Promise<DatabaseSync> {
  if (!globalStore.__skyLocalDb) {
    globalStore.__skyLocalDb = { db: openLocalDatabase(), seeded: false, warnings: [] };
  }
  const state = globalStore.__skyLocalDb;
  if (!state.seeded) {
    const { CATALOG_OBJECTS } = await import("@/content/catalog");
    state.warnings = seedLocalDatabase(state.db, CATALOG_OBJECTS);
    if (state.warnings.length > 0) {
      console.warn("[sky/local-backend] catalog seed warnings:\n - " + state.warnings.join("\n - "));
    }
    state.seeded = true;
  }
  return state.db;
}
