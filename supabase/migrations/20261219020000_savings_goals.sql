create table public.app_savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  title text not null,
  target_amount numeric(14, 2) not null,
  current_amount numeric(14, 2) not null default 0,
  target_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_savings_goals_title_length
    check (char_length(btrim(title)) between 1 and 80),
  constraint app_savings_goals_positive_target check (target_amount > 0),
  constraint app_savings_goals_nonnegative_current check (current_amount >= 0)
);

create trigger app_savings_goals_set_updated_at
before update on public.app_savings_goals
for each row execute function public.set_updated_at();

alter table public.app_savings_goals enable row level security;

revoke all on table public.app_savings_goals from public, anon, authenticated;
grant select, insert, update, delete on table public.app_savings_goals to authenticated;

create policy "Users can view their own savings goals"
on public.app_savings_goals
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own savings goals"
on public.app_savings_goals
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own savings goals"
on public.app_savings_goals
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own savings goals"
on public.app_savings_goals
for delete
to authenticated
using ((select auth.uid()) = user_id);
