import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';

import { BudgetForm } from '@/components/finance/budget-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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

type BudgetSectionProps = {
  categories: FinanceCategory[];
  transactions: FinanceTransaction[];
};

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
  const overAmount = Math.abs(budget.remaining);

  return (
    <Card className="gap-3 px-4 py-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-base font-semibold text-foreground">{budget.categoryName}</Text>
          <Text className="text-xs text-muted-foreground">
            {formatDateKey(budget.periodStart)} – {formatDateKey(budget.periodEnd)}
            {' · '}
            {getStatus(budget, today)}
          </Text>
        </View>
        <Text className={`text-xs font-medium ${isOverLimit ? 'text-destructive' : 'text-primary'}`}>
          {percent}%
        </Text>
      </View>

      <View className="h-2 overflow-hidden rounded-full bg-muted">
        <View className="h-full bg-primary" style={{ width: `${barPercent}%` }} />
      </View>

      <View className="gap-1">
        <Text className="text-sm text-foreground">
          Terpakai {formatIDR(budget.spent)} dari {formatIDR(budget.effectiveLimit)}
        </Text>
        {budget.carryIn > 0 ? (
          <Text className="text-xs text-muted-foreground">
            Termasuk sisa periode sebelumnya {formatIDR(budget.carryIn)}
          </Text>
        ) : null}
        {isOverLimit ? (
          <Text className="text-sm font-medium text-destructive">
            Melebihi anggaran {formatIDR(overAmount)}. Transaksi tetap diizinkan.
          </Text>
        ) : (
          <Text className="text-sm text-muted-foreground">
            Sisa {formatIDR(budget.remaining)}
          </Text>
        )}
      </View>

      <View className="flex-row justify-end gap-2">
        <Button onPress={onEdit} size="sm" variant="outline">
          <Text className="text-foreground">Edit</Text>
        </Button>
        <Button disabled={isDeleting} onPress={onDelete} size="sm" variant="ghost">
          <Text className="text-foreground">{isDeleting ? 'Menghapus...' : 'Hapus'}</Text>
        </Button>
      </View>
    </Card>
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
          <Button
            accessibilityLabel="Tambah anggaran"
            onPress={() => {
              setNotice(null);
              setEditingBudget(undefined);
              setIsFormOpen(true);
            }}
            size="sm">
            <Text className="text-primary-foreground">Tambah</Text>
          </Button>
        }
        title="Anggaran"
      />

      {notice ? <Notice message={notice} /> : null}

      {error ? (
        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="text-base">Anggaran belum dapat dimuat</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onPress={refresh} variant="outline">
              <Text className="text-foreground">Coba lagi</Text>
            </Button>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <View className="items-center gap-2 py-5">
          <ActivityIndicator />
          <Text className="text-xs text-muted-foreground">Memuat anggaran...</Text>
        </View>
      ) : budgets.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Belum ada anggaran</CardTitle>
            <CardDescription>
              Buat batas pengeluaran per kategori. Pengeluaran tetap bisa dicatat meski melewati batas.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        budgets.map((budget) => (
          <BudgetCard
            budget={budget}
            isDeleting={deletingId === budget.id}
            key={budget.id}
            onDelete={() => confirmDelete(budget)}
            onEdit={() => {
              setNotice(null);
              setEditingBudget(budget);
              setIsFormOpen(true);
            }}
            today={today}
          />
        ))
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
