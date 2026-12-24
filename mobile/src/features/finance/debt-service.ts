import { getSupabaseClient } from '@/lib/supabase';
import type { FinanceDebt, FinanceDebtDraft } from '@/features/finance/types';

const MAX_IDR_AMOUNT = 999_999_999_999;

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Data utang dari Supabase tidak valid.');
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

function parseDebt(value: unknown): FinanceDebt {
  const row = asRecord(value);
  const id = typeof row.id === 'string' && row.id.length > 0 ? row.id : null;
  const direction = row.direction === 'payable' || row.direction === 'receivable' ? row.direction : null;
  const counterparty =
    typeof row.counterparty === 'string' && row.counterparty.trim().length > 0 && row.counterparty.length <= 80
      ? row.counterparty
      : null;
  const amount = typeof row.amount === 'number' ? row.amount : Number(row.amount);
  const dueDate = row.due_date === null ? null : isDateKey(row.due_date) ? row.due_date : undefined;
  const note =
    row.note === null
      ? null
      : typeof row.note === 'string' && row.note.length <= 200
        ? row.note
        : undefined;

  if (
    id === null ||
    direction === null ||
    counterparty === null ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > MAX_IDR_AMOUNT ||
    dueDate === undefined ||
    note === undefined
  ) {
    throw new Error('Kolom utang dari Supabase tidak valid.');
  }

  return {
    id,
    direction,
    counterparty,
    amount,
    dueDate,
    note,
    isSettled: row.is_settled === true,
  };
}

export async function loadFinanceDebts(): Promise<FinanceDebt[]> {
  const { data, error } = await getSupabaseClient()
    .from('app_debts')
    .select('id, direction, counterparty, amount, due_date, note, is_settled')
    .order('is_settled', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }
  if (!Array.isArray(data)) {
    throw new Error('Daftar utang dari Supabase tidak valid.');
  }

  return data.map(parseDebt);
}

function validateDraft(draft: FinanceDebtDraft) {
  const counterparty = draft.counterparty.trim();
  if (counterparty.length === 0 || counterparty.length > 80) {
    throw new Error('Nama pihak harus berisi 1 sampai 80 karakter.');
  }
  if (!Number.isSafeInteger(draft.amount) || draft.amount <= 0 || draft.amount > MAX_IDR_AMOUNT) {
    throw new Error('Nominal harus bilangan bulat IDR yang lebih dari nol.');
  }
  if (draft.dueDate !== null && !isDateKey(draft.dueDate)) {
    throw new Error('Tanggal jatuh tempo tidak valid. Gunakan format YYYY-MM-DD.');
  }
  if (draft.note !== null && draft.note.trim().length > 200) {
    throw new Error('Catatan maksimal 200 karakter.');
  }
}

export async function saveFinanceDebt(draft: FinanceDebtDraft, debtId?: string) {
  validateDraft(draft);
  const values = {
    direction: draft.direction,
    counterparty: draft.counterparty.trim(),
    amount: draft.amount,
    due_date: draft.dueDate,
    note: draft.note === null || draft.note.trim().length === 0 ? null : draft.note.trim(),
  };
  const supabase = getSupabaseClient();

  if (debtId) {
    const { data, error } = await supabase
      .from('app_debts')
      .update(values)
      .eq('id', debtId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      throw new Error('Utang tidak ditemukan atau tidak dapat diperbarui.');
    }
    return;
  }

  const { error } = await supabase.from('app_debts').insert(values);
  if (error) {
    throw error;
  }
}

export async function setFinanceDebtSettled(debtId: string, isSettled: boolean) {
  const { data, error } = await getSupabaseClient()
    .from('app_debts')
    .update({ is_settled: isSettled, settled_at: isSettled ? new Date().toISOString() : null })
    .eq('id', debtId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Utang tidak ditemukan atau statusnya gagal diubah.');
  }
}

export async function deleteFinanceDebt(debtId: string) {
  const { data, error } = await getSupabaseClient()
    .from('app_debts')
    .delete()
    .eq('id', debtId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Utang tidak ditemukan atau tidak dapat dihapus.');
  }
}
