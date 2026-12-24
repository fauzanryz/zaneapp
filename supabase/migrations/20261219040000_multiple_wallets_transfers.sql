alter table public.app_wallets
  drop constraint app_wallets_one_per_user,
  add column is_archived boolean not null default false,
  alter column user_id set default auth.uid();

create unique index app_wallets_active_name_key
  on public.app_wallets (user_id, lower(btrim(name)))
  where not is_archived;

alter table public.app_transactions
  drop constraint app_transactions_wallet_owner_fk,
  add constraint app_transactions_wallet_owner_fk
    foreign key (user_id, wallet_id)
    references public.app_wallets (user_id, id)
    on delete cascade;

alter table public.app_recurring_transactions
  drop constraint app_recurring_transactions_wallet_owner_fk,
  add constraint app_recurring_transactions_wallet_owner_fk
    foreign key (user_id, wallet_id)
    references public.app_wallets (user_id, id)
    on delete cascade;

create table public.app_wallet_transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  from_wallet_id uuid not null,
  to_wallet_id uuid not null,
  amount numeric(14, 2) not null,
  description text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_wallet_transfers_positive_integer_amount
    check (amount > 0 and amount = trunc(amount)),
  constraint app_wallet_transfers_description_length
    check (description is null or char_length(description) <= 500),
  constraint app_wallet_transfers_distinct_wallets
    check (from_wallet_id <> to_wallet_id),
  constraint app_wallet_transfers_from_owner_fk
    foreign key (user_id, from_wallet_id)
    references public.app_wallets (user_id, id)
    on delete cascade,
  constraint app_wallet_transfers_to_owner_fk
    foreign key (user_id, to_wallet_id)
    references public.app_wallets (user_id, id)
    on delete cascade
);

create index app_wallet_transfers_user_occurred_at_idx
  on public.app_wallet_transfers (user_id, occurred_at desc);

create index app_wallet_transfers_from_wallet_idx
  on public.app_wallet_transfers (user_id, from_wallet_id);

create index app_wallet_transfers_to_wallet_idx
  on public.app_wallet_transfers (user_id, to_wallet_id);

create trigger app_wallet_transfers_set_updated_at
before update on public.app_wallet_transfers
for each row execute function public.set_updated_at();

alter table public.app_wallet_transfers enable row level security;

revoke all on table public.app_wallets from public, anon, authenticated;
grant select on table public.app_wallets to authenticated;
grant insert (name, opening_balance) on table public.app_wallets to authenticated;
grant update (name, opening_balance) on table public.app_wallets to authenticated;

create policy "Users can create their own wallets"
on public.app_wallets
for insert
to authenticated
with check ((select auth.uid()) = user_id);

revoke all on table public.app_wallet_transfers from public, anon, authenticated;
grant select, update (
  from_wallet_id,
  to_wallet_id,
  amount,
  description,
  occurred_at
), delete on table public.app_wallet_transfers to authenticated;

create policy "Users can view their own wallet transfers"
on public.app_wallet_transfers
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can update their own wallet transfers"
on public.app_wallet_transfers
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own wallet transfers"
on public.app_wallet_transfers
for delete
to authenticated
using ((select auth.uid()) = user_id);

create function public.ensure_active_transaction_wallet()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_is_archived boolean;
begin
  if tg_op = 'UPDATE' and new.wallet_id is not distinct from old.wallet_id then
    return new;
  end if;

  select wallet.is_archived
  into v_is_archived
  from public.app_wallets as wallet
  where wallet.id = new.wallet_id
    and wallet.user_id = new.user_id
  for share;

  if not found then
    raise exception using errcode = '23503', message = 'Wallet does not belong to this user.';
  end if;
  if v_is_archived then
    raise exception using errcode = '23514', message = 'Archived wallets cannot receive new transactions.';
  end if;

  return new;
end;
$$;

