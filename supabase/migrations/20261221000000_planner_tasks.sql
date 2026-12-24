create table public.app_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'todo',
  priority text not null default 'medium',
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_tasks_title_length check (char_length(btrim(title)) between 1 and 120),
  constraint app_tasks_description_length check (
    description is null or char_length(description) <= 1000
  ),
  constraint app_tasks_status check (status in ('todo', 'in_progress', 'done')),
  constraint app_tasks_priority check (priority in ('low', 'medium', 'high'))
);

create index app_tasks_user_status_due_date_idx
  on public.app_tasks (user_id, status, due_date);

create trigger app_tasks_set_updated_at
before update on public.app_tasks
for each row execute function public.set_updated_at();

alter table public.app_tasks enable row level security;

revoke all on table public.app_tasks from public, anon, authenticated;
grant select, insert, update, delete on table public.app_tasks to authenticated;

create policy "Users can view their own tasks"
on public.app_tasks
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own tasks"
on public.app_tasks
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own tasks"
on public.app_tasks
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own tasks"
on public.app_tasks
for delete
to authenticated
using ((select auth.uid()) = user_id);
