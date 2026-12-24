create table public.app_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  title text not null,
  note text,
  event_date date not null,
  start_time time,
  end_time time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_events_title_length
    check (char_length(btrim(title)) between 1 and 80),
  constraint app_events_note_length check (note is null or char_length(note) <= 200),
  constraint app_events_end_time_needs_start
    check (end_time is null or start_time is not null),
  constraint app_events_end_after_start
    check (end_time is null or end_time > start_time)
);

create index app_events_user_date_idx on public.app_events (user_id, event_date, start_time);

create trigger app_events_set_updated_at
before update on public.app_events
for each row execute function public.set_updated_at();

alter table public.app_events enable row level security;

revoke all on table public.app_events from public, anon, authenticated;
grant select, insert, update, delete on table public.app_events to authenticated;

create policy "Users can view their own events"
on public.app_events
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own events"
on public.app_events
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own events"
on public.app_events
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own events"
on public.app_events
for delete
to authenticated
using ((select auth.uid()) = user_id);
