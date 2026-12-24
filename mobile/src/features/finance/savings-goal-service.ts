import { getSupabaseClient } from '@/lib/supabase';
import type {
  FinanceSavingsGoal,
  FinanceSavingsGoalDraft,
} from '@/features/finance/types';

const MAX_IDR_AMOUNT = 999_999_999_999;

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Data target tabungan dari Supabase tidak valid.');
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

function parseSavingsGoal(value: unknown): FinanceSavingsGoal {
  const row = asRecord(value);
  const id = typeof row.id === 'string' && row.id.length > 0 ? row.id : null;
  const title = typeof row.title === 'string' ? row.title : null;
  const targetAmount = typeof row.target_amount === 'number'
    ? row.target_amount
    : Number(row.target_amount);
  const currentAmount = typeof row.current_amount === 'number'
    ? row.current_amount
    : Number(row.current_amount);
  const targetDate =
    row.target_date === null
      ? null
      : isDateKey(row.target_date)
        ? row.target_date
        : undefined;

  if (
    id === null ||
    title === null ||
    title.trim().length === 0 ||
    title.length > 80 ||
    !Number.isSafeInteger(targetAmount) ||
    targetAmount <= 0 ||
    targetAmount > MAX_IDR_AMOUNT ||
    !Number.isSafeInteger(currentAmount) ||
    currentAmount < 0 ||
    currentAmount > MAX_IDR_AMOUNT ||
    targetDate === undefined
  ) {
    throw new Error('Kolom target tabungan dari Supabase tidak valid.');
  }

  return { id, title, targetAmount, currentAmount, targetDate };
}

export async function loadFinanceSavingsGoals(): Promise<FinanceSavingsGoal[]> {
  const { data, error } = await getSupabaseClient()
    .from('app_savings_goals')
    .select('id, title, target_amount, current_amount, target_date')
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }
  if (!Array.isArray(data)) {
    throw new Error('Daftar target tabungan dari Supabase tidak valid.');
  }

  return data.map(parseSavingsGoal);
}

function validateDraft(draft: FinanceSavingsGoalDraft) {
  const title = draft.title.trim();
  if (title.length === 0 || title.length > 80) {
    throw new Error('Nama target harus berisi 1 sampai 80 karakter.');
  }
  if (
    !Number.isSafeInteger(draft.targetAmount) ||
    draft.targetAmount <= 0 ||
    draft.targetAmount > MAX_IDR_AMOUNT
  ) {
    throw new Error('Nominal target harus bilangan bulat IDR yang lebih dari nol.');
  }
  if (
    !Number.isSafeInteger(draft.currentAmount) ||
    draft.currentAmount < 0 ||
    draft.currentAmount > MAX_IDR_AMOUNT
  ) {
    throw new Error('Nominal terkumpul harus bilangan bulat IDR dan tidak boleh negatif.');
  }
  if (draft.targetDate !== null && !isDateKey(draft.targetDate)) {
    throw new Error('Tanggal target tidak valid. Gunakan format YYYY-MM-DD.');
  }
}

export async function saveFinanceSavingsGoal(
  draft: FinanceSavingsGoalDraft,
  goalId?: string
) {
  validateDraft(draft);
  const values = {
    title: draft.title.trim(),
    target_amount: draft.targetAmount,
    current_amount: draft.currentAmount,
    target_date: draft.targetDate,
  };
  const supabase = getSupabaseClient();

  if (goalId) {
    const { data, error } = await supabase
      .from('app_savings_goals')
      .update(values)
      .eq('id', goalId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      throw new Error('Target tabungan tidak ditemukan atau tidak dapat diperbarui.');
    }
    return;
  }

  const { error } = await supabase.from('app_savings_goals').insert(values);
  if (error) {
    throw error;
  }
}

export async function deleteFinanceSavingsGoal(goalId: string) {
  const { data, error } = await getSupabaseClient()
    .from('app_savings_goals')
    .delete()
    .eq('id', goalId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Target tabungan tidak ditemukan atau tidak dapat dihapus.');
  }
}