create trigger app_transactions_require_active_wallet
before insert or update of wallet_id on public.app_transactions
for each row execute function public.ensure_active_transaction_wallet();

create trigger app_recurring_transactions_require_active_wallet
before insert or update of wallet_id on public.app_recurring_transactions
for each row execute function public.ensure_active_transaction_wallet();

create function public.ensure_active_transfer_wallets()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_archived_count integer;
  v_is_archived boolean;
begin
  if new.from_wallet_id = new.to_wallet_id then
    raise exception using errcode = '23514', message = 'Source and destination wallets must differ.';
  end if;

  if tg_op = 'INSERT' then
    perform wallet.id
    from public.app_wallets as wallet
    where wallet.user_id = new.user_id
      and wallet.id in (new.from_wallet_id, new.to_wallet_id)
    order by wallet.id
    for share;

    select count(*)::integer
    into v_archived_count
    from public.app_wallets as wallet
    where wallet.user_id = new.user_id
      and wallet.id in (new.from_wallet_id, new.to_wallet_id)
      and wallet.is_archived;

    if v_archived_count > 0 then
      raise exception using errcode = '23514', message = 'Archived wallets cannot be used for new transfers.';
    end if;
  else
    if new.from_wallet_id is distinct from old.from_wallet_id then
      select wallet.is_archived
      into v_is_archived
      from public.app_wallets as wallet
      where wallet.user_id = new.user_id
        and wallet.id = new.from_wallet_id
      for share;

      if not found or v_is_archived then
        raise exception using errcode = '23514', message = 'The new source wallet must be active.';
      end if;
    end if;

    if new.to_wallet_id is distinct from old.to_wallet_id then
      select wallet.is_archived
      into v_is_archived
      from public.app_wallets as wallet
      where wallet.user_id = new.user_id
        and wallet.id = new.to_wallet_id
      for share;

      if not found or v_is_archived then
        raise exception using errcode = '23514', message = 'The new destination wallet must be active.';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger app_wallet_transfers_require_active_wallets
before insert or update of from_wallet_id, to_wallet_id on public.app_wallet_transfers
for each row execute function public.ensure_active_transfer_wallets();

