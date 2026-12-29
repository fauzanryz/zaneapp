-- Enable Supabase Realtime for per-user tables so clients can refresh live.
-- Publication is guarded so this migration is safe to re-run.
do $$
declare
  target text;
  tables text[] := array[
    'app_wallets',
    'app_categories',
    'app_transactions',
    'app_wallet_transfers',
    'app_budgets',
    'app_savings_goals',
    'app_debts',
    'app_recurring_transactions',
    'app_recurring_occurrences',
    'app_tasks',
    'app_events',
    'app_notes',
    'app_habits',
    'app_habit_logs',
    'app_prayer_settings'
  ];
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    return;
  end if;
  foreach target in array tables loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = target
    ) then
      execute format('alter publication supabase_realtime add table public.%I', target);
    end if;
  end loop;
end
$$;
