import { getSupabaseClient } from '@/lib/supabase';
import { getLocalDateKey } from '@/features/finance/format';
import type {
  FinanceBudget,
  FinanceBudgetDraft,
  FinanceBudgetUsage,
  FinanceCategory,
  FinanceTransaction,
} from '@/features/finance/types';

const MAX_IDR_AMOUNT = 999_999_999_999;

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Data anggaran dari Supabase tidak valid.');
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

function parseBudget(value: unknown): FinanceBudget {
  const row = asRecord(value);
  const id = typeof row.id === 'string' && row.id.length > 0 ? row.id : null;
  const categoryId =
    row.category_id === null
      ? null
      : typeof row.category_id === 'string'
        ? row.category_id
        : undefined;
  const amount = typeof row.amount === 'number' ? row.amount : Number(row.amount);

  if (
    id === null ||
    categoryId === undefined ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > MAX_IDR_AMOUNT ||
    !isDateKey(row.period_start) ||
    !isDateKey(row.period_end) ||
    row.period_start > row.period_end ||
    typeof row.carry_over !== 'boolean'
  ) {
    throw new Error('Kolom anggaran dari Supabase tidak valid.');
  }

  return {
    id,
    categoryId,
    amount,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    carryOver: row.carry_over,
  };
}

function addDays(dateKey: string, days: number) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function getTransactionDateKey(value: string) {
  const occurredAt = new Date(value);
  if (!Number.isFinite(occurredAt.getTime())) {
    throw new Error('Tanggal transaksi untuk perhitungan anggaran tidak valid.');
  }
  return getLocalDateKey(occurredAt);
}

function budgetCategoryKey(categoryId: string | null) {
  return categoryId ?? 'uncategorized';
}

function calculateBudgetUsage(
  budgets: FinanceBudget[],
  transactions: FinanceTransaction[],
  categories: FinanceCategory[]
): FinanceBudgetUsage[] {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const orderedBudgets = [...budgets].sort(
    (left, right) =>
      left.periodStart.localeCompare(right.periodStart) ||
      left.periodEnd.localeCompare(right.periodEnd)
  );
  const usageByCategoryAndEnd = new Map<string, FinanceBudgetUsage>();
  const results: FinanceBudgetUsage[] = [];

  for (const budget of orderedBudgets) {
    const categoryKey = budgetCategoryKey(budget.categoryId);
    const previousEnd = addDays(budget.periodStart, -1);
    const previous = usageByCategoryAndEnd.get(`${categoryKey}|${previousEnd}`);
    const carryIn = previous?.carryOver
      ? Math.max(0, previous.effectiveLimit - previous.spent)
      : 0;
    const spent = transactions.reduce((total, transaction) => {
      if (
        transaction.type !== 'expense' ||
        transaction.categoryId !== budget.categoryId
      ) {
        return total;
      }

      const occurredOn = getTransactionDateKey(transaction.occurredAt);
      return occurredOn >= budget.periodStart && occurredOn <= budget.periodEnd
        ? total + transaction.amount
        : total;
    }, 0);
    const usage: FinanceBudgetUsage = {
      ...budget,
      categoryName: budget.categoryId
        ? categoryNames.get(budget.categoryId) ?? 'Kategori tidak tersedia'
        : 'Tanpa kategori',
      spent,
      carryIn,
      effectiveLimit: budget.amount + carryIn,
      remaining: budget.amount + carryIn - spent,
    };

    usageByCategoryAndEnd.set(`${categoryKey}|${budget.periodEnd}`, usage);
    results.push(usage);
  }

  return results.sort((left, right) => right.periodStart.localeCompare(left.periodStart));
}

export async function loadFinanceBudgets(
  transactions: FinanceTransaction[],
  categories: FinanceCategory[]
): Promise<FinanceBudgetUsage[]> {
  const { data, error } = await getSupabaseClient()
    .from('app_budgets')
    .select('id, category_id, amount, period_start, period_end, carry_over')
    .order('period_start', { ascending: false });

  if (error) {
    throw error;
  }
  if (!Array.isArray(data)) {
    throw new Error('Daftar anggaran dari Supabase tidak valid.');
  }

  return calculateBudgetUsage(data.map(parseBudget), transactions, categories);
}

function validateBudgetDraft(draft: FinanceBudgetDraft, categories: FinanceCategory[]) {
  if (
    !Number.isSafeInteger(draft.amount) ||
    draft.amount <= 0 ||
    draft.amount > MAX_IDR_AMOUNT
  ) {
    throw new Error('Batas anggaran harus bilangan bulat IDR yang lebih dari nol.');
  }
  if (!isDateKey(draft.periodStart) || !isDateKey(draft.periodEnd)) {
    throw new Error('Tanggal periode anggaran tidak valid.');
  }
  if (draft.periodStart > draft.periodEnd) {
    throw new Error('Tanggal akhir harus sama dengan atau setelah tanggal mulai.');
  }
  if (
    draft.categoryId !== null &&
    !categories.some((category) => category.id === draft.categoryId && category.type === 'expense')
  ) {
    throw new Error('Pilih kategori pengeluaran yang valid.');
  }
}

function throwBudgetWriteError(error: { code?: string; message: string }): never {
  if (error.code === '23P01') {
    throw new Error('Periode anggaran untuk kategori ini bertumpang-tindih.');
  }
  throw error;
}

export async function saveFinanceBudget(
  draft: FinanceBudgetDraft,
  categories: FinanceCategory[],
  budgetId?: string
) {
  validateBudgetDraft(draft, categories);
  const values = {
    category_id: draft.categoryId,
    amount: draft.amount,
    period_start: draft.periodStart,
    period_end: draft.periodEnd,
    carry_over: draft.carryOver,
  };
  const supabase = getSupabaseClient();

  if (budgetId) {
    const { data, error } = await supabase
      .from('app_budgets')
      .update(values)
      .eq('id', budgetId)
      .select('id')
      .maybeSingle();

    if (error) {
      throwBudgetWriteError(error);
    }
    if (!data) {
      throw new Error('Anggaran tidak ditemukan atau tidak dapat diperbarui.');
    }
    return;
  }

  const { error } = await supabase.from('app_budgets').insert(values);
  if (error) {
    throwBudgetWriteError(error);
  }
}

export async function deleteFinanceBudget(budgetId: string) {
  const { data, error } = await getSupabaseClient()
    .from('app_budgets')
    .delete()
    .eq('id', budgetId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Anggaran tidak ditemukan atau tidak dapat dihapus.');
  }
}
