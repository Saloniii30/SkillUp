create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  xp integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_key text not null,
  course_id text not null,
  completed boolean not null default false,
  completed_at timestamptz, unique(user_id, lesson_key)
);
create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  assignment_key text not null,
  course_id text not null,
  answer text,
  project_url text,
  status text not null default 'submitted' check(status in ('draft','submitted','completed')),
  ai_feedback jsonb,
  submitted_at timestamptz not null default now(), unique(user_id, assignment_key)
);
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  score integer not null check(score between 0 and 100),
  answers jsonb not null default '[]',
  completed_at timestamptz not null default now()
);
create table if not exists public.topic_mastery (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  topic text not null,
  correct_answers integer not null default 0,
  total_answers integer not null default 0,
  mastery_level integer not null default 1 check(mastery_level between 1 and 3),
  updated_at timestamptz not null default now(), unique(user_id, course_id, topic)
);
create table if not exists public.learning_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_type text not null,
  course_id text,
  topic text,
  created_at timestamptz not null default now()
);
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text,
  lesson_key text,
  created_at timestamptz not null default now()
);
create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check(role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.topic_mastery enable row level security;
alter table public.learning_activity enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.lesson_progress to authenticated;
grant select, insert, update, delete on public.assignment_submissions to authenticated;
grant select, insert, update, delete on public.quiz_attempts to authenticated;
grant select, insert, update, delete on public.topic_mastery to authenticated;
grant select, insert, update, delete on public.learning_activity to authenticated;
grant select, insert, update, delete on public.ai_conversations to authenticated;
grant select, insert, update, delete on public.ai_messages to authenticated;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated using(auth.uid()=id) with check(auth.uid()=id);
do $$
declare
  t text;
begin
  foreach t in array array['lesson_progress','assignment_submissions','quiz_attempts','topic_mastery','learning_activity','ai_conversations','ai_messages'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end;
$$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.update_topic_mastery(p_course text,p_answers jsonb) returns void
language plpgsql security invoker set search_path=public as $$
declare
  item jsonb;
begin
  for item in select * from jsonb_array_elements(p_answers) loop
    insert into topic_mastery(user_id,course_id,topic,correct_answers,total_answers,mastery_level,updated_at)
    values(auth.uid(),p_course,item->>'topic',case when (item->>'correct')::boolean then 1 else 0 end,1,1,now())
    on conflict(user_id,course_id,topic) do update set
      correct_answers=topic_mastery.correct_answers+case when (item->>'correct')::boolean then 1 else 0 end,
      total_answers=topic_mastery.total_answers+1,
      mastery_level=greatest(1,least(3,case when (item->>'correct')::boolean then topic_mastery.mastery_level+1 else topic_mastery.mastery_level-1 end)),updated_at=now();
  end loop;
end;
$$;
grant execute on function public.update_topic_mastery(text,jsonb) to authenticated;

create index if not exists lesson_progress_user_idx on public.lesson_progress(user_id);
create index if not exists quiz_attempts_user_idx on public.quiz_attempts(user_id,completed_at desc);
create index if not exists topic_mastery_user_idx on public.topic_mastery(user_id,course_id);
create index if not exists learning_activity_user_idx on public.learning_activity(user_id,created_at desc);
