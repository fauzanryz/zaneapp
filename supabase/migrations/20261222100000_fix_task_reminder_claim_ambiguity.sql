-- claim_due_task_reminders RETURNS TABLE(task_id ...), so bare task_id references
-- collide with the PL/pgSQL output parameter. Prefer the table column.
create or replace function public.claim_due_task_reminders(p_limit integer)
returns table (task_id uuid, user_id uuid, reminder_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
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

revoke all on function public.claim_due_task_reminders(integer) from public, anon, authenticated;
grant execute on function public.claim_due_task_reminders(integer) to service_role;
