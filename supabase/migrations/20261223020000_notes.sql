create table public.app_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  title text,
  body text not null,
  note_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_notes_title_length
    check (title is null or char_length(btrim(title)) between 1 and 80),
  constraint app_notes_body_length
    check (char_length(btrim(body)) between 1 and 2000)
);

create index app_notes_user_date_idx on public.app_notes (user_id, note_date);

create trigger app_notes_set_updated_at
before update on public.app_notes
for each row execute function public.set_updated_at();

alter table public.app_notes enable row level security;

revoke all on table public.app_notes from public, anon, authenticated;
grant select, insert, update, delete on table public.app_notes to authenticated;

create policy "Users can view their own notes"
on public.app_notes
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own notes"
on public.app_notes
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own notes"
on public.app_notes
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own notes"
on public.app_notes
for delete
to authenticated
using ((select auth.uid()) = user_id);
