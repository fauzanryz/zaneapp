-- clear_completed_task_reminder_claim deletes from app_task_reminder_claims, a
-- table only service_role can touch. The trigger fires on the authenticated
-- user's UPDATE of app_tasks, so the function must run with definer rights.
create or replace function public.clear_completed_task_reminder_claim()
returns trigger
language plpgsql
security definer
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
