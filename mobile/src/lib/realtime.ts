import type { RealtimeChannel } from '@supabase/supabase-js';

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

const listeners = new Set<() => void>();
let sharedChannel: RealtimeChannel | null = null;
let sharedUserId: string | null = null;
let channelCounter = 0;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function createChannel(userId: string) {
  try {
    channelCounter += 1;
    const supabase = getSupabaseClient();
    let channel = supabase.channel(`user-realtime-${userId}-${channelCounter}`);
    for (const table of REALTIME_TABLES) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter: `user_id=eq.${userId}` },
        notifyListeners
      );
    }
    channel.subscribe();
    return channel;
  } catch {
    return null;
  }
}

export function subscribeUserRealtime(userId: string, onChange: () => void) {
  if (!sharedChannel || sharedUserId !== userId) {
    if (sharedChannel) {
      void getSupabaseClient()
        .removeChannel(sharedChannel)
        .catch(() => undefined);
    }
    sharedUserId = userId;
    sharedChannel = createChannel(userId);
  }
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0 && sharedChannel) {
      const channel = sharedChannel;
      sharedChannel = null;
      sharedUserId = null;
      void getSupabaseClient()
        .removeChannel(channel)
        .catch(() => undefined);
    }
  };
}
