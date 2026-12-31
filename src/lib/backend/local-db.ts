import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { LOCAL_SCHEMA_SQL } from "./local-schema";

/** Default on-disk location for the local backend database. */
export function defaultLocalDbPath(): string {
  return process.env.SKY_DB_PATH?.trim() || path.join(process.cwd(), ".data", "najm.db");
}

/** Open (and migrate) a local SQLite database. Used by the server runtime and by tests. */
export function openLocalDatabase(dbPath: string = defaultLocalDbPath()): DatabaseSync {
  if (dbPath !== ":memory:") {
    mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(LOCAL_SCHEMA_SQL);
  // Idempotent migration for existing local databases created before avatar_url was added.
  const columns = db.prepare("PRAGMA table_info(profiles)").all() as { name: string }[];
  if (!columns.some((col) => col.name === "avatar_url")) {
    db.exec("ALTER TABLE profiles ADD COLUMN avatar_url TEXT;");
  }
  return db;
}
