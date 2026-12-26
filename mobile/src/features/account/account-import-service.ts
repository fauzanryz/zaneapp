import { getSupabaseClient } from '@/lib/supabase';
import {
  SKIPPED_IMPORT_TABLES,
  parseAccountExport,
  rowsOf,
} from '@/features/account/account-import';

export type ImportSummary = {
  counts: Record<string, number>;
  skipped: string[];
  errors: string[];
};

function text(row: Record<string, unknown>, key: string) {
  const value = row[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function num(row: Record<string, unknown>, key: string, fallback = 0) {
  const value = row[key];
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function integer(row: Record<string, unknown>, key: string, fallback = 0) {
  return Math.trunc(num(row, key, fallback));
}

function bool(row: Record<string, unknown>, key: string) {
  return row[key] === true;
}

function chunk<T>(items: T[], size: number) {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

export async function importAccountData(raw: string): Promise<ImportSummary> {
  const tables = parseAccountExport(raw);
  const supabase = getSupabaseClient();
  const counts: Record<string, number> = {};
  const errors: string[] = [];

  async function run(label: string, action: () => Promise<number>) {
    try {
      const inserted = await action();
      if (inserted > 0) {
        counts[label] = (counts[label] ?? 0) + inserted;
      }
    } catch (error) {
      errors.push(`${label}: ${error instanceof Error ? error.message : 'gagal diimpor'}`);
    }
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    throw new Error('Sesi tidak ditemukan. Masuk ulang lalu coba lagi.');
  }
  const userId = userData.user.id;

  const walletMap = new Map<string, string>();
  const categoryMap = new Map<string, string>();

  await run('app_wallets', async () => {
    const { data: existing, error } = await supabase.from('app_wallets').select('id, name');
    if (error) throw error;
    const byName = new Map<string, string>();
    for (const wallet of existing ?? []) {
      byName.set(wallet.name.trim().toLowerCase(), wallet.id);
    }
    let inserted = 0;
    for (const row of rowsOf(tables, 'app_wallets')) {
      const oldId = text(row, 'id');
      const name = text(row, 'name');
      if (!oldId || !name) continue;
      const key = name.trim().toLowerCase();
      let newId = byName.get(key);
      if (!newId) {
        const { data, error: insertError } = await supabase
          .from('app_wallets')
          .insert({
            user_id: userId,
            name: name.trim().slice(0, 80),
            opening_balance: Math.max(0, integer(row, 'opening_balance')),
            is_archived: bool(row, 'is_archived'),
          })
          .select('id')
          .single();
        if (insertError) throw insertError;
        newId = data.id;
        byName.set(key, newId);
        inserted += 1;
      }
      walletMap.set(oldId, newId);
    }
    return inserted;
  });

  await run('app_categories', async () => {
    const { data: existing, error } = await supabase.from('app_categories').select('id, name, type');
    if (error) throw error;
    const byKey = new Map<string, string>();
    for (const category of existing ?? []) {
      byKey.set(`${category.type}|${category.name.trim().toLowerCase()}`, category.id);
    }
    let inserted = 0;
    for (const row of rowsOf(tables, 'app_categories')) {
      const oldId = text(row, 'id');
      const name = text(row, 'name');
      const type = text(row, 'type');
      if (!oldId || !name || (type !== 'income' && type !== 'expense')) continue;
      const key = `${type}|${name.trim().toLowerCase()}`;
      let newId = byKey.get(key);
      if (!newId) {
        const { data, error: insertError } = await supabase
          .from('app_categories')
          .insert({ user_id: userId, name: name.trim().slice(0, 60), type })
          .select('id')
          .single();
        if (insertError) throw insertError;
        newId = data.id;
        byKey.set(key, newId);
        inserted += 1;
      }
      categoryMap.set(oldId, newId);
    }
    return inserted;
  });

  await run('app_transactions', async () => {
    const values = rowsOf(tables, 'app_transactions').flatMap((row) => {
      const walletId = walletMap.get(text(row, 'wallet_id') ?? '');
      const type = text(row, 'type');
      const amount = integer(row, 'amount');
      const occurredAt = text(row, 'occurred_at');
      if (!walletId || (type !== 'income' && type !== 'expense') || amount <= 0 || !occurredAt) {
        return [];
      }
      return [
        {
          wallet_id: walletId,
          category_id: categoryMap.get(text(row, 'category_id') ?? '') ?? null,
          type: type as 'income' | 'expense',
          amount,
          description: text(row, 'description'),
          occurred_at: occurredAt,
        },
      ];
    });
    for (const batch of chunk(values, 200)) {
      const { error } = await supabase.from('app_transactions').insert(batch);
      if (error) throw error;
    }
    return values.length;
  });

  await run('app_wallet_transfers', async () => {
    const values = rowsOf(tables, 'app_wallet_transfers').flatMap((row) => {
      const from = walletMap.get(text(row, 'from_wallet_id') ?? '');
      const to = walletMap.get(text(row, 'to_wallet_id') ?? '');
      const amount = integer(row, 'amount');
      const occurredAt = text(row, 'occurred_at');
      if (!from || !to || from === to || amount <= 0 || !occurredAt) return [];
      return [
        {
          from_wallet_id: from,
          to_wallet_id: to,
          amount,
          description: text(row, 'description'),
          occurred_at: occurredAt,
        },
      ];
    });
    for (const batch of chunk(values, 200)) {
      const { error } = await supabase.from('app_wallet_transfers').insert(batch);
      if (error) throw error;
    }
    return values.length;
  });

  await run('app_savings_goals', async () => {
    const values = rowsOf(tables, 'app_savings_goals').flatMap((row) => {
      const title = text(row, 'title');
      const target = integer(row, 'target_amount');
      if (!title || target <= 0) return [];
      return [
        {
          title: title.slice(0, 80),
          target_amount: target,
          current_amount: Math.max(0, integer(row, 'current_amount')),
          target_date: text(row, 'target_date'),
        },
      ];
    });
    if (values.length === 0) return 0;
    const { error } = await supabase.from('app_savings_goals').insert(values);
    if (error) throw error;
    return values.length;
  });

  await run('app_debts', async () => {
    const values = rowsOf(tables, 'app_debts').flatMap((row) => {
      const direction = text(row, 'direction');
      const counterparty = text(row, 'counterparty');
      const amount = integer(row, 'amount');
      if ((direction !== 'payable' && direction !== 'receivable') || !counterparty || amount <= 0) {
        return [];
      }
      const isSettled = bool(row, 'is_settled');
      return [
        {
          direction: direction as 'payable' | 'receivable',
          counterparty: counterparty.slice(0, 80),
          amount,
          due_date: text(row, 'due_date'),
          note: text(row, 'note'),
          is_settled: isSettled,
          settled_at: isSettled ? text(row, 'settled_at') ?? new Date().toISOString() : null,
        },
      ];
    });
    if (values.length === 0) return 0;
    const { error } = await supabase.from('app_debts').insert(values);
    if (error) throw error;
    return values.length;
  });

  await run('app_notes', async () => {
    const values = rowsOf(tables, 'app_notes').flatMap((row) => {
      const body = text(row, 'body');
      const noteDate = text(row, 'note_date');
      if (!body || !noteDate) return [];
      return [{ title: text(row, 'title'), body: body.slice(0, 2000), note_date: noteDate }];
    });
    if (values.length === 0) return 0;
    const { error } = await supabase.from('app_notes').insert(values);
    if (error) throw error;
    return values.length;
  });

  await run('app_tasks', async () => {
    const values = rowsOf(tables, 'app_tasks').flatMap((row) => {
      const title = text(row, 'title');
      if (!title) return [];
      const status = text(row, 'status');
      const priority = text(row, 'priority');
      return [
        {
          title: title.slice(0, 120),
          description: text(row, 'description'),
          status: (status === 'in_progress' || status === 'done' ? status : 'todo') as
            | 'todo'
            | 'in_progress'
            | 'done',
          priority: (priority === 'low' || priority === 'high' ? priority : 'medium') as
            | 'low'
            | 'medium'
            | 'high',
          due_date: text(row, 'due_date'),
        },
      ];
    });
    if (values.length === 0) return 0;
    const { error } = await supabase.from('app_tasks').insert(values);
    if (error) throw error;
    return values.length;
  });

  await run('app_events', async () => {
    const values = rowsOf(tables, 'app_events').flatMap((row) => {
      const title = text(row, 'title');
      const eventDate = text(row, 'event_date');
      if (!title || !eventDate) return [];
      const recurrence = text(row, 'recurrence');
      const startTime = text(row, 'start_time');
      const reminder = row.reminder_minutes_before;
      return [
        {
          title: title.slice(0, 80),
          note: text(row, 'note'),
          event_date: eventDate,
          start_time: startTime ? startTime.slice(0, 5) : null,
          end_time: text(row, 'end_time')?.slice(0, 5) ?? null,
          recurrence: (recurrence === 'weekly' || recurrence === 'monthly' || recurrence === 'yearly'
            ? recurrence
            : 'none') as 'none' | 'weekly' | 'monthly' | 'yearly',
          recurrence_until: text(row, 'recurrence_until'),
          reminder_minutes_before:
            typeof reminder === 'number' && Number.isInteger(reminder) && reminder >= 0
              ? reminder
              : null,
        },
      ];
    });
    if (values.length === 0) return 0;
    const { error } = await supabase.from('app_events').insert(values);
    if (error) throw error;
    return values.length;
  });

  await run('app_habits', async () => {
    const habitMap = new Map<string, string>();
    let inserted = 0;
    for (const row of rowsOf(tables, 'app_habits')) {
      const oldId = text(row, 'id');
      const name = text(row, 'name');
      if (!oldId || !name) continue;
      const frequency = text(row, 'frequency') === 'weekly' ? 'weekly' : 'daily';
      const target = Math.min(20, Math.max(1, integer(row, 'target_per_period', 1)));
      const { data, error } = await supabase
        .from('app_habits')
        .insert({
          name: name.slice(0, 80),
          frequency: frequency as 'daily' | 'weekly',
          target_per_period: target,
        })
        .select('id')
        .single();
      if (error) throw error;
      habitMap.set(oldId, data.id);
      inserted += 1;
    }

    const logValues = rowsOf(tables, 'app_habit_logs').flatMap((row) => {
      const habitId = habitMap.get(text(row, 'habit_id') ?? '');
      const logDate = text(row, 'log_date');
      const count = Math.min(20, Math.max(1, integer(row, 'count', 1)));
      if (!habitId || !logDate) return [];
      return [{ habit_id: habitId, log_date: logDate, count }];
    });
    for (const batch of chunk(logValues, 200)) {
      const { error } = await supabase.from('app_habit_logs').insert(batch);
      if (error) throw error;
    }
    return inserted + logValues.length;
  });

  await run('app_prayer_settings', async () => {
    const row = rowsOf(tables, 'app_prayer_settings')[0];
    if (!row) return 0;
    const latitude = num(row, 'latitude', NaN);
    const longitude = num(row, 'longitude', NaN);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return 0;
    const method = text(row, 'calculation_method') ?? 'indonesia';
    const madhab = text(row, 'madhab') === 'hanafi' ? 'hanafi' : 'shafi';
    const { error } = await supabase.from('app_prayer_settings').upsert(
      {
        latitude,
        longitude,
        calculation_method: (['indonesia', 'mwl', 'egyptian', 'umm_al_qura'].includes(method)
          ? method
          : 'indonesia') as 'indonesia' | 'mwl' | 'egyptian' | 'umm_al_qura',
        madhab: madhab as 'shafi' | 'hanafi',
        fajr_adjust: integer(row, 'fajr_adjust'),
        dhuhr_adjust: integer(row, 'dhuhr_adjust'),
        asr_adjust: integer(row, 'asr_adjust'),
        maghrib_adjust: integer(row, 'maghrib_adjust'),
        isha_adjust: integer(row, 'isha_adjust'),
        time_zone: text(row, 'time_zone'),
      },
      { onConflict: 'user_id' }
    );
    if (error) throw error;
    return 1;
  });

  return { counts, skipped: [...SKIPPED_IMPORT_TABLES], errors };
}