create function public.create_wallet_transfer(
  p_transfer_id uuid,
  p_from_wallet_id uuid,
  p_to_wallet_id uuid,
  p_amount numeric,
  p_description text,
  p_occurred_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_existing public.app_wallet_transfers%rowtype;
  v_description text := nullif(btrim(p_description), '');
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;
  if p_transfer_id is null
    or p_from_wallet_id is null
    or p_to_wallet_id is null
    or p_from_wallet_id = p_to_wallet_id
    or p_amount is null
    or p_amount <= 0
    or p_amount <> trunc(p_amount)
    or p_description is not null and char_length(p_description) > 500
    or p_occurred_at is null then
    raise exception using errcode = '22023', message = 'Invalid transfer details.';
  end if;

  insert into public.app_wallet_transfers (
    id,
    user_id,
    from_wallet_id,
    to_wallet_id,
    amount,
    description,
    occurred_at
  )
  values (
    p_transfer_id,
    v_user_id,
    p_from_wallet_id,
    p_to_wallet_id,
    p_amount,
    v_description,
    p_occurred_at
  )
  on conflict (id) do nothing;

  select transfer.*
  into v_existing
  from public.app_wallet_transfers as transfer
  where transfer.id = p_transfer_id;

  if not found or v_existing.user_id <> v_user_id then
    raise exception using errcode = '42501', message = 'Transfer could not be created.';
  end if;
  if v_existing.from_wallet_id <> p_from_wallet_id
    or v_existing.to_wallet_id <> p_to_wallet_id
    or v_existing.amount <> p_amount
    or v_existing.description is distinct from v_description
    or v_existing.occurred_at <> p_occurred_at then
    raise exception using errcode = '23505', message = 'Transfer request ID was already used with different details.';
  end if;

  return p_transfer_id;
end;
$$;

create function public.set_wallet_archived(
  p_wallet_id uuid,
  p_is_archived boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_wallet public.app_wallets%rowtype;
  v_active_count integer;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;
  if p_is_archived is null then
    raise exception using errcode = '22023', message = 'Archive state is required.';
  end if;

  perform users.id
  from auth.users as users
  where users.id = v_user_id
  for update;

  select wallet.*
  into v_wallet
  from public.app_wallets as wallet
  where wallet.id = p_wallet_id
    and wallet.user_id = v_user_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Wallet not found.';
  end if;
  if v_wallet.is_archived = p_is_archived then
    return true;
  end if;

  if p_is_archived then
    select count(*)::integer
    into v_active_count
    from public.app_wallets as wallet
    where wallet.user_id = v_user_id
      and not wallet.is_archived;

    if v_active_count <= 1 then
      raise exception using errcode = 'P0001', message = 'At least one active wallet must remain.';
    end if;
    if exists (
      select 1
      from public.app_recurring_transactions as schedule
      where schedule.user_id = v_user_id
        and schedule.wallet_id = p_wallet_id
        and schedule.is_active
    ) then
      raise exception using errcode = 'P0001', message = 'Remove or move active recurring schedules before archiving this wallet.';
    end if;
  end if;

  update public.app_wallets as wallet
  set is_archived = p_is_archived
  where wallet.id = p_wallet_id
    and wallet.user_id = v_user_id;

  return true;
end;
$$;

create function public.delete_empty_wallet(p_wallet_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_wallet public.app_wallets%rowtype;
  v_active_count integer;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;

  perform users.id
  from auth.users as users
  where users.id = v_user_id
  for update;

  select wallet.*
  into v_wallet
  from public.app_wallets as wallet
  where wallet.id = p_wallet_id
    and wallet.user_id = v_user_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Wallet not found.';
  end if;
  if not v_wallet.is_archived then
    select count(*)::integer
    into v_active_count
    from public.app_wallets as wallet
    where wallet.user_id = v_user_id
      and not wallet.is_archived;

    if v_active_count <= 1 then
      raise exception using errcode = 'P0001', message = 'At least one active wallet must remain.';
    end if;
  end if;
  if v_wallet.opening_balance <> 0
    or exists (
      select 1
      from public.app_transactions as transaction
      where transaction.user_id = v_user_id
        and transaction.wallet_id = p_wallet_id
    )
    or exists (
      select 1
      from public.app_wallet_transfers as transfer
      where transfer.user_id = v_user_id
        and (transfer.from_wallet_id = p_wallet_id or transfer.to_wallet_id = p_wallet_id)
    )
    or exists (
      select 1
      from public.app_recurring_transactions as schedule
      where schedule.user_id = v_user_id
        and schedule.wallet_id = p_wallet_id
    ) then
    raise exception using errcode = 'P0001', message = 'Wallet has financial history or schedules and must be archived.';
  end if;

  delete from public.app_wallets as wallet
  where wallet.id = p_wallet_id
    and wallet.user_id = v_user_id;

  return true;
end;
$$;

revoke all on function public.ensure_active_transaction_wallet() from public, anon, authenticated;
revoke all on function public.ensure_active_transfer_wallets() from public, anon, authenticated;
revoke all on function public.create_wallet_transfer(uuid, uuid, uuid, numeric, text, timestamptz)
  from public, anon, authenticated;
revoke all on function public.set_wallet_archived(uuid, boolean)
  from public, anon, authenticated;
revoke all on function public.delete_empty_wallet(uuid)
  from public, anon, authenticated;
grant execute on function public.create_wallet_transfer(uuid, uuid, uuid, numeric, text, timestamptz)
  to authenticated;
grant execute on function public.set_wallet_archived(uuid, boolean)
  to authenticated;
grant execute on function public.delete_empty_wallet(uuid)
  to authenticated;
