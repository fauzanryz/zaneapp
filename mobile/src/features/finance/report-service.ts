import type {
  FinanceCategory,
  FinanceTransaction,
} from '@/features/finance/types';

export type FinanceReportMonth = {
  key: string;
  label: string;
  income: number;
  expense: number;
};

export type FinanceReportCategory = {
  id: string | null;
  name: string;
  amount: number;
  percentage: number;
};

export type FinanceReportData = {
  income: number;
  expense: number;
  categories: FinanceReportCategory[];
  trend: FinanceReportMonth[];
};

type MonthTotals = {
  income: number;
  expense: number;
  categories: Map<string | null, number>;
};

function getMonthKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${month}`;
}

function getMonthLabel(date: Date) {
  return new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date);
}

export function calculateFinanceReport(
  selectedMonth: Date,
  transactions: FinanceTransaction[],
  categories: FinanceCategory[]
): FinanceReportData {
  const totalsByMonth = new Map<string, MonthTotals>();
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

  for (const transaction of transactions) {
    const occurredAt = new Date(transaction.occurredAt);
    if (!Number.isFinite(occurredAt.getTime())) {
      throw new Error('Tanggal transaksi untuk laporan tidak valid.');
    }

    const monthKey = getMonthKey(occurredAt);
    let totals = totalsByMonth.get(monthKey);
    if (!totals) {
      totals = { income: 0, expense: 0, categories: new Map() };
      totalsByMonth.set(monthKey, totals);
    }

    if (transaction.type === 'income') {
      totals.income += transaction.amount;
    } else {
      totals.expense += transaction.amount;
      totals.categories.set(
        transaction.categoryId,
        (totals.categories.get(transaction.categoryId) ?? 0) + transaction.amount
      );
    }
  }

  const selectedTotals = totalsByMonth.get(getMonthKey(selectedMonth)) ?? {
    income: 0,
    expense: 0,
    categories: new Map<string | null, number>(),
  };
  const reportCategories = [...selectedTotals.categories.entries()]
    .map(([categoryId, amount]) => ({
      id: categoryId,
      name: categoryId ? categoryNames.get(categoryId) ?? 'Kategori tidak tersedia' : 'Tanpa kategori',
      amount,
      percentage: selectedTotals.expense > 0
        ? Math.round((amount / selectedTotals.expense) * 100)
        : 0,
    }))
    .sort((left, right) => right.amount - left.amount);
  const trend = Array.from({ length: 6 }, (_, index) => {
    const month = new Date(
      selectedMonth.getFullYear(),
      selectedMonth.getMonth() - 5 + index,
      1
    );
    const totals = totalsByMonth.get(getMonthKey(month));
    return {
      key: getMonthKey(month),
      label: getMonthLabel(month),
      income: totals?.income ?? 0,
      expense: totals?.expense ?? 0,
    };
  });

  return {
    income: selectedTotals.income,
    expense: selectedTotals.expense,
    categories: reportCategories,
    trend,
  };
}
