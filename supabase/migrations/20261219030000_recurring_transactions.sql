create table public.app_recurring_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  wallet_id uuid not null,
  category_id uuid,
  type text not null,
  amount numeric(14, 2) not null,
  description text,
  frequency text not null,
  start_date date not null,
  end_date date,
  period_index integer not null default 0,
  next_occurrence date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_recurring_transactions_type
    check (type in ('income', 'expense')),
  constraint app_recurring_transactions_positive_amount check (
    amount > 0 and amount = trunc(amount)
  ),
  constraint app_recurring_transactions_description_length
    check (description is null or char_length(description) <= 500),
  constraint app_recurring_transactions_frequency
    check (frequency in ('weekly', 'monthly', 'yearly')),
  constraint app_recurring_transactions_period_index check (period_index >= 0),
  constraint app_recurring_transactions_valid_end_date
    check (end_date is null or start_date <= end_date),
  constraint app_recurring_transactions_active_next
    check ((is_active and next_occurrence is not null) or (not is_active and next_occurrence is null)),
  constraint app_recurring_transactions_user_id_id_key unique (user_id, id),
  constraint app_recurring_transactions_wallet_owner_fk
    foreign key (user_id, wallet_id)
    references public.app_wallets (user_id, id)
    on delete cascade,
  constraint app_recurring_transactions_category_owner_type_fk
    foreign key (user_id, category_id, type)
    references public.app_categories (user_id, id, type)
    on delete cascade
);

create index app_recurring_transactions_user_next_occurrence_idx
  on public.app_recurring_transactions (user_id, next_occurrence);

create trigger app_recurring_transactions_set_updated_at
before update on public.app_recurring_transactions
for each row execute function public.set_updated_at();

create function public.initialize_recurring_transaction()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.period_index := 0;
  new.next_occurrence := new.start_date;
  new.is_active := true;
  return new;
end;
$$;

create trigger app_recurring_transactions_initialize
before insert on public.app_recurring_transactions
for each row execute function public.initialize_recurring_transaction();

create table public.app_recurring_occurrences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  recurring_transaction_id uuid not null,
  occurrence_date date not null,
  status text not null,
  transaction_id uuid references public.app_transactions (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint app_recurring_occurrences_status
    check (status in ('created', 'skipped')),
  constraint app_recurring_occurrences_transaction
    check (status = 'created' or transaction_id is null),
  constraint app_recurring_occurrences_schedule_date_key
    unique (recurring_transaction_id, occurrence_date),
  constraint app_recurring_occurrences_schedule_owner_fk
    foreign key (user_id, recurring_transaction_id)
    references public.app_recurring_transactions (user_id, id)
    on delete cascade
);

alter table public.app_recurring_transactions enable row level security;
alter table public.app_recurring_occurrences enable row level security;

revoke all on table public.app_recurring_transactions from public, anon, authenticated;
grant select, delete on table public.app_recurring_transactions to authenticated;
grant insert (
  wallet_id,
  category_id,
  type,
  amount,
  description,
  frequency,
  start_date,
  end_date
) on table public.app_recurring_transactions to authenticated;
grant update (
  wallet_id,
  category_id,
  type,
  amount,
  description
) on table public.app_recurring_transactions to authenticated;
revoke all on table public.app_recurring_occurrences from public, anon, authenticated;

create policy "Users can view their own recurring transactions"
on public.app_recurring_transactions
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own recurring transactions"
on public.app_recurring_transactions
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own recurring transactions"
on public.app_recurring_transactions
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own recurring transactions"
on public.app_recurring_transactions
for delete
to authenticated
using ((select auth.uid()) = user_id);

create function public.recurring_occurrence_date(
  p_start_date date,
  p_frequency text,
  p_period_index integer
)
returns date
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_month_start date;
  v_last_day integer;
