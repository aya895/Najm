/**
 * SQLite schema for the built-in local backend (development / self-hosted mode).
 *
 * It mirrors the Supabase schema in `supabase/migrations/` so the same product rules
 * (level gate, XP ledger uniqueness, first-pass-only XP, badges) run in both backends.
 * Server-authoritative logic lives here and in `supabase/migrations/*_rpc.sql`.
 */
export const LOCAL_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  latitude REAL CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude REAL CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  location_label TEXT,
  timezone TEXT,
  bortle_estimate INTEGER CHECK (bortle_estimate IS NULL OR (bortle_estimate >= 1 AND bortle_estimate <= 9)),
  bortle_source TEXT CHECK (bortle_source IS NULL OR bortle_source IN ('user','dataset')),
  birth_date TEXT,
  reminder_lead_minutes INTEGER NOT NULL DEFAULT 60 CHECK (reminder_lead_minutes BETWEEN 0 AND 10080),
  onboarded_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS catalog_objects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  required_level INTEGER NOT NULL DEFAULT 1 CHECK (required_level BETWEEN 1 AND 12),
  sort_order INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  object_id TEXT NOT NULL REFERENCES catalog_objects(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position BETWEEN 0 AND 4),
  id TEXT NOT NULL,
  prompt TEXT NOT NULL,
  options TEXT NOT NULL,
  correct_index INTEGER NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
  explanation TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy','medium')),
  PRIMARY KEY (object_id, position)
);

CREATE TABLE IF NOT EXISTS user_object_progress (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  object_id TEXT NOT NULL REFERENCES catalog_objects(id) ON DELETE CASCADE,
  explored_at TEXT,
  unlocked_at TEXT,
  best_score INTEGER CHECK (best_score IS NULL OR best_score BETWEEN 0 AND 5),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_attempt_at TEXT,
  PRIMARY KEY (user_id, object_id)
);

CREATE TABLE IF NOT EXISTS xp_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  created_at TEXT NOT NULL,
  UNIQUE (user_id, source_type, source_id)
);

CREATE TABLE IF NOT EXISTS badges (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  criteria_note TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_badges (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_code TEXT NOT NULL REFERENCES badges(code),
  awarded_at TEXT NOT NULL,
  PRIMARY KEY (user_id, badge_code)
);

CREATE TABLE IF NOT EXISTS favorite_objects (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  object_id TEXT NOT NULL REFERENCES catalog_objects(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, object_id)
);

CREATE TABLE IF NOT EXISTS saved_events (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  event_snapshot TEXT NOT NULL,
  remind_at TEXT,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, event_key)
);

CREATE TABLE IF NOT EXISTS apod_cache (
  apod_date TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  fetched_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_xp_events_user ON xp_events(user_id);
CREATE INDEX IF NOT EXISTS idx_progress_user ON user_object_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`;

export const LOCAL_SCHEMA_VERSION = 1;
