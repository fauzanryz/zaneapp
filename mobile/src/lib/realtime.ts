import { getSupabaseClient } from '@/lib/supabase';

const REALTIME_TABLES = [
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
  'app_prayer_settings',
] as const;

export function subscribeUserRealtime(userId: string, onChange: () => void) {
  const supabase = getSupabaseClient();
  let channel = supabase.channel(`user-realtime-${userId}`);
  for (const table of REALTIME_TABLES) {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table, filter: `user_id=eq.${userId}` },
      onChange
    );
  }
  channel.subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}
