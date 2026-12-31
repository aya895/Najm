-- Najm — schema, row level security, grants and core helpers.
-- Apply with `supabase db push`, the Supabase SQL editor, or `psql -f` in filename order.
-- Companion RPCs live in 20261225000200_rpc.sql; seed data is pushed by `npm run seed`.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 60),
  avatar_url text,
  latitude double precision check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude double precision check (longitude is null or (longitude >= -180 and longitude <= 180)),
  location_label text check (location_label is null or char_length(location_label) <= 120),
  timezone text,
  bortle_estimate smallint check (bortle_estimate is null or (bortle_estimate between 1 and 9)),
  bortle_source text check (bortle_source is null or bortle_source in ('user', 'dataset')),
  birth_date date check (birth_date is null or (birth_date >= date '1900-01-01' and birth_date <= current_date)),
  reminder_lead_minutes integer not null default 60 check (reminder_lead_minutes between 0 and 10080),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'One row per auth user. Created by the handle_new_user trigger; users may read/update only their own row.';

create table if not exists public.catalog_objects (
  id text primary key,
  name text not null,
  category text not null check (category in ('planets', 'stars', 'constellations', 'nebulae', 'galaxies', 'star-clusters', 'black-holes', 'other')),
  required_level smallint not null default 1 check (required_level between 1 and 12),
  sort_order integer not null unique
);

comment on table public.catalog_objects is 'Public catalog metadata mirrored from src/content/catalog.ts (versioned in the repo). Level tiers: 3 at level 1, then 2 per level (levels 2–12).';

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  object_id text not null references public.catalog_objects (id) on delete cascade,
  prompt text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  correct_index smallint not null check (correct_index between 0 and 3),
  explanation text not null,
  difficulty text not null check (difficulty in ('easy', 'medium')),
  position smallint not null check (position between 0 and 4),
  unique (object_id, position)
);

comment on table public.quiz_questions is 'SECURITY: answer keys (correct_index, explanation). No grants to anon/authenticated — readable only through SECURITY DEFINER RPCs.';

create table if not exists public.user_object_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  object_id text not null references public.catalog_objects (id) on delete cascade,
  explored_at timestamptz,
  unlocked_at timestamptz,
  best_score smallint check (best_score is null or (best_score between 0 and 5)),
  attempts integer not null default 0 check (attempts >= 0),
  last_attempt_at timestamptz,
  primary key (user_id, object_id)
);

create table if not exists public.xp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  source_type text not null check (source_type in ('object_unlocked')),
  source_id text not null,
  amount integer not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, source_type, source_id)
);

comment on table public.xp_events is 'Append-only XP ledger. The unique (user_id, source_type, source_id) key makes XP award idempotent; clients have SELECT only.';

create table if not exists public.badges (
  code text primary key,
  name text not null,
  description text not null,
  icon text not null,
  criteria_note text not null
);

create table if not exists public.user_badges (
  user_id uuid not null references auth.users (id) on delete cascade,
  badge_code text not null references public.badges (code),
  awarded_at timestamptz not null default now(),
  primary key (user_id, badge_code)
);

create table if not exists public.favorite_objects (
  user_id uuid not null references auth.users (id) on delete cascade,
  object_id text not null references public.catalog_objects (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, object_id)
);

create table if not exists public.saved_events (
  user_id uuid not null references auth.users (id) on delete cascade,
  event_key text not null check (char_length(event_key) between 3 and 160),
  event_snapshot jsonb not null check (jsonb_typeof(event_snapshot) = 'object'),
  remind_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, event_key)
);

create table if not exists public.apod_cache (
  apod_date date primary key,
  payload jsonb not null,
  fetched_at timestamptz not null default now()
);

comment on table public.apod_cache is 'Server-only cache of NASA APOD responses (service role). RLS enabled with no client policies or grants.';

-- ---------------------------------------------------------------------------
-- Core functions
-- ---------------------------------------------------------------------------