begin
  if p_start_date is null or p_period_index < 0 then
    raise exception using errcode = '22023', message = 'Invalid recurrence date arguments.';
  end if;

  if p_frequency = 'weekly' then
    return p_start_date + (p_period_index * 7);
  elsif p_frequency = 'monthly' then
    v_month_start := (
      date_trunc('month', p_start_date::timestamp)
      + make_interval(months => p_period_index)
    )::date;
  elsif p_frequency = 'yearly' then
    v_month_start := (
      date_trunc('month', p_start_date::timestamp)
      + make_interval(years => p_period_index)
    )::date;
  else
    raise exception using errcode = '22023', message = 'Unsupported recurrence frequency.';
  end if;

  v_last_day := extract(
    day from (v_month_start + interval '1 month' - interval '1 day')
  )::integer;

  return v_month_start + (
    least(extract(day from p_start_date)::integer, v_last_day) - 1
  );
end;
$$;

create function public.resolve_recurring_occurrence(
  p_schedule_id uuid,
  p_occurrence_date date,
  p_action text,
  p_occurred_at timestamptz default null
)
returns table (
  occurrence_status text,
  transaction_id uuid,
  next_occurrence date,
  schedule_active boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_schedule public.app_recurring_transactions%rowtype;
  v_existing_status text;
  v_existing_transaction_id uuid;
  v_transaction_id uuid;
  v_occurrence_status text;
  v_next_index integer;
  v_next_occurrence date;
  v_schedule_active boolean;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;
  if p_action is null or p_action not in ('create', 'skip') then
    raise exception using errcode = '22023', message = 'Invalid recurrence action.';
  end if;

  select schedule.*
  into v_schedule
  from public.app_recurring_transactions as schedule
  where schedule.id = p_schedule_id
    and schedule.user_id = v_user_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Recurring schedule not found.';
  end if;

  select occurrence.status, occurrence.transaction_id
  into v_existing_status, v_existing_transaction_id
  from public.app_recurring_occurrences as occurrence
  where occurrence.recurring_transaction_id = p_schedule_id
    and occurrence.occurrence_date = p_occurrence_date;

  if found then
    return query
      select
        v_existing_status,
        v_existing_transaction_id,
        v_schedule.next_occurrence,
        v_schedule.is_active;
    return;
  end if;

  if not v_schedule.is_active
    or v_schedule.next_occurrence is distinct from p_occurrence_date then
    raise exception using errcode = 'P0001', message = 'This occurrence is no longer pending.';
  end if;

  if p_action = 'create' then
    if p_occurred_at is null then
      raise exception using errcode = '22023', message = 'A transaction date is required.';
    end if;

    insert into public.app_transactions (
      user_id,
      wallet_id,
      category_id,
      type,
      amount,
      description,
      occurred_at
    )
    values (
      v_user_id,
      v_schedule.wallet_id,
      v_schedule.category_id,
      v_schedule.type,
      v_schedule.amount,
      v_schedule.description,
      p_occurred_at
    )
    returning id into v_transaction_id;

    v_occurrence_status := 'created';
  else
    v_transaction_id := null;
    v_occurrence_status := 'skipped';
  end if;

  insert into public.app_recurring_occurrences (
    user_id,
    recurring_transaction_id,
    occurrence_date,
    status,
    transaction_id
  )
  values (
    v_user_id,
    p_schedule_id,
    p_occurrence_date,
    v_occurrence_status,
    v_transaction_id
  );

  v_next_index := v_schedule.period_index + 1;
  v_next_occurrence := public.recurring_occurrence_date(
    v_schedule.start_date,
    v_schedule.frequency,
    v_next_index
  );
  v_schedule_active := v_schedule.end_date is null
    or v_next_occurrence <= v_schedule.end_date;

  if not v_schedule_active then
    v_next_occurrence := null;
  end if;

  update public.app_recurring_transactions as schedule
  set period_index = v_next_index,
      next_occurrence = v_next_occurrence,
      is_active = v_schedule_active
  where schedule.id = p_schedule_id
    and schedule.user_id = v_user_id;

  return query
    select v_occurrence_status, v_transaction_id, v_next_occurrence, v_schedule_active;
end;
$$;

revoke all on function public.recurring_occurrence_date(date, text, integer)
  from public, anon, authenticated;
revoke all on function public.initialize_recurring_transaction()
  from public, anon, authenticated;
revoke all on function public.resolve_recurring_occurrence(uuid, date, text, timestamptz)
  from public, anon, authenticated;
grant execute on function public.resolve_recurring_occurrence(uuid, date, text, timestamptz)
  to authenticated;
