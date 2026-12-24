create or replace function public.get_ai_usage_today()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select request_count
      from public.app_ai_daily_usage
      where user_id = (select auth.uid())
        and usage_date = (now() at time zone 'Asia/Jakarta')::date
    ),
    0
  );
$$;

revoke all on function public.get_ai_usage_today() from public, anon;
grant execute on function public.get_ai_usage_today() to authenticated;
