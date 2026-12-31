# Database

Najm ships with two interchangeable persistence backends behind the `SkyBackend` interface:

1. **Local SQLite** (default when no Supabase credentials are configured) — verified by the unit,
   integration and end-to-end suites.
2. **Supabase** (hosted PostgreSQL + Auth) — schema, RPCs, adapter and seed script are implemented
   but **not live-verified** in this environment (no hosted project credentials were available).

Backend selection is documented in `.env.example`: `SKY_BACKEND=local|supabase` forces a choice;
otherwise Supabase is used when both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
are present, and SQLite is used otherwise.

## Local SQLite backend

- Driver: Node's built-in `node:sqlite` (`DatabaseSync`), opened in WAL mode with a 5 s busy timeout.
- File: `.data/najm.db` (override with `SKY_DB_PATH`); created and migrated on first use by
  `openLocalDatabase()` in `src/lib/backend/local-db.ts`. `.data/` is git-ignored.
- Schema: `src/lib/backend/local-schema.ts` (`LOCAL_SCHEMA_VERSION = 1`).

### Tables

| Table | Purpose / notes |
| --- | --- |
| `users` | `id`, unique case-insensitive e-mail, `password_hash` (scrypt with per-user salt), `display_name`, `created_at`. |
| `sessions` | `token_hash` (SHA-256 of the opaque cookie token, primary key), `user_id`, `expires_at`, `created_at`. The cookie itself (`sky_session`) is HTTP-only and not stored. |
| `profiles` | One row per user: display name, location (`latitude`, `longitude`, `location_label`, `timezone`), `bortle_estimate` (1–9) and `bortle_source` (`user`/`dataset`), optional `birth_date`, `reminder_lead_minutes` (0–10080, default 60), `onboarded_at`, timestamps. |
| `catalog_objects` | Reference mirror of the 25 objects: `id`, `name`, `category`, `required_level` (1–12), `sort_order`. |
| `quiz_questions` | Server-only answer keys: `(object_id, position 0–4)` primary key, question `id`, `prompt`, JSON `options`, `correct_index` (0–3), `explanation`, `difficulty`. |
| `user_object_progress` | Per user/object: `explored_at` (viewed before quiz), `unlocked_at` (first pass), `best_score` (0–5), `attempts`, `last_attempt_at`. |
| `xp_events` | Append-only XP ledger: `source_type`, `source_id`, `amount`, with `UNIQUE (user_id, source_type, source_id)` so each first pass awards +100 XP at most once. |
| `badges` | The seven badge definitions: `code`, `name`, `description`, `icon`, `criteria_note`. |
| `user_badges` | Awarded badges `(user_id, badge_code)` with `awarded_at`. |
| `favorite_objects` | `(user_id, object_id)` favorites with timestamp. |
| `saved_events` | `(user_id, event_key)` with a JSON `event_snapshot` (title, times, category, visibility basis) and `remind_at`. |
| `apod_cache` | Server-side cache of normalized NASA APOD payloads keyed by `apod_date`. |

Indexes exist on `xp_events(user_id)`, `user_object_progress(user_id)` and `sessions(user_id)`.
Relations use `ON DELETE CASCADE` from users.

### Seeding and lifecycle

- On first open, `local-seed.ts` syncs `catalog_objects`, `quiz_questions` and `badges` from
  `src/content` idempotently (upsert by primary key), so content edits apply on restart.
- Quiz question IDs are deterministic (`${objectId}-q${position + 1}`) and remain stable.
- Registration creates the user and an empty profile, then signs the visitor in by setting the
  `sky_session` cookie. Passwords are hashed with `crypto.scrypt` and compared with
  `crypto.timingSafeEqual`.
- `resolveViewer()` aggregates profile, progress rows, badges, favorites and XP totals into the
  `ProgressSummary` consumed by UI and server actions.

## Supabase backend

Files: `supabase/migrations/20261225000100_schema.sql` (tables, constraints, triggers, RLS, grants,
`xp_level`, `user_xp_totals` view) and `supabase/migrations/20261225000200_rpc.sql` (RPCs and grant
statements); adapter in `src/lib/backend/supabase-server.ts`; session refresh in `src/proxy.ts`;
seeding in `scripts/seed-supabase.ts`. Setup steps are in [`supabase/README.md`](../supabase/README.md).

### Tables

`profiles`, `catalog_objects`, `quiz_questions`, `user_object_progress`, `xp_events`, `badges`,
`user_badges`, `favorite_objects`, `saved_events`, `apod_cache` — mirroring the local schema with
PostgreSQL types, `auth.users` foreign keys, check constraints and an `on_auth_user_created` trigger
that inserts a `profiles` row from sign-up metadata.

### Row-level security and grants

- `quiz_questions` and `apod_cache`: RLS enabled with **no** client policies and no grants to `anon`
  or `authenticated`; only `service_role` and `SECURITY DEFINER` RPCs can read/write them.
- User-owned tables (`profiles`, `user_object_progress`, `xp_events`, `user_badges`,
  `favorite_objects`, `saved_events`): clients may read only rows where `auth.uid() = user_id`;
  direct writes are not granted — mutations go through RPCs.
- `catalog_objects` and `badges` are readable reference tables.

### RPCs (`SECURITY DEFINER`, `search_path` pinned)

| RPC | Responsibility |
| --- | --- |
| `record_object_view(object_id)` | Marks an available object as explored for the caller after checking its unlock level. |
| `get_object_quiz(object_id)` | Returns a shuffled five-question payload (no answer keys) only when the object is available at the caller's level and has been viewed. |
| `submit_object_quiz(object_id, answers)` | Canonicalizes answers server-side, computes the score, updates progress/attempts/best score, awards +100 XP once on first pass via the ledger unique constraint, unlocks the object, detects level-ups, returns newly available objects and awards badges — all in one transaction. |
| `get_my_progress()` | Aggregated progress summary for the caller. |
| Badge helpers | Internal functions used by the submission RPC to evaluate badge criteria. |

`xp_level(total_xp)` = `floor(total_xp / 200) + 1` in SQL matches
`src/lib/gamification/levels.ts`.

### Seeding

`npm run seed` (`scripts/seed-supabase.ts`) requires `NEXT_PUBLIC_SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY`. It validates content first, then upserts `catalog_objects`,
`quiz_questions` (keyed on `(object_id, position)` so question UUIDs stay stable) and `badges`,
removes stale rows, and verifies the expected counts (25 objects / 125 questions / 7 badges).

## Verification status

| Item | Verified? |
| --- | --- |
| Local schema creation/migration, seeding, auth, progress, XP ledger, favorites, saved events, APOD cache | Yes — unit tests, integration tests and the Playwright e2e suite run against local SQLite. |
| Supabase migrations, RLS policies, RPCs, adapter and seed script against a live project | **No** — never executed against a hosted Supabase instance in this environment. Treat as reviewed-by-inspection only until applied to a project and exercised. |
