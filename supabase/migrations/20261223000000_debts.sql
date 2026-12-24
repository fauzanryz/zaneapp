create table public.app_debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  direction text not null,
  counterparty text not null,
  amount numeric(14, 2) not null,
  due_date date,
  note text,
  is_settled boolean not null default false,
  settled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_debts_direction check (direction in ('payable', 'receivable')),
  constraint app_debts_counterparty_length
    check (char_length(btrim(counterparty)) between 1 and 80),
  constraint app_debts_note_length check (note is null or char_length(note) <= 200),
  constraint app_debts_positive_amount check (amount > 0),
  constraint app_debts_settled_at_consistent
    check ((is_settled and settled_at is not null) or (not is_settled and settled_at is null))
);

create index app_debts_user_id_idx on public.app_debts (user_id, is_settled, due_date);

create trigger app_debts_set_updated_at
before update on public.app_debts
for each row execute function public.set_updated_at();

alter table public.app_debts enable row level security;

revoke all on table public.app_debts from public, anon, authenticated;
grant select, insert, update, delete on table public.app_debts to authenticated;

create policy "Users can view their own debts"
on public.app_debts
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own debts"
on public.app_debts
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own debts"
on public.app_debts
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own debts"
on public.app_debts
for delete
to authenticated
using ((select auth.uid()) = user_id);
