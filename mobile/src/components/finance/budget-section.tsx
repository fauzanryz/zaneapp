import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { BudgetForm } from '@/components/finance/budget-form';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { formatIDR, getLocalDateKey } from '@/features/finance/format';
import {
  deleteFinanceBudget,
  loadFinanceBudgets,
  saveFinanceBudget,
} from '@/features/finance/budget-service';
import type {
  FinanceBudget,
  FinanceBudgetDraft,
  FinanceBudgetUsage,
  FinanceCategory,
  FinanceTransaction,
} from '@/features/finance/types';

import { Text } from '@/components/ui/text';
import { Skeleton } from '@/components/ui/skeleton';

type BudgetSectionProps = {
  categories: FinanceCategory[];
  transactions: FinanceTransaction[];
};

const tabular = { fontVariant: ['tabular-nums'] } as const;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Data anggaran gagal dimuat. Coba lagi.';
}

function formatDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day, 12));
}

function getStatus(budget: FinanceBudgetUsage, today: string) {
  if (today < budget.periodStart) {
    return 'Akan datang';
  }
  if (today > budget.periodEnd) {
    return 'Selesai';
  }
  return 'Berjalan';
}

function BudgetCard({
  budget,
  today,
  isDeleting,
  onEdit,
  onDelete,
}: {
  budget: FinanceBudgetUsage;
  today: string;
  isDeleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const percent = Math.round((budget.spent / budget.effectiveLimit) * 100);
  const barPercent = Math.min(100, Math.max(0, percent));
  const isOverLimit = budget.remaining < 0;

  return (
    <View className="gap-3 px-4 py-4">
      <View className="flex-row items-start gap-2">
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="text-[15px] font-semibold text-foreground" numberOfLines={1}>
            {budget.categoryName}
          </Text>
          <Text className="text-xs text-muted-foreground">
            {formatDateKey(budget.periodStart)} – {formatDateKey(budget.periodEnd)} ·{' '}
            {getStatus(budget, today)}
          </Text>
        </View>
        <IconButton
          disabled={isDeleting}
          label={`Edit anggaran ${budget.categoryName}`}
          name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
          onPress={onEdit}
          tone="muted"
        />
        <IconButton
          disabled={isDeleting}
          label={`Hapus anggaran ${budget.categoryName}`}
          name={{ ios: 'trash', android: 'delete', web: 'delete' }}
          onPress={onDelete}
          tone="destructive"
        />
      </View>

      <View className="gap-1.5">
        <View className="h-1.5 overflow-hidden rounded-full bg-secondary">
          <View
            className={`h-full rounded-full ${isOverLimit ? 'bg-destructive' : 'bg-highlight'}`}
            style={{ width: `${barPercent}%` }}
          />
        </View>
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-xs text-muted-foreground" style={tabular}>
            {formatIDR(budget.spent)} / {formatIDR(budget.effectiveLimit)}
          </Text>
          <Text
            className={`text-[13px] font-medium ${isOverLimit ? 'text-destructive' : 'text-foreground'}`}
            style={tabular}>
            {isOverLimit
              ? `Lebih ${formatIDR(Math.abs(budget.remaining))}`
              : `Sisa ${formatIDR(budget.remaining)}`}
          </Text>
        </View>
      </View>

      {isOverLimit || budget.carryIn > 0 ? (
        <Text className="text-xs leading-4 text-muted-foreground">
          {isOverLimit ? 'Transaksi tetap diizinkan. ' : ''}
          {budget.carryIn > 0
            ? `Termasuk sisa periode sebelumnya ${formatIDR(budget.carryIn)}.`
            : ''}
        </Text>
      ) : null}
    </View>
  );
}

export function BudgetSection({ categories, transactions }: BudgetSectionProps) {
  const [budgets, setBudgets] = useState<FinanceBudgetUsage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingBudget, setEditingBudget] = useState<FinanceBudget>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    void Promise.resolve()
      .then(() => loadFinanceBudgets(transactions, categories))
      .then((loadedBudgets) => {
        if (isMounted) {
          setBudgets(loadedBudgets);
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(getErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [categories, reloadKey, transactions]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadKey((current) => current + 1);
  }, []);

  async function saveBudget(draft: FinanceBudgetDraft, budgetId?: string) {
    await saveFinanceBudget(draft, categories, budgetId);
    setIsFormOpen(false);
    setEditingBudget(undefined);
    setNotice(budgetId ? 'Anggaran berhasil diperbarui.' : 'Anggaran berhasil disimpan.');
    refresh();
  }

  async function removeBudget(budget: FinanceBudget) {
    setDeletingId(budget.id);
    setError(null);
    try {
      await deleteFinanceBudget(budget.id);
      setNotice('Anggaran berhasil dihapus.');
      refresh();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setDeletingId(null);
    }
  }

  function confirmDelete(budget: FinanceBudgetUsage) {
    const message =
      'Menghapus anggaran juga dapat mengubah carry-over periode berikutnya. Transaksi keuangan tidak akan dihapus.';
    const deleteAction = () => void removeBudget(budget);

    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Hapus anggaran ${budget.categoryName}?\n\n${message}`)) {
        deleteAction();
      }
      return;
    }

    Alert.alert(`Hapus anggaran ${budget.categoryName}?`, message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: deleteAction },
    ]);
  }

  const today = getLocalDateKey(new Date());
  const expenseCategories = categories.filter((category) => category.type === 'expense');

  return (
    <View className="gap-3">
      <SectionHeader
        description="Per kategori dan rentang tanggal; pengeluaran tanpa kategori punya anggaran sendiri."
        right={
          <IconButton
            label="Tambah anggaran"
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            onPress={() => {
              setNotice(null);
              setEditingBudget(undefined);
              setIsFormOpen(true);
            }}
            variant="solid"
          />
        }
        title="Anggaran"
      />

      {notice ? <Notice message={notice} /> : null}

      {error ? (
        <Card className="gap-3 px-4 py-4">
          <Text className="text-[15px] font-semibold text-foreground">
            Anggaran belum dapat dimuat
          </Text>
          <Text className="text-[13px] leading-5 text-muted-foreground">{error}</Text>
          <Button onPress={refresh} size="sm" variant="outline">
            <Text className="text-foreground">Coba lagi</Text>
          </Button>
        </Card>
      ) : isLoading ? (
        <Card variant="subtle" className="gap-3 px-4 py-4">
          {[0, 1].map((row) => (
            <View className="flex-row items-center gap-3" key={row}>
              <Skeleton height={36} width={36} />
              <View className="flex-1 gap-1.5">
                <Skeleton width={row === 0 ? '55%' : '42%'} />
                <Skeleton height={10} width="30%" />
              </View>
            </View>
          ))}
        </Card>
      ) : budgets.length === 0 ? (
        <EmptyState
          description="Buat batas pengeluaran per kategori lewat tombol +."
          icon={{ ios: 'chart.pie', android: 'pie_chart', web: 'pie_chart' }}
          title="Belum ada anggaran"
        />
      ) : (
        <Card className="gap-0 overflow-hidden px-0 py-0">
          {budgets.map((budget, index) => (
            <View className={index > 0 ? 'border-t border-border' : ''} key={budget.id}>
              <BudgetCard
                budget={budget}
                isDeleting={deletingId === budget.id}
                onDelete={() => confirmDelete(budget)}
                onEdit={() => {
                  setNotice(null);
                  setEditingBudget(budget);
                  setIsFormOpen(true);
                }}
                today={today}
              />
            </View>
          ))}
        </Card>
      )}

      {isFormOpen ? (
        <BudgetForm
          budget={editingBudget}
          categories={expenseCategories}
          onClose={() => {
            setIsFormOpen(false);
            setEditingBudget(undefined);
          }}
          onSave={saveBudget}
        />
      ) : null}
    </View>
  );
}
