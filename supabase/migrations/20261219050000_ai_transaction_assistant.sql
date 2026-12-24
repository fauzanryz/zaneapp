alter table public.app_transactions
  add constraint app_transactions_user_id_id_key unique (user_id, id);

create table public.app_ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_ai_conversations_user_id_id_key unique (user_id, id),
  constraint app_ai_conversations_one_per_user_key unique (user_id)
);

create trigger app_ai_conversations_set_updated_at
before update on public.app_ai_conversations
for each row execute function public.set_updated_at();

create table public.app_ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  conversation_id uuid not null,
  request_id uuid not null,
  role text not null,
  content text not null,
  proposal jsonb,
  proposal_status text not null,
  transaction_id uuid references public.app_transactions (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint app_ai_messages_role
    check (role in ('user', 'assistant')),
  constraint app_ai_messages_content_length
    check (char_length(btrim(content)) between 1 and 1000),
  constraint app_ai_messages_proposal_object
    check (proposal is null or jsonb_typeof(proposal) = 'object'),
  constraint app_ai_messages_proposal_status
    check (proposal_status in ('not_applicable', 'pending', 'confirmed', 'declined')),
  constraint app_ai_messages_shape check (
    (role = 'user'
      and proposal is null
      and proposal_status = 'not_applicable'
      and transaction_id is null)
    or
    (role = 'assistant'
      and (
        (proposal is null
          and proposal_status = 'not_applicable'
          and transaction_id is null)
        or
        (proposal is not null
          and proposal_status in ('pending', 'declined')
          and transaction_id is null)
        or
        (proposal is not null
          and proposal_status = 'confirmed')
      ))
  ),
  constraint app_ai_messages_conversation_owner_fk
    foreign key (user_id, conversation_id)
    references public.app_ai_conversations (user_id, id)
    on delete cascade,
  constraint app_ai_messages_request_role_key
    unique (conversation_id, request_id, role)
);

create index app_ai_messages_conversation_created_at_idx
  on public.app_ai_messages (conversation_id, created_at, id);

create table public.app_ai_daily_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  usage_date date not null,
  request_count integer not null,
  constraint app_ai_daily_usage_count check (request_count between 1 and 10),
  primary key (user_id, usage_date)
);

alter table public.app_ai_conversations enable row level security;
alter table public.app_ai_messages enable row level security;
alter table public.app_ai_daily_usage enable row level security;

revoke all on table public.app_ai_conversations from public, anon, authenticated;
grant select, insert, delete on table public.app_ai_conversations to authenticated;
grant select on table public.app_ai_conversations, public.app_ai_messages to service_role;

create policy "Users can view their own AI conversation"
on public.app_ai_conversations
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own AI conversation"
on public.app_ai_conversations
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own AI conversation"
on public.app_ai_conversations
for delete
to authenticated
using ((select auth.uid()) = user_id);

revoke all on table public.app_ai_messages from public, anon, authenticated;
grant select on table public.app_ai_messages to authenticated;

create policy "Users can view their own AI messages"
on public.app_ai_messages
for select
to authenticated
using ((select auth.uid()) = user_id);

revoke all on table public.app_ai_daily_usage from public, anon, authenticated;

