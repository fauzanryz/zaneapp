import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';

import { HabitForm } from '@/components/planner/habit-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { getLocalDateKey } from '@/features/finance/format';
import {
  calculateHabitStreak,
  habitCountOn,
  habitPeriodCount,
  isHabitPeriodMet,
} from '@/features/planner/habit-domain';
import {
  deletePlannerHabit,
  loadPlannerHabits,
  savePlannerHabit,
  setHabitCount,
} from '@/features/planner/habit-service';
import type { PlannerHabit, PlannerHabitDraft } from '@/features/planner/types';

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Kebiasaan gagal dimuat. Coba lagi.';
}

export function HabitSection() {
  const [habits, setHabits] = useState<PlannerHabit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingHabit, setEditingHabit] = useState<PlannerHabit>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    void loadPlannerHabits()
      .then((loaded) => {
        if (isMounted) {
          setHabits(loaded);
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

  const today = getLocalDateKey(new Date());

  async function saveHabit(draft: PlannerHabitDraft, habitId?: string) {
    await savePlannerHabit(draft, habitId);
    setIsFormOpen(false);
    setEditingHabit(undefined);
    setNotice(habitId ? 'Kebiasaan berhasil diperbarui.' : 'Kebiasaan berhasil disimpan.');
    refresh();
  }

  async function changeCount(habit: PlannerHabit, delta: number) {
    setBusyId(habit.id);
    setError(null);
    try {
      const next = Math.min(20, Math.max(0, habitCountOn(habit, today) + delta));
      await setHabitCount(habit.id, today, next);
      refresh();
    } catch (logError) {
      setError(getErrorMessage(logError));
    } finally {
      setBusyId(null);
    }
  }

  async function removeHabit(habit: PlannerHabit) {
    setBusyId(habit.id);
    setError(null);
    try {
      await deletePlannerHabit(habit.id);
      setNotice('Kebiasaan beserta catatannya berhasil dihapus.');
      refresh();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setBusyId(null);
    }
  }

  function confirmDelete(habit: PlannerHabit) {
    const message = 'Kebiasaan ini dan seluruh catatan hariannya dihapus permanen.';
    const action = () => void removeHabit(habit);
    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Hapus kebiasaan "${habit.name}"?\n\n${message}`)) {
        action();
      }
      return;
    }
    Alert.alert(`Hapus kebiasaan "${habit.name}"?`, message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: action },
    ]);
  }

  return (
    <View className="gap-3">
      <SectionHeader
        description="Harian atau mingguan (Senin–Minggu). Satu periode dianggap tercapai bila jumlahnya memenuhi target."
        right={
          <Button
            accessibilityLabel="Tambah kebiasaan"
            onPress={() => {
              setNotice(null);
              setEditingHabit(undefined);
              setIsFormOpen(true);
            }}
            size="sm">
            <Text className="text-primary-foreground">Tambah</Text>
          </Button>
        }
        title="Kebiasaan"
      />

      {notice ? <Notice message={notice} /> : null}

      {error ? (
        <Card variant="subtle" className="gap-3 px-4 py-4">
          <Notice message={error} tone="error" />
          <Button onPress={refresh} variant="outline">
            <Text className="text-foreground">Coba lagi</Text>
          </Button>
        </Card>
      ) : isLoading ? (
        <View className="items-center gap-2 py-5">
          <ActivityIndicator />
          <Text className="text-xs text-muted-foreground">Memuat kebiasaan...</Text>
        </View>
      ) : habits.length === 0 ? (
        <Card variant="subtle" className="px-4 py-4">
          <Text className="text-sm leading-5 text-muted-foreground">
            Belum ada kebiasaan. Tambahkan satu yang ingin kamu jaga.
          </Text>
        </Card>
      ) : (
        habits.map((habit) => {
          const isBusy = busyId === habit.id;
          const countToday = habitCountOn(habit, today);
          const periodCount = habitPeriodCount(habit, today);
          const isMet = isHabitPeriodMet(habit, today);
          const streak = calculateHabitStreak(habit, today);
          const periodLabel = habit.frequency === 'weekly' ? 'Minggu ini' : 'Hari ini';
          const streakLabel =
            streak > 0
              ? `${streak} ${habit.frequency === 'weekly' ? 'minggu' : 'hari'}`
              : 'Belum ada streak';
          return (
            <Card className="gap-3 px-4 py-4" key={habit.id}>
              <View className="flex-row items-start justify-between gap-3">
                <View className="min-w-0 flex-1 gap-1">
                  <Text className="text-base font-semibold text-foreground">{habit.name}</Text>
                  <Text className="text-xs text-muted-foreground">
                    {habit.frequency === 'weekly' ? 'Mingguan' : 'Harian'} · target{' '}
                    {habit.targetPerPeriod}×
                  </Text>
                </View>
                <Badge label={streakLabel} tone={streak > 0 ? 'positive' : 'outline'} />
              </View>

              <View className="gap-1">
                <Text className="text-sm font-medium text-foreground">
                  {periodLabel} {periodCount}/{habit.targetPerPeriod}
                </Text>
                <Text className="text-xs text-muted-foreground">
                  {isMet
                    ? 'Target periode ini tercapai.'
                    : habit.frequency === 'weekly'
                      ? `Hari ini ${countToday}× · butuh ${habit.targetPerPeriod - periodCount}× lagi minggu ini.`
                      : `Butuh ${habit.targetPerPeriod - countToday}× lagi hari ini.`}
                </Text>
              </View>

              <View className="flex-row flex-wrap justify-end gap-2">
                <Button
                  accessibilityLabel={
                    habit.frequency === 'weekly' || habit.targetPerPeriod > 1
                      ? 'Tambah satu kali hari ini'
                      : 'Tandai selesai hari ini'
                  }
                  disabled={isBusy || countToday >= Math.max(habit.targetPerPeriod, 1)}
                  onPress={() => void changeCount(habit, 1)}
                  size="sm">
                  <Text className="text-primary-foreground">+1 hari ini</Text>
                </Button>
                <Button
                  accessibilityLabel="Kurangi satu kali hari ini"
                  disabled={isBusy || countToday === 0}
                  onPress={() => void changeCount(habit, -1)}
                  size="sm"
                  variant="outline">
                  <Text className="text-foreground">−1</Text>
                </Button>
                <Button
                  disabled={isBusy}
                  onPress={() => {
                    setNotice(null);
                    setEditingHabit(habit);
                    setIsFormOpen(true);
                  }}
                  size="sm"
                  variant="outline">
                  <Text className="text-foreground">Edit</Text>
                </Button>
                <Button
                  disabled={isBusy}
                  onPress={() => confirmDelete(habit)}
                  size="sm"
                  variant="ghost">
                  <Text className="text-destructive">Hapus</Text>
                </Button>
              </View>
            </Card>
          );
        })
      )}

      {isFormOpen ? (
        <HabitForm
          habit={editingHabit}
          onClose={() => {
            setIsFormOpen(false);
            setEditingHabit(undefined);
          }}
          onSave={saveHabit}
        />
      ) : null}
    </View>
  );
}
