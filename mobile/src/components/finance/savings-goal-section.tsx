import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';

import { SavingsGoalForm } from '@/components/finance/savings-goal-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { formatIDR, getLocalDateKey } from '@/features/finance/format';
import {
  deleteFinanceSavingsGoal,
  loadFinanceSavingsGoals,
  saveFinanceSavingsGoal,
} from '@/features/finance/savings-goal-service';
import type {
  FinanceSavingsGoal,
  FinanceSavingsGoalDraft,
} from '@/features/finance/types';

function formatDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day, 12));
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Target tabungan gagal dimuat. Coba lagi.';
}

function SavingsGoalCard({
  goal,
  today,
  isDeleting,
  onEdit,
  onDelete,
}: {
  goal: FinanceSavingsGoal;
  today: string;
  isDeleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isComplete = goal.currentAmount >= goal.targetAmount;
  const isOverdue = !isComplete && goal.targetDate !== null && today > goal.targetDate;
  const percentage = Math.round((goal.currentAmount / goal.targetAmount) * 100);
  const barPercentage = Math.min(100, Math.max(0, percentage));
  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

  return (
    <Card className="gap-3 px-4 py-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-base font-semibold text-foreground">{goal.title}</Text>
          <Text className="text-xs text-muted-foreground">
            {goal.targetDate ? `Target ${formatDateKey(goal.targetDate)}` : 'Tanpa tanggal target'}
            {' · '}
            {isComplete ? 'Tercapai' : isOverdue ? 'Tenggat lewat' : 'Berjalan'}
          </Text>
        </View>
        <Text
          className={`text-xs font-medium ${
            isComplete ? 'text-primary' : isOverdue ? 'text-destructive' : 'text-muted-foreground'
          }`}>
          {percentage}%
        </Text>
      </View>

      <View className="h-2 overflow-hidden rounded-full bg-muted">
        <View className="h-full bg-primary" style={{ width: `${barPercentage}%` }} />
      </View>

      <View className="gap-1">
        <Text className="text-sm text-foreground">
          Terkumpul {formatIDR(goal.currentAmount)} dari {formatIDR(goal.targetAmount)}
        </Text>
        {isComplete ? (
          <Text className="text-sm font-medium text-primary">
            Target tabungan tercapai.
            {goal.currentAmount > goal.targetAmount
              ? ` Lebih ${formatIDR(goal.currentAmount - goal.targetAmount)}.`
              : ''}
          </Text>
        ) : (
          <Text className="text-sm text-muted-foreground">
            Kurang {formatIDR(remaining)}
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

export function SavingsGoalSection() {
  const [goals, setGoals] = useState<FinanceSavingsGoal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingGoal, setEditingGoal] = useState<FinanceSavingsGoal>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    void loadFinanceSavingsGoals()
      .then((loadedGoals) => {
        if (isMounted) {
          setGoals(loadedGoals);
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
  }, [reloadKey]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadKey((current) => current + 1);
  }, []);

  async function saveGoal(draft: FinanceSavingsGoalDraft, goalId?: string) {
    await saveFinanceSavingsGoal(draft, goalId);
    setIsFormOpen(false);
    setEditingGoal(undefined);
    setNotice(goalId ? 'Target tabungan berhasil diperbarui.' : 'Target tabungan berhasil disimpan.');
    refresh();
  }

  async function removeGoal(goal: FinanceSavingsGoal) {
    setDeletingId(goal.id);
    setError(null);
    try {
      await deleteFinanceSavingsGoal(goal.id);
      setNotice('Target tabungan berhasil dihapus.');
      refresh();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setDeletingId(null);
    }
  }

  function confirmDelete(goal: FinanceSavingsGoal) {
    const message = 'Menghapus target tidak mengubah saldo dompet atau transaksi.';
    const deleteAction = () => void removeGoal(goal);

    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Hapus target "${goal.title}"?\n\n${message}`)) {
        deleteAction();
      }
      return;
    }

    Alert.alert(`Hapus target "${goal.title}"?`, message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: deleteAction },
    ]);
  }

  const today = getLocalDateKey(new Date());

  return (
    <View className="gap-3">
      <SectionHeader
        description="Catat progres secara manual; target tidak mengubah transaksi atau saldo dompet."
        right={
          <Button
            accessibilityLabel="Tambah target tabungan"
            onPress={() => {
              setNotice(null);
              setEditingGoal(undefined);
              setIsFormOpen(true);
            }}
            size="sm">
            <Text className="text-primary-foreground">Tambah</Text>
          </Button>
        }
        title="Target tabungan"
      />

      {notice ? <Notice message={notice} /> : null}

      {error ? (
        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="text-base">Target tabungan belum dapat dimuat</CardTitle>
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
          <Text className="text-xs text-muted-foreground">Memuat target tabungan...</Text>
        </View>
      ) : goals.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Belum ada target tabungan</CardTitle>
            <CardDescription>
              Buat target, isi jumlah terkumpul saat ini, lalu perbarui progres kapan saja.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        goals.map((goal) => (
          <SavingsGoalCard
            goal={goal}
            isDeleting={deletingId === goal.id}
            key={goal.id}
            onDelete={() => confirmDelete(goal)}
            onEdit={() => {
              setNotice(null);
              setEditingGoal(goal);
              setIsFormOpen(true);
            }}
            today={today}
          />
        ))
      )}

      {isFormOpen ? (
        <SavingsGoalForm
          goal={editingGoal}
          onClose={() => {
            setIsFormOpen(false);
            setEditingGoal(undefined);
          }}
          onSave={saveGoal}
        />
      ) : null}
    </View>
  );
}
