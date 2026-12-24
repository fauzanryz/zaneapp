begin;

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    '00000000-0000-4000-8000-000000000101',
    'authenticated',
    'authenticated',
    'planner-rls-a@example.test',
    '',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-4000-8000-000000000102',
    'authenticated',
    'authenticated',
    'planner-rls-b@example.test',
    '',
    now(),
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  );

insert into public.app_tasks (id, user_id, title)
values
  (
    '00000000-0000-4000-8000-000000000201',
    '00000000-0000-4000-8000-000000000101',
    'A private task'
  ),
  (
    '00000000-0000-4000-8000-000000000202',
    '00000000-0000-4000-8000-000000000102',
    'B private task'
  );

insert into public.app_tasks (
  id,
  user_id,
  title,
  reminder_at,
  reminder_time,
  reminder_timezone
)
values (
  '00000000-0000-4000-8000-000000000204',
  '00000000-0000-4000-8000-000000000101',
  'Reminder task',
  now() + interval '1 day',
  '09:00',
  'Asia/Jakarta'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);

do $$
declare
  visible_count integer;
  insert_blocked boolean := false;
  token_read_blocked boolean := false;
  token_conflict_blocked boolean := false;
  service_rpc_blocked boolean := false;
begin
  select count(*) into visible_count
  from public.app_tasks
  where id = '00000000-0000-4000-8000-000000000201';
  if visible_count <> 1 then
    raise exception 'Owner A cannot read their task';
  end if;

  select count(*) into visible_count
  from public.app_tasks
  where id = '00000000-0000-4000-8000-000000000202';
  if visible_count <> 0 then
    raise exception 'Owner A can read Owner B task';
  end if;

  begin
    insert into public.app_tasks (user_id, title)
    values ('00000000-0000-4000-8000-000000000102', 'Forged owner task');
  exception
    when insufficient_privilege then
      insert_blocked := true;
  end;
  if not insert_blocked then
    raise exception 'Owner A inserted a task for Owner B';
  end if;

  perform public.register_app_push_token(
    'ExponentPushToken[owner-a-token]',
    'android'
  );
  begin
    perform count(*) from public.app_push_tokens;
  exception
    when insufficient_privilege then
      token_read_blocked := true;
  end;
  if not token_read_blocked then
    raise exception 'Authenticated clients can read push tokens';
  end if;

  begin
    perform public.claim_due_task_reminders(1);
  exception
    when insufficient_privilege then
      service_rpc_blocked := true;
  end;
  if not service_rpc_blocked then
    raise exception 'Authenticated user invoked the service-only reminder RPC';
  end if;

  update public.app_tasks
  set status = 'done'
  where id = '00000000-0000-4000-8000-000000000204';
  if exists (
    select 1 from public.app_tasks
    where id = '00000000-0000-4000-8000-000000000204'
      and reminder_at is not null
  ) then
    raise exception 'Completing a task did not clear its reminder';
  end if;

  update public.app_tasks
  set title = 'Changed by another owner'
  where id = '00000000-0000-4000-8000-000000000202';
  delete from public.app_tasks
  where id = '00000000-0000-4000-8000-000000000202';

  insert into public.app_tasks (id, user_id, title)
  values (
    '00000000-0000-4000-8000-000000000203',
    '00000000-0000-4000-8000-000000000101',
    'A created task'
  );
  update public.app_tasks
  set title = 'A updated task'
  where id = '00000000-0000-4000-8000-000000000203';
  delete from public.app_tasks
  where id = '00000000-0000-4000-8000-000000000203';

  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
  if public.unregister_app_push_token('ExponentPushToken[owner-a-token]') then
    raise exception 'Owner B removed Owner A push token';
  end if;
  begin
    perform public.register_app_push_token(
      'ExponentPushToken[owner-a-token]',
      'android'
    );
  exception
    when insufficient_privilege then
      token_conflict_blocked := true;
  end;
  if not token_conflict_blocked then
    raise exception 'Owner B claimed Owner A push token';
  end if;

  select count(*) into visible_count
  from public.app_tasks
  where id = '00000000-0000-4000-8000-000000000202';
  if visible_count <> 1 then
    raise exception 'Owner B cannot read their task';
  end if;
  select count(*) into visible_count
  from public.app_tasks
  where id = '00000000-0000-4000-8000-000000000201';
  if visible_count <> 0 then
    raise exception 'Owner B can read Owner A task';
  end if;
end;
$$;

reset role;

do $$
begin
  if not exists (
    select 1 from public.app_tasks
    where id = '00000000-0000-4000-8000-000000000202'
      and title = 'B private task'
  ) then
    raise exception 'Cross-owner update or delete changed Owner B task';
  end if;
  if not exists (
    select 1 from public.app_push_tokens
    where expo_push_token = 'ExponentPushToken[owner-a-token]'
      and user_id = '00000000-0000-4000-8000-000000000101'
  ) then
    raise exception 'Cross-owner token operation changed Owner A token';
  end if;
end;
$$;

rollback;
