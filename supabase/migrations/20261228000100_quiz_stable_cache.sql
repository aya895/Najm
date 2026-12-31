-- Najm — deterministic quiz option order.
--
-- The quiz question bank and answer keys are static per object, so the public projection is
-- stable and cacheable: re-opening a quiz no longer re-shuffles the options. Per-user state
-- (xp, unlocks, attempts and best_score) still lives in user_object_progress and is never
-- shared or cached across users.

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
    select array_agg(i order by md5(q.id::text || ':' || i::text), i) as idxs
    from generate_series(0, 3) as i
  ) s
  where q.object_id = p_object_id;

  return jsonb_build_object(
    'objectId', p_object_id,
    'questions', coalesce(v_questions, '[]'::jsonb),
    'rulesNotice', c_rules
  );
end;
$$;

revoke all on function public.get_object_quiz(text) from public, anon;
grant execute on function public.get_object_quiz(text) to authenticated;
