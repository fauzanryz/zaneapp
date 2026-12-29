import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { SavingsGoalForm } from '@/components/finance/savings-goal-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { IconButton } from '@/components/ui/icon-button';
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

import { Text } from '@/components/ui/text';
import { Skeleton } from '@/components/ui/skeleton';
function formatDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day, 12));
}

const tabular = { fontVariant: ['tabular-nums'] } as const;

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
    <View className="gap-3 px-4 py-4">
      <View className="flex-row items-start gap-2">
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="text-[15px] font-semibold text-foreground" numberOfLines={1}>
            {goal.title}
          </Text>
          <Text className="text-xs text-muted-foreground">
            {goal.targetDate ? `Target ${formatDateKey(goal.targetDate)}` : 'Tanpa tanggal target'} ·{' '}
            {isComplete ? 'Tercapai' : isOverdue ? 'Tenggat lewat' : 'Berjalan'}
          </Text>
        </View>
        <IconButton
          disabled={isDeleting}
          label={`Edit target ${goal.title}`}
          name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
          onPress={onEdit}
          tone="muted"
        />
        <IconButton
          disabled={isDeleting}
          label={`Hapus target ${goal.title}`}
          name={{ ios: 'trash', android: 'delete', web: 'delete' }}
          onPress={onDelete}
          tone="destructive"
        />
      </View>

      <View className="gap-1.5">
        <View className="h-1.5 overflow-hidden rounded-full bg-secondary">
          <View
            className={`h-full rounded-full ${isComplete ? 'bg-highlight' : isOverdue ? 'bg-destructive' : 'bg-highlight'}`}
            style={{ width: `${barPercentage}%` }}
          />
        </View>
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-xs text-muted-foreground" style={tabular}>
            {formatIDR(goal.currentAmount)} / {formatIDR(goal.targetAmount)}
          </Text>
          <Text
            className={`text-[13px] font-medium ${
              isComplete ? 'text-brand' : 'text-foreground'
            }`}
            style={tabular}>
            {isComplete
              ? goal.currentAmount > goal.targetAmount
                ? `Lebih ${formatIDR(goal.currentAmount - goal.targetAmount)}`
                : 'Tercapai'
              : `Kurang ${formatIDR(remaining)}`}
          </Text>
        </View>
      </View>
    </View>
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
          <IconButton
            label="Tambah target tabungan"
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            onPress={() => {
              setNotice(null);
              setEditingGoal(undefined);
              setIsFormOpen(true);
            }}
            variant="solid"
          />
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
        <Card className="gap-0 overflow-hidden px-0 py-0">
          {goals.map((goal, index) => (
            <View className={index > 0 ? 'border-t border-border' : ''} key={goal.id}>
              <SavingsGoalCard
                goal={goal}
                isDeleting={deletingId === goal.id}
                onDelete={() => confirmDelete(goal)}
                onEdit={() => {
                  setNotice(null);
                  setEditingGoal(goal);
                  setIsFormOpen(true);
                }}
                today={today}
              />
            </View>
          ))}
        </Card>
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
