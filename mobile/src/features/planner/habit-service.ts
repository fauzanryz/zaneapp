import { getSupabaseClient } from '@/lib/supabase';
import type { PlannerHabit, PlannerHabitDraft } from '@/features/planner/types';

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Data kebiasaan dari Supabase tidak valid.');
  }
  return value as Record<string, unknown>;
}

function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export async function loadPlannerHabits(): Promise<PlannerHabit[]> {
  const supabase = getSupabaseClient();
  const [habitsResult, logsResult] = await Promise.all([
    supabase
      .from('app_habits')
      .select('id, name')
      .eq('is_archived', false)
      .order('created_at', { ascending: true }),
    supabase.from('app_habit_logs').select('habit_id, log_date'),
  ]);

  if (habitsResult.error) {
    throw habitsResult.error;
  }
  if (logsResult.error) {
    throw logsResult.error;
  }
  if (!Array.isArray(habitsResult.data) || !Array.isArray(logsResult.data)) {
    throw new Error('Daftar kebiasaan dari Supabase tidak valid.');
  }

  const logsByHabit = new Map<string, string[]>();
  for (const rawLog of logsResult.data) {
    const row = asRecord(rawLog);
    if (typeof row.habit_id !== 'string' || !isDateKey(row.log_date)) {
      throw new Error('Kolom catatan kebiasaan dari Supabase tidak valid.');
    }
    const existing = logsByHabit.get(row.habit_id) ?? [];
    existing.push(row.log_date);
    logsByHabit.set(row.habit_id, existing);
  }

  return habitsResult.data.map((rawHabit) => {
    const row = asRecord(rawHabit);
    const id = typeof row.id === 'string' && row.id.length > 0 ? row.id : null;
    const name =
      typeof row.name === 'string' && row.name.trim().length > 0 && row.name.length <= 80
        ? row.name
        : null;
    if (id === null || name === null) {
      throw new Error('Kolom kebiasaan dari Supabase tidak valid.');
    }
    return { id, name, logDates: logsByHabit.get(id) ?? [] };
  });
}

function validateDraft(draft: PlannerHabitDraft) {
  const name = draft.name.trim();
  if (name.length === 0 || name.length > 80) {
    throw new Error('Nama kebiasaan harus berisi 1 sampai 80 karakter.');
  }
}

export async function savePlannerHabit(draft: PlannerHabitDraft, habitId?: string) {
  validateDraft(draft);
  const supabase = getSupabaseClient();

  if (habitId) {
    const { data, error } = await supabase
      .from('app_habits')
      .update({ name: draft.name.trim() })
      .eq('id', habitId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      throw new Error('Kebiasaan tidak ditemukan atau tidak dapat diperbarui.');
    }
    return;
  }

  const { error } = await supabase.from('app_habits').insert({ name: draft.name.trim() });
  if (error) {
    throw error;
  }
}

export async function setHabitLog(habitId: string, dateKey: string, isDone: boolean) {
  if (!isDateKey(dateKey)) {
    throw new Error('Tanggal kebiasaan tidak valid. Gunakan format YYYY-MM-DD.');
  }
  const supabase = getSupabaseClient();

  if (isDone) {
    const { error } = await supabase
      .from('app_habit_logs')
      .upsert({ habit_id: habitId, log_date: dateKey }, { onConflict: 'habit_id,log_date' });
    if (error) {
      throw error;
    }
    return;
  }

  const { error } = await supabase
    .from('app_habit_logs')
    .delete()
    .eq('habit_id', habitId)
    .eq('log_date', dateKey);
  if (error) {
    throw error;
  }
}

export async function deletePlannerHabit(habitId: string) {
  const { data, error } = await getSupabaseClient()
    .from('app_habits')
    .delete()
    .eq('id', habitId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Kebiasaan tidak ditemukan atau tidak dapat dihapus.');
  }
}