create function public.consume_ai_daily_request(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request_count integer;
begin
  if coalesce(auth.role(), '') <> 'service_role' or p_user_id is null then
    raise exception using errcode = '42501', message = 'Service authorization is required.';
  end if;

  insert into public.app_ai_daily_usage (user_id, usage_date, request_count)
  values (p_user_id, (now() at time zone 'Asia/Jakarta')::date, 1)
  on conflict (user_id, usage_date) do update
  set request_count = public.app_ai_daily_usage.request_count + 1
  where public.app_ai_daily_usage.request_count < 10
  returning request_count into v_request_count;

  return coalesce(v_request_count, 0);
end;
$$;

create function public.save_ai_exchange(
  p_user_id uuid,
  p_conversation_id uuid,
  p_request_id uuid,
  p_user_content text,
  p_assistant_content text,
  p_proposal jsonb
)
returns table (
  user_message_id uuid,
  assistant_message_id uuid,
  created_at timestamptz,
  proposal_status text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_message_id uuid;
  v_assistant_message_id uuid;
  v_created_at timestamptz := now();
  v_proposal_status text := case when p_proposal is null then 'not_applicable' else 'pending' end;
  v_existing_user_content text;
  v_existing_created_at timestamptz;
  v_existing_proposal_status text;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception using errcode = '42501', message = 'Service authorization is required.';
  end if;
  if p_user_id is null
    or p_conversation_id is null
    or p_request_id is null
    or p_user_content is null
    or char_length(btrim(p_user_content)) not between 1 and 1000
    or p_assistant_content is null
    or char_length(btrim(p_assistant_content)) not between 1 and 1000
    or p_proposal is not null and jsonb_typeof(p_proposal) <> 'object' then
    raise exception using errcode = '22023', message = 'Invalid AI conversation data.';
  end if;

  perform 1
  from public.app_ai_conversations as conversation
  where conversation.id = p_conversation_id
    and conversation.user_id = p_user_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'AI conversation not found.';
  end if;

  select
    user_message.id,
    assistant_message.id,
    user_message.content,
    assistant_message.created_at,
    assistant_message.proposal_status
  into
    v_user_message_id,
    v_assistant_message_id,
    v_existing_user_content,
    v_existing_created_at,
    v_existing_proposal_status
  from public.app_ai_messages as user_message
  left join public.app_ai_messages as assistant_message
    on assistant_message.conversation_id = user_message.conversation_id
    and assistant_message.request_id = user_message.request_id
    and assistant_message.role = 'assistant'
  where user_message.conversation_id = p_conversation_id
    and user_message.request_id = p_request_id
    and user_message.role = 'user';

  if v_user_message_id is not null then
    if v_assistant_message_id is null then
      raise exception using errcode = 'P0001', message = 'AI conversation exchange is incomplete.';
    end if;
    if v_existing_user_content <> btrim(p_user_content) then
      raise exception using errcode = '23505', message = 'AI request ID was already used.';
    end if;
    return query
      select
        v_user_message_id,
        v_assistant_message_id,
        v_existing_created_at,
        v_existing_proposal_status;
    return;
  end if;

  insert into public.app_ai_messages (
    user_id,
    conversation_id,
    request_id,
    role,
    content,
    proposal_status,
    created_at
  )
  values (
    p_user_id,
    p_conversation_id,
    p_request_id,
    'user',
    btrim(p_user_content),
    'not_applicable',
    v_created_at
  )
  returning id into v_user_message_id;

  insert into public.app_ai_messages (
    user_id,
    conversation_id,
    request_id,
    role,
    content,
    proposal,
    proposal_status,
    created_at
  )
  values (
    p_user_id,
    p_conversation_id,
    p_request_id,
    'assistant',
    btrim(p_assistant_content),
    p_proposal,
    v_proposal_status,
    v_created_at + interval '1 microsecond'
  )
  returning id into v_assistant_message_id;

  update public.app_ai_conversations as conversation
  set updated_at = v_created_at + interval '1 microsecond'
  where conversation.id = p_conversation_id
    and conversation.user_id = p_user_id;

  return query
    select
      v_user_message_id,
      v_assistant_message_id,
      v_created_at + interval '1 microsecond',
      v_proposal_status;
end;
$$;

create function public.confirm_ai_transaction_proposal(
  p_message_id uuid,
  p_wallet_id uuid,
  p_type text,
  p_amount numeric,
  p_category_id uuid,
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
  v_message public.app_ai_messages%rowtype;
  v_transaction public.app_transactions%rowtype;
  v_transaction_id uuid;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;
  if p_message_id is null
    or p_wallet_id is null
    or p_type is null
    or p_type not in ('income', 'expense')
    or p_amount is null
    or p_amount <= 0
    or p_amount <> trunc(p_amount)
    or p_amount > 999999999999
    or p_description is not null and char_length(p_description) > 500
    or p_occurred_at is null then
    raise exception using errcode = '22023', message = 'Invalid confirmed transaction.';
  end if;

  select message.*
  into v_message
  from public.app_ai_messages as message
  where message.id = p_message_id
    and message.user_id = v_user_id
    and message.role = 'assistant'
    and message.proposal is not null
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'AI proposal not found.';
  end if;

  if v_message.proposal_status = 'confirmed' then
    select transaction.*
    into v_transaction
    from public.app_transactions as transaction
    where transaction.id = v_message.transaction_id
      and transaction.user_id = v_user_id;

    if found
      and v_transaction.wallet_id = p_wallet_id
      and v_transaction.type = p_type
      and v_transaction.amount = p_amount
      and v_transaction.category_id is not distinct from p_category_id
      and v_transaction.description is not distinct from nullif(btrim(p_description), '')
      and v_transaction.occurred_at = p_occurred_at then
      return v_transaction.id;
    end if;
    raise exception using errcode = '23505', message = 'This AI proposal has already been confirmed.';
  end if;
  if v_message.proposal_status <> 'pending' then
    raise exception using errcode = 'P0001', message = 'This AI proposal is no longer pending.';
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
    p_wallet_id,
    p_category_id,
    p_type,
    p_amount,
    nullif(btrim(p_description), ''),
    p_occurred_at
  )
  returning id into v_transaction_id;

  update public.app_ai_messages as message
  set proposal_status = 'confirmed',
      transaction_id = v_transaction_id
  where message.id = p_message_id
    and message.user_id = v_user_id;

  return v_transaction_id;
end;
$$;

create function public.decline_ai_transaction_proposal(p_message_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_message public.app_ai_messages%rowtype;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;

  select message.*
  into v_message
  from public.app_ai_messages as message
  where message.id = p_message_id
    and message.user_id = v_user_id
    and message.role = 'assistant'
    and message.proposal is not null
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'AI proposal not found.';
  end if;
  if v_message.proposal_status = 'declined' then
    return true;
  end if;
  if v_message.proposal_status <> 'pending' then
    raise exception using errcode = 'P0001', message = 'This AI proposal is no longer pending.';
  end if;

  update public.app_ai_messages as message
  set proposal_status = 'declined'
  where message.id = p_message_id
    and message.user_id = v_user_id;

  return true;
end;
$$;

revoke all on function public.consume_ai_daily_request(uuid)
  from public, anon, authenticated;
revoke all on function public.save_ai_exchange(uuid, uuid, uuid, text, text, jsonb)
  from public, anon, authenticated;
revoke all on function public.confirm_ai_transaction_proposal(uuid, uuid, text, numeric, uuid, text, timestamptz)
  from public, anon, authenticated;
revoke all on function public.decline_ai_transaction_proposal(uuid)
  from public, anon, authenticated;
grant execute on function public.consume_ai_daily_request(uuid) to service_role;
grant execute on function public.save_ai_exchange(uuid, uuid, uuid, text, text, jsonb)
  to service_role;
grant execute on function public.confirm_ai_transaction_proposal(uuid, uuid, text, numeric, uuid, text, timestamptz)
  to authenticated;
grant execute on function public.decline_ai_transaction_proposal(uuid)
  to authenticated;
