# Supabase backend

Najm runs on a built-in local SQLite backend out of the box. Supabase is the optional
hosted backend for production: cookie-based auth via `@supabase/ssr`, row-level security (RLS)
for direct reads, and `SECURITY DEFINER` RPCs for every progress/quiz/XP mutation so answer keys
and level gates are enforced on the server.

## 1. Create a project

1. Create a Supabase project (hosted or `supabase start` locally).
2. In **Project Settings → API**, copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` (server-only; used for seeding and the APOD cache)
3. Put them in `.env.local` (never commit this file):

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
   ```

   When both public Supabase variables are present, the app selects Supabase automatically.
   `SKY_BACKEND=local` forces SQLite; `SKY_BACKEND=supabase` forces Supabase.

## 2. Apply migrations

Migrations live in `supabase/migrations/` and must be applied in filename order:

1. `20261225000100_schema.sql` — tables, constraints, triggers, RLS policies, grants,
   `xp_level`, `user_xp_totals` view.
2. `20261225000200_rpc.sql` — `record_object_view`, `get_object_quiz`, `submit_object_quiz`,
   `get_my_progress`, badge helpers and function grants.
3. `20261228000000_apod_fallback_cache.sql` — index on `apod_cache(fetched_at desc)`.
4. `20261228000100_quiz_stable_cache.sql` — deterministic option ordering in `get_object_quiz`.
5. `20261231000100_profiles_insert_and_backfill.sql` — `profiles` self-insert RLS policy/grant,
   backfill for pre-trigger `auth.users` rows, and hardened integer casts in `submit_object_quiz`.

Apply with the Supabase CLI (`supabase link --project-ref <ref>` then `supabase db push`), or
paste each file into the Supabase SQL editor in order.

## 3. Seed reference data

```bash
npm run validate:content   # checks 25 objects / 125 questions / unlock tiers / images
npm run seed               # upserts catalog_objects, quiz_questions and badges via service role
```

The seed script is idempotent. It refuses to run if content validation fails and verifies the
row counts afterwards. Quiz question UUIDs stay stable across re-seeds because rows are upserted
on `(object_id, position)`.

## Security model

- `quiz_questions` (answer keys) and `apod_cache` have RLS enabled, no client policies, and no
  grants to `anon` or `authenticated`. Only `service_role` and the RPCs can read them.
- Clients can only read their own profile, progress, XP ledger, badges, favorites and saved
  events through RLS.
- XP is an append-only ledger with `unique (user_id, source_type, source_id)`, so a first pass
  can award `+100 XP` at most once. First-pass unlocks, level-up detection, "newly available"
  objects and badge awards all happen in one `submit_object_quiz` transaction.
- `xp_level(total_xp) = floor(total_xp / 200) + 1` in SQL mirrors
  `src/lib/gamification/levels.ts`.
- The proxy (`src/proxy.ts`) refreshes Supabase session cookies on navigation.

## Auth notes

- Sign-up passes `display_name` in user metadata; the `on_auth_user_created` trigger creates the
  matching `profiles` row.
- If **Confirm email** is enabled in Supabase Auth settings, sign-up returns
  `needsEmailConfirmation` and the UI asks the visitor to confirm before signing in.
- Add your deployed URL to **Authentication → URL Configuration** (Site URL and redirect URLs).

## Verification status

The Supabase SQL, adapter and seed script are provided, but the live hosted path has **not** been
exercised in this environment because no project credentials were available. Everything
documented as verified in the root `README.md` was tested against the local SQLite backend.
