-- Najm — profiles insert policy/backfill and safe integer cast in submit_object_quiz.
--
-- 1. Allows authenticated users to self-heal their own profile row (matching getProfile /
--    updateProfile upsert in src/lib/backend/supabase-server.ts).
-- 2. Backfills public.profiles for any auth.users accounts created before the
--    on_auth_user_created trigger was applied.
-- 3. Avoids a 22P02 cast error in submit_object_quiz if selectedIndex arrives as a JSON float
--    representing an integer (e.g. 1.0).

-- ---------------------------------------------------------------------------
-- 1. Profiles self-insert policy and grant
-- ---------------------------------------------------------------------------
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));

grant insert on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Backfill profiles for pre-trigger auth.users rows
-- ---------------------------------------------------------------------------
insert into public.profiles (id, display_name)
select
  u.id,
  nullif(left(trim(coalesce(u.raw_user_meta_data ->> 'display_name', '')), 60), '')
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Harden numeric -> integer casts in submit_object_quiz
-- ---------------------------------------------------------------------------
create or replace function public.submit_object_quiz(p_object_id text, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_obj public.catalog_objects%rowtype;
  v_prog public.user_object_progress%rowtype;
  v_total_before integer;
  v_level_before integer;
  v_total integer;
  v_level integer;
  v_score integer := 0;
  v_passed boolean := false;
  v_was_unlocked boolean := false;
  v_unlocked boolean := false;
  v_first_pass boolean := false;
  v_xp integer := 0;
  v_ledger integer;
  v_review jsonb;
  v_newly jsonb := '[]'::jsonb;
  v_new_badges text[];
  v_distinct_questions integer;
  v_available_gain integer;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED: Please sign in to continue.';
  end if;

  select * into v_obj from public.catalog_objects where id = p_object_id;
  if not found then
    raise exception 'NOT_FOUND: That catalog object does not exist.';
  end if;

  -- ---- Input validation -------------------------------------------------
  if p_answers is null or jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) <> 5 then
    raise exception 'INVALID_INPUT: Submit exactly 5 answers.';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_answers) a
    where jsonb_typeof(a) <> 'object'
       or coalesce(jsonb_typeof(a -> 'questionId'), '') <> 'string'
       or coalesce(jsonb_typeof(a -> 'selectedIndex'), '') <> 'number'
  ) then
    raise exception 'INVALID_INPUT: Each answer needs a questionId and a selectedIndex.';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_answers) a
    where (a ->> 'selectedIndex')::numeric not in (0, 1, 2, 3)
  ) then
    raise exception 'INVALID_INPUT: Invalid option selected.';
  end if;

  select count(distinct a ->> 'questionId') into v_distinct_questions
  from jsonb_array_elements(p_answers) a;
  if v_distinct_questions <> 5 then
    raise exception 'INVALID_INPUT: Each question must be answered exactly once.';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_answers) a
    where not exists (
      select 1 from public.quiz_questions q
      where q.object_id = p_object_id and q.id::text = a ->> 'questionId'
    )
  ) then
    raise exception 'INVALID_INPUT: Unknown question for this object.';
  end if;

  -- ---- Serialise submissions per user (XP, level-ups and badges span objects) ----
  perform 1 from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'UNAUTHENTICATED: Profile not found.';
  end if;

  insert into public.user_object_progress (user_id, object_id)
  values (v_uid, p_object_id)
  on conflict (user_id, object_id) do nothing;

  select * into v_prog
  from public.user_object_progress
  where user_id = v_uid and object_id = p_object_id
  for update;

  select coalesce(sum(amount), 0)::integer into v_total_before from public.xp_events where user_id = v_uid;
  v_level_before := public.xp_level(v_total_before);

  if v_obj.required_level > v_level_before then
    raise exception 'LEVEL_LOCKED: This object unlocks at Level %.', v_obj.required_level;
  end if;
  if v_prog.explored_at is null then
    raise exception 'NOT_EXPLORED: Open this object''s page before starting its quiz.';
  end if;

  v_was_unlocked := v_prog.unlocked_at is not null;

  -- ---- Grade against stored keys ---------------------------------------
  select count(*) into v_score
  from jsonb_array_elements(p_answers) a
  join public.quiz_questions q
    on q.object_id = p_object_id and q.id::text = a ->> 'questionId'
  where ((a ->> 'selectedIndex')::numeric)::integer = q.correct_index;
  v_passed := v_score >= 4;

  select jsonb_agg(
    jsonb_build_object(
      'questionId', q.id::text,
      'prompt', q.prompt,
      'options', q.options,
      'correctIndex', q.correct_index,
      'selectedIndex', ((a ->> 'selectedIndex')::numeric)::integer,
      'correct', (((a ->> 'selectedIndex')::numeric)::integer = q.correct_index),
      'explanation', q.explanation
    ) order by q.position
  )
  into v_review
  from public.quiz_questions q
  join jsonb_array_elements(p_answers) a on q.id::text = a ->> 'questionId'
  where q.object_id = p_object_id;

  update public.user_object_progress
  set attempts = attempts + 1,
      best_score = greatest(coalesce(best_score, 0), v_score),
      last_attempt_at = now()
  where user_id = v_uid and object_id = p_object_id;

  -- ---- First successful pass: unlock + ledger XP (at most once) ---------
  v_unlocked := v_was_unlocked;
  if v_passed and not v_was_unlocked then
    update public.user_object_progress
    set unlocked_at = now()
    where user_id = v_uid and object_id = p_object_id;
    v_unlocked := true;

    insert into public.xp_events (user_id, source_type, source_id, amount)
    values (v_uid, 'object_unlocked', p_object_id, 100)
    on conflict (user_id, source_type, source_id) do nothing
    returning amount into v_ledger;

    if v_ledger is not null then
      v_first_pass := true;
      v_xp := v_ledger;
    end if;
  end if;

  select coalesce(sum(amount), 0)::integer into v_total from public.xp_events where user_id = v_uid;
  v_level := public.xp_level(v_total);

  -- ---- Level-up: expose exactly the 2 objects of the new level ----------
  if v_level > v_level_before then
    v_available_gain := least(25, 3 + 2 * (v_level - 1)) - least(25, 3 + 2 * (v_level_before - 1));
    select coalesce(jsonb_agg(x.obj order by x.sort_order), '[]'::jsonb)
    into v_newly
    from (
      select jsonb_build_object('id', c.id, 'name', c.name, 'requiredLevel', c.required_level) as obj,
             c.sort_order
      from public.catalog_objects c
      where c.required_level = v_level
      order by c.sort_order
      limit greatest(v_available_gain, 0)
    ) x;
  end if;

  -- ---- Badges (same transaction) ----------------------------------------
  v_new_badges := public.award_quiz_badges(v_uid);

  return jsonb_build_object(
    'objectId', p_object_id,
    'score', v_score,
    'outOf', 5,
    'passed', v_passed,
    'answers', coalesce(v_review, '[]'::jsonb),
    'unlocked', v_unlocked,
    'firstPass', v_first_pass,
    'xpAwarded', v_xp,
    'leveledUp', v_level > v_level_before,
    'previousLevel', v_level_before,
    'newLevel', v_level,
    'newlyAvailable', v_newly,
    'newBadges', to_jsonb(v_new_badges),
    'totalXp', v_total,
    'level', v_level,
    'practiceOnly', v_was_unlocked
  );
end;
$$;

revoke all on function public.submit_object_quiz(text, jsonb) from public, anon;
grant execute on function public.submit_object_quiz(text, jsonb) to authenticated;
