create table public.app_wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default 'Dompet utama',
  currency text not null default 'IDR',
  opening_balance numeric(14, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_wallets_name_length check (char_length(btrim(name)) between 1 and 80),
  constraint app_wallets_idr_only check (currency = 'IDR'),
  constraint app_wallets_nonnegative_opening_balance check (opening_balance >= 0),
  constraint app_wallets_one_per_user unique (user_id),
  constraint app_wallets_user_id_id_key unique (user_id, id)
);

create table public.app_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null,
  name text not null,
  created_at timestamptz not null default now(),
  constraint app_categories_type check (type in ('income', 'expense')),
  constraint app_categories_name_length check (char_length(btrim(name)) between 1 and 60),
  constraint app_categories_user_type_name_key unique (user_id, type, name),
  constraint app_categories_user_id_type_key unique (user_id, id, type)
);

create table public.app_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  wallet_id uuid not null,
  category_id uuid,
  type text not null,
  amount numeric(14, 2) not null,
  description text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_transactions_type check (type in ('income', 'expense')),
  constraint app_transactions_positive_amount check (amount > 0),
  constraint app_transactions_description_length check (
    description is null or char_length(description) <= 500
  ),
  constraint app_transactions_wallet_owner_fk
    foreign key (user_id, wallet_id)
    references public.app_wallets (user_id, id)
    on delete cascade,
  constraint app_transactions_category_owner_type_fk
    foreign key (user_id, category_id, type)
    references public.app_categories (user_id, id, type)
);

create index app_transactions_user_occurred_at_idx
  on public.app_transactions (user_id, occurred_at desc);

create index app_transactions_user_wallet_occurred_at_idx
  on public.app_transactions (user_id, wallet_id, occurred_at desc);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger app_wallets_set_updated_at
before update on public.app_wallets
for each row execute function public.set_updated_at();

create trigger app_transactions_set_updated_at
before update on public.app_transactions
for each row execute function public.set_updated_at();

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.app_wallets (user_id)
  values (new.id);

  insert into public.app_categories (user_id, type, name)
  values
    (new.id, 'income', 'Gaji'),
    (new.id, 'income', 'Usaha'),
    (new.id, 'income', 'Bonus'),
    (new.id, 'income', 'Hadiah'),
    (new.id, 'income', 'Lainnya'),
    (new.id, 'expense', 'Makanan'),
    (new.id, 'expense', 'Transportasi'),
    (new.id, 'expense', 'Belanja'),
    (new.id, 'expense', 'Tagihan'),
    (new.id, 'expense', 'Kesehatan'),
    (new.id, 'expense', 'Pendidikan'),
    (new.id, 'expense', 'Hiburan'),
    (new.id, 'expense', 'Lainnya')
  on conflict (user_id, type, name) do nothing;

  return new;
end;
$$;

create trigger auth_user_create_finance_defaults
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.app_wallets (user_id)
select id
from auth.users
on conflict (user_id) do nothing;

insert into public.app_categories (user_id, type, name)
select users.id, defaults.type, defaults.name
from auth.users as users
cross join (
  values
    ('income', 'Gaji'),
    ('income', 'Usaha'),
    ('income', 'Bonus'),
    ('income', 'Hadiah'),
    ('income', 'Lainnya'),
    ('expense', 'Makanan'),
    ('expense', 'Transportasi'),
    ('expense', 'Belanja'),
    ('expense', 'Tagihan'),
    ('expense', 'Kesehatan'),
    ('expense', 'Pendidikan'),
    ('expense', 'Hiburan'),
    ('expense', 'Lainnya')
) as defaults(type, name)
on conflict (user_id, type, name) do nothing;

alter table public.app_wallets enable row level security;
alter table public.app_categories enable row level security;
alter table public.app_transactions enable row level security;

revoke all on table public.app_wallets from public, anon, authenticated;
revoke all on table public.app_categories from public, anon, authenticated;
revoke all on table public.app_transactions from public, anon, authenticated;
grant select, update on table public.app_wallets to authenticated;
grant select on table public.app_categories to authenticated;
grant select, insert, update, delete on table public.app_transactions to authenticated;

create policy "Users can view their own wallet"
on public.app_wallets
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can update their own wallet"
on public.app_wallets
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can view their own categories"
on public.app_categories
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can view their own transactions"
on public.app_transactions
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own transactions"
on public.app_transactions
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own transactions"
on public.app_transactions
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own transactions"
on public.app_transactions
for delete
to authenticated
using ((select auth.uid()) = user_id);

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
