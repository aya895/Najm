-- Najm — server-authoritative RPCs.
-- All functions are SECURITY DEFINER with a pinned search_path and are executable only by
-- `authenticated`. Errors use the convention 'CODE: human readable message' so the app's
-- Supabase adapter can map them onto typed BackendError codes.
--
-- JSON shapes returned by these RPCs match the TypeScript types in src/lib/backend/types.ts.

-- ---------------------------------------------------------------------------
-- Award all quiz-based badges for a user; returns the newly awarded badge codes.
-- Internal helper: execute is revoked from clients (called from submit_object_quiz).
-- ---------------------------------------------------------------------------
create or replace function public.award_quiz_badges(p_user_id uuid)
returns text[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new text[];
begin
  with unlocked as (
    select p.object_id, c.category, p.best_score
    from public.user_object_progress p
    join public.catalog_objects c on c.id = p.object_id
    where p.user_id = p_user_id and p.unlocked_at is not null
  ),
  earned as (
    select 'first_light' as code where (select count(*) from unlocked) >= 1
    union all
    select 'pathfinder' where (select count(*) from unlocked) >= 5
    union all
    select 'deep_sky_explorer'
      where exists (select 1 from unlocked where category = 'nebulae')
        and exists (select 1 from unlocked where category = 'galaxies')
        and exists (select 1 from unlocked where category = 'star-clusters')
    union all
    select 'planetary_scholar' where (select count(*) from unlocked where category = 'planets') >= 7
    union all
    select 'perfect_five' where exists (select 1 from unlocked where best_score >= 5)
    union all
    select 'sky_storyteller' where (select count(*) from unlocked where category = 'constellations') >= 4
  ),
  inserted as (
    insert into public.user_badges (user_id, badge_code, awarded_at)
    select p_user_id, code, now() from earned
    on conflict (user_id, badge_code) do nothing
    returning badge_code
  )
  select coalesce(array_agg(badge_code order by badge_code), array[]::text[]) into v_new from inserted;

  return v_new;
end;
$$;

-- ---------------------------------------------------------------------------
-- record_object_view(p_object_id): mark a level-available object as explored.
-- Locked objects return {available: false, requiredLevel} without writing anything.
-- ---------------------------------------------------------------------------
create or replace function public.record_object_view(p_object_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_obj public.catalog_objects%rowtype;
  v_total integer;
  v_level integer;
  v_row public.user_object_progress%rowtype;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED: Please sign in to continue.';
  end if;

  select * into v_obj from public.catalog_objects where id = p_object_id;
  if not found then
    raise exception 'NOT_FOUND: That catalog object does not exist.';
  end if;

  select coalesce(sum(amount), 0)::integer into v_total from public.xp_events where user_id = v_uid;
  v_level := public.xp_level(v_total);

  if v_obj.required_level > v_level then
    return jsonb_build_object(
      'available', false,
      'requiredLevel', v_obj.required_level,
      'explored', false,
      'unlocked', false
    );
  end if;

  insert into public.user_object_progress (user_id, object_id, explored_at)
  values (v_uid, p_object_id, now())
  on conflict (user_id, object_id) do update
    set explored_at = coalesce(public.user_object_progress.explored_at, excluded.explored_at);

  select * into v_row from public.user_object_progress where user_id = v_uid and object_id = p_object_id;

  return jsonb_build_object(
    'available', true,
    'requiredLevel', v_obj.required_level,
    'explored', v_row.explored_at is not null,
    'unlocked', v_row.unlocked_at is not null
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- get_object_quiz(p_object_id): public quiz projection (shuffled options, never the key).
-- ---------------------------------------------------------------------------
create or replace function public.get_object_quiz(p_object_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_obj public.catalog_objects%rowtype;
  v_total integer;
  v_level integer;
  v_explored timestamptz;
  v_questions jsonb;
  v_question_count integer;
  c_rules constant text := 'This quiz has 5 questions. Score 4/5 or higher to pass. Only your first pass unlocks this object and awards +100 XP — if you pass on this first quiz, that first quiz is your first pass. Retakes after passing are practice only and give no additional XP.';
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED: Please sign in to continue.';
  end if;

  select * into v_obj from public.catalog_objects where id = p_object_id;
  if not found then
    raise exception 'NOT_FOUND: That catalog object does not exist.';
  end if;

  select coalesce(sum(amount), 0)::integer into v_total from public.xp_events where user_id = v_uid;
  v_level := public.xp_level(v_total);
  if v_obj.required_level > v_level then
    raise exception 'LEVEL_LOCKED: This object unlocks at Level %.', v_obj.required_level;
  end if;

  select explored_at into v_explored
  from public.user_object_progress
  where user_id = v_uid and object_id = p_object_id;
  if v_explored is null then
    raise exception 'NOT_EXPLORED: Open this object''s page before starting its quiz.';
  end if;

  select count(*) into v_question_count from public.quiz_questions where object_id = p_object_id;
  if v_question_count <> 5 then
    raise exception 'PROVIDER_ERROR: This quiz is not fully configured yet.';
  end if;

  select jsonb_agg(
    jsonb_build_object(
      'id', q.id::text,
      'prompt', q.prompt,
      'difficulty', q.difficulty,
      'originalIndexes', s.idxs,
      'options', (
        select jsonb_agg(q.options ->> k order by ord)
        from unnest(s.idxs) with ordinality as t(k, ord)
      )
    ) order by q.position
  )
  into v_questions
  from public.quiz_questions q
  cross join lateral (
    select array_agg(i order by random()) as idxs from generate_series(0, 3) as i
  ) s
  where q.object_id = p_object_id;

  return jsonb_build_object(
    'objectId', p_object_id,
    'questions', coalesce(v_questions, '[]'::jsonb),
    'rulesNotice', c_rules
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- submit_object_quiz(p_object_id, p_answers): grade, unlock once, award XP once,
-- detect level-ups (2 newly available objects), award badges — all in one transaction.
--
-- p_answers: [{"questionId": "<uuid>", "selectedIndex": 0..3}, ...] (original option index)
-- Returns: {objectId, score, outOf, passed, answers[], unlocked, firstPass, xpAwarded,
--           leveledUp, previousLevel, newLevel, newlyAvailable[], newBadges[], totalXp,
--           level, practiceOnly}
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
  where (a ->> 'selectedIndex')::integer = q.correct_index;
  v_passed := v_score >= 4;

  select jsonb_agg(
    jsonb_build_object(
      'questionId', q.id::text,
      'prompt', q.prompt,
      'options', q.options,
      'correctIndex', q.correct_index,
      'selectedIndex', (a ->> 'selectedIndex')::integer,
      'correct', ((a ->> 'selectedIndex')::integer = q.correct_index),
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

-- ---------------------------------------------------------------------------
-- get_my_progress(): everything the Observatory needs in one round-trip.
-- ---------------------------------------------------------------------------
create or replace function public.get_my_progress()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_total integer;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED: Please sign in to continue.';
  end if;

  select coalesce(sum(amount), 0)::integer into v_total from public.xp_events where user_id = v_uid;

  return jsonb_build_object(
    'totalXp', v_total,
    'level', public.xp_level(v_total),
    'progress', coalesce((
      select jsonb_agg(jsonb_build_object(
        'objectId', p.object_id,
        'exploredAt', p.explored_at,
        'unlockedAt', p.unlocked_at,
        'bestScore', p.best_score,
        'attempts', p.attempts,
        'lastAttemptAt', p.last_attempt_at
      ) order by p.object_id)
      from public.user_object_progress p where p.user_id = v_uid
    ), '[]'::jsonb),
    'badgeCodes', coalesce((
      select jsonb_agg(b.badge_code order by b.awarded_at, b.badge_code)
      from public.user_badges b where b.user_id = v_uid
    ), '[]'::jsonb),
    'favoriteIds', coalesce((
      select jsonb_agg(f.object_id order by f.created_at)
      from public.favorite_objects f where f.user_id = v_uid
    ), '[]'::jsonb),
    'savedEventKeys', coalesce((
      select jsonb_agg(s.event_key order by s.created_at)
      from public.saved_events s where s.user_id = v_uid
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Function grants: RPCs are for signed-in users only.
-- ---------------------------------------------------------------------------

revoke all on function public.xp_level(integer) from public, anon;
grant execute on function public.xp_level(integer) to authenticated;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.award_night_planner() from public, anon, authenticated;
revoke all on function public.award_quiz_badges(uuid) from public, anon, authenticated;

revoke all on function public.record_object_view(text) from public, anon;
revoke all on function public.get_object_quiz(text) from public, anon;
revoke all on function public.submit_object_quiz(text, jsonb) from public, anon;
revoke all on function public.get_my_progress() from public, anon;

grant execute on function public.record_object_view(text) to authenticated;
grant execute on function public.get_object_quiz(text) to authenticated;
grant execute on function public.submit_object_quiz(text, jsonb) to authenticated;
grant execute on function public.get_my_progress() to authenticated;
