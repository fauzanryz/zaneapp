create or replace function public.confirm_ai_planner_proposal(p_message_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_updated integer;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;
  if p_message_id is null then
    raise exception using errcode = '22023', message = 'Message id is required.';
  end if;

  update public.app_ai_messages
     set proposal_status = 'confirmed'
   where id = p_message_id
     and user_id = v_user_id
     and role = 'assistant'
     and proposal_status = 'pending'
     and proposal is not null
     and proposal ->> 'kind' in ('task', 'event');

  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

revoke all on function public.confirm_ai_planner_proposal(uuid) from public, anon;
grant execute on function public.confirm_ai_planner_proposal(uuid) to authenticated;
