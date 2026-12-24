create table public.app_habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  name text not null,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_habits_name_length
    check (char_length(btrim(name)) between 1 and 80)
);

create index app_habits_user_idx on public.app_habits (user_id, is_archived);

create trigger app_habits_set_updated_at
before update on public.app_habits
for each row execute function public.set_updated_at();

create table public.app_habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  habit_id uuid not null references public.app_habits (id) on delete cascade,
  log_date date not null,
  created_at timestamptz not null default now(),
  constraint app_habit_logs_unique_day unique (habit_id, log_date)
);

create index app_habit_logs_user_idx on public.app_habit_logs (user_id, log_date);

alter table public.app_habits enable row level security;
alter table public.app_habit_logs enable row level security;

revoke all on table public.app_habits from public, anon, authenticated;
grant select, insert, update, delete on table public.app_habits to authenticated;

revoke all on table public.app_habit_logs from public, anon, authenticated;
grant select, insert, delete on table public.app_habit_logs to authenticated;

create policy "Users can view their own habits"
on public.app_habits
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own habits"
on public.app_habits
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own habits"
on public.app_habits
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own habits"
on public.app_habits
for delete
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can view their own habit logs"
on public.app_habit_logs
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own habit logs"
on public.app_habit_logs
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.app_habits
    where app_habits.id = habit_id and app_habits.user_id = (select auth.uid())
  )
);

create policy "Users can delete their own habit logs"
on public.app_habit_logs
for delete
to authenticated
using ((select auth.uid()) = user_id);
