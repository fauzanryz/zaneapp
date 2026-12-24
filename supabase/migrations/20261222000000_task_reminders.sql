create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

alter table public.app_tasks
  add column reminder_at timestamptz,
  add column reminder_time time,
  add column reminder_timezone text,
  add constraint app_tasks_reminder_fields check (
    (reminder_at is null and reminder_time is null and reminder_timezone is null)
    or (reminder_at is not null and reminder_time is not null and reminder_timezone is not null)
  ),
  add constraint app_tasks_done_without_reminder check (
    status <> 'done' or reminder_at is null
  );

create index app_tasks_due_reminders_idx
  on public.app_tasks (reminder_at)
  where reminder_at is not null and status <> 'done';

create table public.app_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  expo_push_token text not null unique,
  platform text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_push_tokens_platform check (platform in ('ios', 'android')),
  constraint app_push_tokens_format check (
    expo_push_token ~ '^(ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]+\]$'
  )
);

create index app_push_tokens_user_id_idx on public.app_push_tokens (user_id);

create trigger app_push_tokens_set_updated_at
before update on public.app_push_tokens
for each row execute function public.set_updated_at();

alter table public.app_push_tokens enable row level security;

revoke all on table public.app_push_tokens from public, anon, authenticated;
grant all on table public.app_push_tokens to service_role;

create table public.app_task_reminder_claims (
  task_id uuid primary key references public.app_tasks (id) on delete cascade,
  lease_until timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0)
);

alter table public.app_task_reminder_claims enable row level security;
revoke all on table public.app_task_reminder_claims from public, anon, authenticated;