-- Single source of truth for the level curve (mirrored in src/lib/gamification/levels.ts).
create or replace function public.xp_level(p_xp integer)
returns integer
language sql
immutable
strict
as $$
  select (greatest(p_xp, 0) / 200) + 1;
$$;

comment on function public.xp_level(integer) is 'level = floor(totalXP / 200) + 1 (integer division, XP >= 0).';

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create a profile row for every new auth user (display_name from sign-up metadata).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 60), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Saving an event awards the Night Planner badge (idempotent).
create or replace function public.award_night_planner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_badges (user_id, badge_code)
  values (new.user_id, 'night_planner')
  on conflict (user_id, badge_code) do nothing;
  return new;
end;
$$;

drop trigger if exists saved_events_award_night_planner on public.saved_events;
create trigger saved_events_award_night_planner
  after insert on public.saved_events
  for each row execute function public.award_night_planner();

-- ---------------------------------------------------------------------------
-- Views
-- ---------------------------------------------------------------------------

create or replace view public.user_xp_totals
with (security_invoker = true) as
  select user_id, coalesce(sum(amount), 0)::integer as total_xp
  from public.xp_events
  group by user_id;

comment on view public.user_xp_totals is 'Per-user XP totals. security_invoker + RLS on xp_events means users only see their own row.';

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.catalog_objects enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.user_object_progress enable row level security;
alter table public.xp_events enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;
alter table public.favorite_objects enable row level security;
alter table public.saved_events enable row level security;
alter table public.apod_cache enable row level security;

-- profiles: read/update own row only (insert happens through the trigger).
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- catalog_objects & badges: public read-only reference data.
create policy catalog_objects_read on public.catalog_objects
  for select to anon, authenticated using (true);
create policy badges_read on public.badges
  for select to anon, authenticated using (true);

-- quiz_questions & apod_cache: RLS enabled, no policies = deny all for clients.

-- user_object_progress, xp_events, user_badges: read own rows only; writes happen in RPCs.
create policy user_object_progress_select_own on public.user_object_progress
  for select to authenticated using (user_id = (select auth.uid()));
create policy xp_events_select_own on public.xp_events
  for select to authenticated using (user_id = (select auth.uid()));
create policy user_badges_select_own on public.user_badges
  for select to authenticated using (user_id = (select auth.uid()));

-- favorites: own rows, direct CRUD.
create policy favorite_objects_select_own on public.favorite_objects
  for select to authenticated using (user_id = (select auth.uid()));
create policy favorite_objects_insert_own on public.favorite_objects
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy favorite_objects_delete_own on public.favorite_objects
  for delete to authenticated using (user_id = (select auth.uid()));

-- saved events: own rows, direct CRUD (insert trigger awards Night Planner).
create policy saved_events_select_own on public.saved_events
  for select to authenticated using (user_id = (select auth.uid()));
create policy saved_events_insert_own on public.saved_events
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy saved_events_update_own on public.saved_events
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy saved_events_delete_own on public.saved_events
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Table grants (explicit; do not rely on default privileges)
-- ---------------------------------------------------------------------------

revoke all on table
  public.profiles,
  public.catalog_objects,
  public.quiz_questions,
  public.user_object_progress,
  public.xp_events,
  public.badges,
  public.user_badges,
  public.favorite_objects,
  public.saved_events,
  public.apod_cache
from anon, authenticated;

grant select on public.catalog_objects to anon, authenticated;
grant select on public.badges to anon, authenticated;

grant select, update on public.profiles to authenticated;
grant select on public.user_object_progress to authenticated;
grant select on public.xp_events to authenticated;
grant select on public.user_badges to authenticated;
grant select, insert, delete on public.favorite_objects to authenticated;
grant select, insert, update, delete on public.saved_events to authenticated;

grant select on public.user_xp_totals to authenticated;

-- quiz_questions and apod_cache deliberately receive NO grants for anon/authenticated.

-- These migration functions run as the migration role; the API server uses the service role.
grant select, insert, update, delete on public.quiz_questions, public.apod_cache to service_role;
grant select, insert, update, delete on public.catalog_objects, public.badges to service_role;
