import { getSupabaseClient } from '@/lib/supabase';
import { toLocalNoonIsoDate } from '@/features/finance/format';
import type {
  FinanceRecurringResolution,
  FinanceRecurringSchedule,
  FinanceRecurringScheduleDraft,
  FinanceCategory,
} from '@/features/finance/types';

const MAX_IDR_AMOUNT = 999_999_999_999;

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Data jadwal berulang dari Supabase tidak valid.');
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

function parseSchedule(value: unknown): FinanceRecurringSchedule {
  const row = asRecord(value);
  const id = typeof row.id === 'string' && row.id.length > 0 ? row.id : null;
  const walletId =
    typeof row.wallet_id === 'string' && row.wallet_id.length > 0 ? row.wallet_id : null;
  const categoryId =
    row.category_id === null
      ? null
      : typeof row.category_id === 'string'
        ? row.category_id
        : undefined;
  const type = row.type === 'income' || row.type === 'expense' ? row.type : null;
  const amount = typeof row.amount === 'number' ? row.amount : Number(row.amount);
  const description =
    row.description === null
      ? null
      : typeof row.description === 'string'
        ? row.description
        : undefined;
  const frequency =
    row.frequency === 'weekly' || row.frequency === 'monthly' || row.frequency === 'yearly'
      ? row.frequency
      : null;
  const startDate = row.start_date;
  const endDate =
    row.end_date === null
      ? null
      : isDateKey(row.end_date)
        ? row.end_date
        : undefined;
  const nextOccurrence =
    row.next_occurrence === null
      ? null
      : isDateKey(row.next_occurrence)
        ? row.next_occurrence
        : undefined;

  if (
    id === null ||
    walletId === null ||
    categoryId === undefined ||
    type === null ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > MAX_IDR_AMOUNT ||
    description === undefined ||
    (description !== null && description.length > 500) ||
    frequency === null ||
    !isDateKey(startDate) ||
    endDate === undefined ||
    (endDate !== null && startDate > endDate) ||
    nextOccurrence === undefined ||
    (nextOccurrence !== null && nextOccurrence < startDate) ||
    typeof row.is_active !== 'boolean' ||
    row.is_active !== (nextOccurrence !== null)
  ) {
    throw new Error('Kolom jadwal berulang dari Supabase tidak valid.');
  }

  return {
    id,
    walletId,
    categoryId,
    type,
    amount,
    description,
    frequency,
    startDate,
    endDate,
    nextOccurrence,
    isActive: row.is_active,
  };
}

export async function loadRecurringSchedules(): Promise<FinanceRecurringSchedule[]> {
  const { data, error } = await getSupabaseClient()
    .from('app_recurring_transactions')
    .select(
      'id, wallet_id, category_id, type, amount, description, frequency, start_date, end_date, next_occurrence, is_active'
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }
  if (!Array.isArray(data)) {
    throw new Error('Daftar jadwal berulang dari Supabase tidak valid.');
  }

  return data.map(parseSchedule);
}

function validateDraft(draft: FinanceRecurringScheduleDraft, categories: FinanceCategory[]) {
  if (
    typeof draft.walletId !== 'string' ||
    draft.walletId.length === 0 ||
    !Number.isSafeInteger(draft.amount) ||
    draft.amount <= 0 ||
    draft.amount > MAX_IDR_AMOUNT
  ) {
    throw new Error('Dompet atau nominal transaksi berulang tidak valid.');
  }
  if (draft.type !== 'income' && draft.type !== 'expense') {
    throw new Error('Jenis transaksi berulang tidak valid.');
  }
  if (
    draft.frequency !== 'weekly' &&
    draft.frequency !== 'monthly' &&
    draft.frequency !== 'yearly'
  ) {
    throw new Error('Pilih frekuensi transaksi berulang yang valid.');
  }
  if (!isDateKey(draft.startDate)) {
    throw new Error('Tanggal mulai jadwal tidak valid. Gunakan format YYYY-MM-DD.');
  }
  if (draft.endDate !== null && !isDateKey(draft.endDate)) {
    throw new Error('Tanggal akhir jadwal tidak valid. Gunakan format YYYY-MM-DD.');
  }
  if (draft.endDate !== null && draft.startDate > draft.endDate) {
    throw new Error('Tanggal akhir harus sama dengan atau setelah tanggal mulai.');
  }
  if (draft.description !== null && draft.description.length > 500) {
    throw new Error('Catatan transaksi maksimal 500 karakter.');
  }
  if (
    draft.categoryId !== null &&
    !categories.some(
      (category) => category.id === draft.categoryId && category.type === draft.type
    )
  ) {
    throw new Error('Kategori tidak sesuai dengan jenis transaksi.');
  }
}

export async function saveRecurringSchedule(
  draft: FinanceRecurringScheduleDraft,
  categories: FinanceCategory[],
  scheduleId?: string
) {
  validateDraft(draft, categories);
  const values = {
    wallet_id: draft.walletId,
    category_id: draft.categoryId,
    type: draft.type,
    amount: draft.amount,
    description: draft.description?.trim() || null,
  };
  const supabase = getSupabaseClient();

  if (scheduleId) {
    const { data, error } = await supabase
      .from('app_recurring_transactions')
      .update(values)
      .eq('id', scheduleId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      throw new Error('Jadwal tidak ditemukan atau tidak dapat diperbarui.');
    }
    return;
  }

  const { error } = await supabase.from('app_recurring_transactions').insert({
    ...values,
    frequency: draft.frequency,
    start_date: draft.startDate,
    end_date: draft.endDate,
  });
  if (error) {
    throw error;
  }
}

export async function deleteRecurringSchedule(scheduleId: string) {
  const { data, error } = await getSupabaseClient()
    .from('app_recurring_transactions')
    .delete()
    .eq('id', scheduleId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Jadwal tidak ditemukan atau tidak dapat dihapus.');
  }
}

export async function resolveRecurringOccurrence(
  scheduleId: string,
  occurrenceDate: string,
  action: 'create' | 'skip'
): Promise<FinanceRecurringResolution> {
  if (!isDateKey(occurrenceDate)) {
    throw new Error('Tanggal kejadian jadwal tidak valid.');
  }
  const occurredAt =
    action === 'create' ? toLocalNoonIsoDate(occurrenceDate) : null;
  if (action === 'create' && occurredAt === null) {
    throw new Error('Tanggal kejadian tidak dapat dicatat pada zona waktu perangkat.');
  }

  const { data, error } = await getSupabaseClient().rpc('resolve_recurring_occurrence', {
    p_schedule_id: scheduleId,
    p_occurrence_date: occurrenceDate,
    p_action: action,
    p_occurred_at: occurredAt,
  });

  if (error) {
    throw error;
  }
  if (!Array.isArray(data) || data.length !== 1) {
    throw new Error('Hasil pemrosesan jadwal berulang tidak valid.');
  }

  const row = asRecord(data[0]);
  if (
    (row.occurrence_status !== 'created' && row.occurrence_status !== 'skipped') ||
    (row.transaction_id !== null && typeof row.transaction_id !== 'string') ||
    (row.next_occurrence !== null && !isDateKey(row.next_occurrence)) ||
    typeof row.schedule_active !== 'boolean'
  ) {
    throw new Error('Kolom hasil jadwal berulang dari Supabase tidak valid.');
  }

  return {
    occurrenceStatus: row.occurrence_status,
    transactionId: row.transaction_id,
    nextOccurrence: row.next_occurrence,
    scheduleActive: row.schedule_active,
  };
}