create function public.register_app_push_token(
  p_expo_push_token text,
  p_platform text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
  registered_token_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  insert into public.app_push_tokens (user_id, expo_push_token, platform)
  values (current_user_id, p_expo_push_token, p_platform)
  on conflict (expo_push_token) do update
    set platform = excluded.platform,
        updated_at = now()
    where app_push_tokens.user_id = excluded.user_id
  returning id into registered_token_id;

  if registered_token_id is null then
    raise exception 'Push token is registered to another account.' using errcode = '42501';
  end if;
  return registered_token_id;
end;
$$;

create function public.unregister_app_push_token(p_expo_push_token text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
  deleted_rows integer;
begin
  if current_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  delete from public.app_push_tokens
  where user_id = current_user_id
    and expo_push_token = p_expo_push_token;

  get diagnostics deleted_rows = row_count;
  return deleted_rows = 1;
end;
$$;

create function public.validate_app_task_reminder()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.status = 'done' then
    new.reminder_at := null;
    new.reminder_time := null;
    new.reminder_timezone := null;
    return new;
  end if;

  if new.reminder_at is null then
    if new.reminder_time is not null or new.reminder_timezone is not null then
      raise exception 'Reminder date, time, and timezone must be set together.';
    end if;
    return new;
  end if;

  if new.reminder_time is null
     or new.reminder_timezone is null
     or length(new.reminder_timezone) > 64
     or not exists (
       select 1
       from pg_timezone_names
       where name = new.reminder_timezone
     ) then
    raise exception 'Task reminder schedule is invalid.';
  end if;

  if tg_op = 'INSERT' then
    if new.reminder_at <= now() then
      raise exception 'Task reminder must be scheduled in the future.';
    end if;
  elsif new.reminder_at is distinct from old.reminder_at
     or new.reminder_time is distinct from old.reminder_time
     or new.reminder_timezone is distinct from old.reminder_timezone then
    if new.reminder_at <= now() then
      raise exception 'Task reminder must be scheduled in the future.';
    end if;
  end if;

  return new;
end;
$$;

create trigger app_tasks_validate_reminder
before insert or update on public.app_tasks
for each row execute function public.validate_app_task_reminder();

create function public.clear_completed_task_reminder_claim()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.status = 'done' then
    delete from public.app_task_reminder_claims
    where task_id = new.id;
  end if;
  return new;
end;
$$;

create trigger app_tasks_clear_completed_reminder_claim
after update of status on public.app_tasks
for each row
when (new.status = 'done' and old.status is distinct from new.status)
execute function public.clear_completed_task_reminder_claim();

create function public.claim_due_task_reminders(p_limit integer)
returns table (task_id uuid, user_id uuid, reminder_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Service role required.' using errcode = '42501';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 100 then
    raise exception 'Reminder claim limit is invalid.';
  end if;

  return query
  with candidates as (
    select task.id
    from public.app_tasks as task
    where task.reminder_at <= now()
      and task.status <> 'done'
      and not exists (
        select 1
        from public.app_task_reminder_claims as claim
        where claim.task_id = task.id
          and claim.lease_until > now()
      )
    order by task.reminder_at
    for update of task skip locked
    limit p_limit
  ),
  claimed as (
    insert into public.app_task_reminder_claims (task_id, lease_until, attempts)
    select candidates.id, now() + interval '5 minutes', 1
    from candidates
    on conflict (task_id) do update
      set lease_until = excluded.lease_until,
          attempts = app_task_reminder_claims.attempts + 1
    returning app_task_reminder_claims.task_id
  )
  select task.id, task.user_id, task.reminder_at
  from public.app_tasks as task
  join claimed on claimed.task_id = task.id
  order by task.reminder_at;
end;
$$;

create function public.advance_task_reminder(p_task_id uuid, p_expected_at timestamptz)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_rows integer;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Service role required.' using errcode = '42501';
  end if;

  update public.app_tasks as task
  set reminder_at = (
    (
      (greatest(now(), p_expected_at) at time zone task.reminder_timezone)::date
      + 1
      + task.reminder_time
    ) at time zone task.reminder_timezone
  )
  where task.id = p_task_id
    and task.reminder_at = p_expected_at
    and task.status <> 'done';

  get diagnostics updated_rows = row_count;
  delete from public.app_task_reminder_claims where task_id = p_task_id;
  return updated_rows = 1;
end;
$$;

create function public.release_task_reminder(p_task_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_rows integer;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Service role required.' using errcode = '42501';
  end if;

  update public.app_task_reminder_claims
  set lease_until = now() + case
    when attempts >= 5 then interval '1 day'
    else interval '5 minutes'
  end
  where task_id = p_task_id;

  get diagnostics updated_rows = row_count;
  return updated_rows = 1;
end;
$$;

revoke all on function public.claim_due_task_reminders(integer) from public, anon, authenticated;
revoke all on function public.advance_task_reminder(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.release_task_reminder(uuid) from public, anon, authenticated;
revoke all on function public.register_app_push_token(text, text) from public, anon, authenticated;
revoke all on function public.unregister_app_push_token(text) from public, anon, authenticated;
grant execute on function public.claim_due_task_reminders(integer) to service_role;
grant execute on function public.advance_task_reminder(uuid, timestamptz) to service_role;
grant execute on function public.release_task_reminder(uuid) to service_role;
grant execute on function public.register_app_push_token(text, text) to authenticated;
grant execute on function public.unregister_app_push_token(text) to authenticated;

do $$
begin
  perform cron.unschedule(jobid)
  from cron.job
  where jobname = 'task-reminder-dispatch';

  perform cron.schedule(
    'task-reminder-dispatch',
    '* * * * *',
    $job$
      select net.http_post(
        url := (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'task_reminder_project_url'
        ) || '/functions/v1/task-reminder-dispatch',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'apikey', (
            select decrypted_secret
            from vault.decrypted_secrets
            where name = 'task_reminder_publishable_key'
          ),
          'Authorization', 'Bearer ' || (
            select decrypted_secret
            from vault.decrypted_secrets
            where name = 'task_reminder_cron_secret'
          )
        ),
        body := '{}'::jsonb
      )
      where exists (
        select 1 from vault.decrypted_secrets
        where name = 'task_reminder_project_url'
      )
        and exists (
          select 1 from vault.decrypted_secrets
          where name = 'task_reminder_publishable_key'
        )
        and exists (
          select 1 from vault.decrypted_secrets
          where name = 'task_reminder_cron_secret'
        );
    $job$
  );
end;
$$;
