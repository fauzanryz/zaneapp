create extension if not exists btree_gist with schema extensions;

create table public.app_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  category_id uuid,
  category_type text not null default 'expense',
  category_key text generated always as (
    coalesce(category_id::text, 'uncategorized')
  ) stored,
  amount numeric(14, 2) not null,
  period_start date not null,
  period_end date not null,
  carry_over boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_budgets_positive_amount check (amount > 0),
  constraint app_budgets_valid_period check (period_start <= period_end),
  constraint app_budgets_expense_category check (category_type = 'expense'),
  constraint app_budgets_user_id_id_key unique (user_id, id),
  constraint app_budgets_category_owner_type_fk
    foreign key (user_id, category_id, category_type)
    references public.app_categories (user_id, id, type)
    on delete cascade,
  constraint app_budgets_no_overlapping_category_periods
    exclude using gist (
      user_id with =,
      category_key with =,
      daterange(period_start, period_end, '[]') with &&
    )
);

create trigger app_budgets_set_updated_at
before update on public.app_budgets
for each row execute function public.set_updated_at();

alter table public.app_budgets enable row level security;

revoke all on table public.app_budgets from public, anon, authenticated;
grant select, insert, update, delete on table public.app_budgets to authenticated;

create policy "Users can view their own budgets"
on public.app_budgets
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own budgets"
on public.app_budgets
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own budgets"
on public.app_budgets
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own budgets"
on public.app_budgets
for delete
to authenticated
using ((select auth.uid()) = user_id);
