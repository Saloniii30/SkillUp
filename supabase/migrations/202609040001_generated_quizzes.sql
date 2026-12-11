-- Apply after 202608290001_skillup_schema.sql.
-- Answer keys and generation quotas are only accessible to server functions.
create table public.generated_quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  mode text not null check (mode in ('normal', 'topic', 'weak')),
  target_topic text,
  questions jsonb not null check (jsonb_typeof(questions) = 'array'),
  result jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.quiz_topic_mastery (
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  topic text not null,
  correct_answers integer not null default 0,
  total_answers integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, course_id, topic)
);

create table public.ai_request_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  window_start timestamptz not null,
  request_count integer not null,
  primary key (user_id, action, window_start)
);

alter table public.quiz_attempts
  add column generated_quiz_id uuid unique references public.generated_quizzes(id);

alter table public.generated_quizzes enable row level security;
alter table public.quiz_topic_mastery enable row level security;
alter table public.ai_request_usage enable row level security;

revoke all on public.generated_quizzes, public.ai_request_usage from anon, authenticated;
revoke all on public.quiz_topic_mastery from anon, authenticated;
grant select on public.quiz_topic_mastery to authenticated;
grant all on public.generated_quizzes, public.quiz_topic_mastery, public.ai_request_usage to service_role;
grant all on public.quiz_attempts, public.learning_activity to service_role;
grant select on public.lesson_progress to service_role;

create policy "read own verified mastery"
  on public.quiz_topic_mastery for select to authenticated
  using (auth.uid() = user_id);

-- Stop trusting scores or correctness sent by the browser.
revoke insert, update, delete on public.quiz_attempts, public.topic_mastery from authenticated;
revoke execute on function public.update_topic_mastery(text, jsonb) from public, anon, authenticated;

create index generated_quizzes_user_course_idx
  on public.generated_quizzes(user_id, course_id, created_at desc);

create or replace function public.consume_ai_quota(
  p_user_id uuid,
  p_action text,
  p_limit integer
) returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare
  used integer;
begin
  insert into ai_request_usage(user_id, action, window_start, request_count)
  values (p_user_id, p_action, date_trunc('hour', now()), 1)
  on conflict (user_id, action, window_start) do update
    set request_count = ai_request_usage.request_count + 1
    where ai_request_usage.request_count < p_limit
  returning request_count into used;
  return used is not null and used <= p_limit;
end;
$$;

-- One transaction locks the attempt, grades it, and writes its progress once.
-- Retrying after a lost network response returns the original saved result.
create or replace function public.grade_generated_quiz(
  p_user_id uuid,
  p_quiz_id uuid,
  p_selections jsonb
) returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  quiz generated_quizzes%rowtype;
  question jsonb;
  selection jsonb;
  answers jsonb := '[]'::jsonb;
  result_json jsonb;
  position integer := 0;
  correct_count integer := 0;
  is_correct boolean;
  chosen integer;
  finished_at timestamptz := now();
begin
  select * into quiz from generated_quizzes
  where id = p_quiz_id and user_id = p_user_id
  for update;

  if not found then
    raise exception 'Quiz not found' using errcode = 'P0002';
  end if;
  if quiz.result is not null then
    return quiz.result;
  end if;
  if p_selections is null or jsonb_typeof(p_selections) <> 'array' then
    raise exception 'Invalid answers' using errcode = '22023';
  end if;
  if jsonb_array_length(p_selections) <> jsonb_array_length(quiz.questions) then
    raise exception 'Answer every question' using errcode = '22023';
  end if;

  for question in select value from jsonb_array_elements(quiz.questions) loop
    selection := p_selections -> position;
    if jsonb_typeof(selection) <> 'number' or (selection::text) !~ '^[0-3]$' then
      raise exception 'Invalid answer option' using errcode = '22023';
    end if;
    chosen := (selection::text)::integer;
    is_correct := chosen = (question ->> 'correctOption')::integer;
    correct_count := correct_count + case when is_correct then 1 else 0 end;
    answers := answers || jsonb_build_array(jsonb_build_object(
      'questionId', position::text,
      'topic', question ->> 'topic',
      'level', (question ->> 'difficulty')::integer,
      'correct', is_correct,
      'selectedOption', chosen,
      'correctOption', (question ->> 'correctOption')::integer,
      'question', question ->> 'question',
      'options', question -> 'options',
      'explanation', question ->> 'explanation'
    ));

    insert into quiz_topic_mastery(
      user_id, course_id, topic, correct_answers, total_answers, updated_at
    ) values (
      p_user_id, quiz.course_id, question ->> 'topic',
      case when is_correct then 1 else 0 end, 1, finished_at
    ) on conflict (user_id, course_id, topic) do update set
      correct_answers = quiz_topic_mastery.correct_answers + excluded.correct_answers,
      total_answers = quiz_topic_mastery.total_answers + 1,
      updated_at = finished_at;
    position := position + 1;
  end loop;

  result_json := jsonb_build_object(
    'id', quiz.id,
    'course', quiz.course_id,
    'date', finished_at,
    'score', round(correct_count * 100.0 / position),
    'answers', answers,
    'source', 'generated'
  );

  insert into quiz_attempts(user_id, course_id, score, answers, completed_at, generated_quiz_id)
  values (
    p_user_id, quiz.course_id, round(correct_count * 100.0 / position),
    answers, finished_at, quiz.id
  );
  insert into learning_activity(user_id, activity_type, course_id, topic, created_at)
  values (p_user_id, 'quiz', quiz.course_id, quiz.target_topic, finished_at);
  update generated_quizzes set result = result_json, completed_at = finished_at
  where id = quiz.id;
  return result_json;
end;
$$;

revoke all on function public.consume_ai_quota(uuid, text, integer) from public, anon, authenticated;
revoke all on function public.grade_generated_quiz(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(uuid, text, integer) to service_role;
grant execute on function public.grade_generated_quiz(uuid, uuid, jsonb) to service_role;
