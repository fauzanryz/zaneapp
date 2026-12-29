import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';

import { HabitForm } from '@/components/planner/habit-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { IconButton } from '@/components/ui/icon-button';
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

import { Text } from '@/components/ui/text';
import { Skeleton } from '@/components/ui/skeleton';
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
          <IconButton
            label="Tambah kebiasaan"
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            onPress={() => {
              setNotice(null);
              setEditingHabit(undefined);
              setIsFormOpen(true);
            }}
            variant="solid"
          />
        }
        title="Kebiasaan"
      />

      {notice ? <Notice message={notice} /> : null}

      {error ? (
        <Card variant="subtle" className="gap-3 px-4 py-4">
          <Notice message={error} tone="error" />
          <Button onPress={refresh} size="sm" variant="outline">
            <Text className="text-foreground">Coba lagi</Text>
          </Button>
        </Card>
      ) : isLoading ? (
        <Card variant="subtle" className="gap-3 px-4 py-4">
            <View className="flex-row items-center gap-3">
              <Skeleton height={36} width={36} />
              <View className="flex-1 gap-1.5">
                <Skeleton width="55%" />
                <Skeleton height={10} width="35%" />
              </View>
            </View>
            <View className="flex-row items-center gap-3">
              <Skeleton height={36} width={36} />
              <View className="flex-1 gap-1.5">
                <Skeleton width="45%" />
                <Skeleton height={10} width="30%" />
              </View>
            </View>
          </Card>
      ) : habits.length === 0 ? (
        <Card variant="subtle" className="flex-row items-center gap-3 px-4 py-4">
          <View className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card">
            <SymbolView name={{ ios: 'repeat', android: 'repeat', web: 'repeat' }} size={18} tintColor="#233D4D" />
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-semibold text-foreground">Belum ada kebiasaan</Text>
            <Text className="text-[13px] leading-5 text-muted-foreground">
              Belum ada kebiasaan. Tambahkan satu yang ingin kamu jaga lewat tombol +.
            </Text>
          </View>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden px-0 py-0">
          {habits.map((habit, index) => {
            const isBusy = busyId === habit.id;
            const countToday = habitCountOn(habit, today);
            const periodCount = habitPeriodCount(habit, today);
            const isMet = isHabitPeriodMet(habit, today);
            const streak = calculateHabitStreak(habit, today);
            const periodLabel = habit.frequency === 'weekly' ? 'Minggu ini' : 'Hari ini';
            const streakLabel =
              streak > 0
                ? `Streak ${streak} ${habit.frequency === 'weekly' ? 'minggu' : 'hari'}`
                : 'Belum ada streak';
            const barPercent = Math.min(100, (periodCount / Math.max(habit.targetPerPeriod, 1)) * 100);
            const canAdd = countToday < Math.max(habit.targetPerPeriod, 1);
            return (
              <View
                className={`gap-3 px-4 py-4 ${index > 0 ? 'border-t border-border' : ''}`}
                key={habit.id}>
                <View className="flex-row items-start gap-2">
                  <View className="min-w-0 flex-1 gap-0.5">
                    <Text className="text-[15px] font-semibold text-foreground">{habit.name}</Text>
                    <Text className="text-xs text-muted-foreground">
                      {habit.frequency === 'weekly' ? 'Mingguan' : 'Harian'} · target{' '}
                      {habit.targetPerPeriod}× · {streakLabel}
                    </Text>
                  </View>
                  <IconButton
                    disabled={isBusy}
                    label={`Edit kebiasaan ${habit.name}`}
                    name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                    onPress={() => {
                      setNotice(null);
                      setEditingHabit(habit);
                      setIsFormOpen(true);
                    }}
                    tone="muted"
                  />
                  <IconButton
                    disabled={isBusy}
                    label={`Hapus kebiasaan ${habit.name}`}
                    name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                    onPress={() => confirmDelete(habit)}
                    tone="destructive"
                  />
                </View>

                <View className="gap-1.5">
                  <View className="h-1.5 overflow-hidden rounded-full bg-secondary">
                    <View
                      className={`h-full rounded-full ${isMet ? 'bg-highlight' : 'bg-primary'}`}
                      style={{ width: `${barPercent}%` }}
                    />
                  </View>
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="text-xs text-muted-foreground">
                      {periodLabel} {periodCount}/{habit.targetPerPeriod}
                      {habit.frequency === 'weekly' ? ` · hari ini ${countToday}×` : ''}
                    </Text>
                    <Text
                      className={`text-[13px] font-medium ${
                        isMet ? 'text-brand' : 'text-muted-foreground'
                      }`}>
                      {isMet
                        ? 'Tercapai'
                        : `Butuh ${habit.targetPerPeriod - periodCount}× lagi`}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center justify-end gap-2">
                  <Pressable
                    accessibilityLabel="Kurangi satu kali hari ini"
                    accessibilityRole="button"
                    className={`h-9 w-9 items-center justify-center rounded-full border border-border ${
                      isBusy || countToday === 0 ? 'opacity-40' : 'bg-card active:scale-[0.97] active:opacity-75'
                    }`}
                    disabled={isBusy || countToday === 0}
                    hitSlop={4}
                    onPress={() => void changeCount(habit, -1)}>
                    <SymbolView
                      name={{ ios: 'minus', android: 'remove', web: 'remove' }}
                      size={16}
                      tintColor="#0F172A"
                    />
                  </Pressable>
                  <Pressable
                    accessibilityLabel={
                      habit.frequency === 'weekly' || habit.targetPerPeriod > 1
                        ? 'Tambah satu kali hari ini'
                        : 'Tandai selesai hari ini'
                    }
                    accessibilityRole="button"
                    className={`h-9 flex-row items-center gap-1.5 rounded-full bg-primary px-4 active:opacity-80 ${
                      isBusy || !canAdd ? 'opacity-40' : ''
                    }`}
                    disabled={isBusy || !canAdd}
                    hitSlop={4}
                    onPress={() => void changeCount(habit, 1)}>
                    <SymbolView
                      name={{ ios: 'plus', android: 'add', web: 'add' }}
                      size={16}
                      tintColor="#ffffff"
                    />
                    <Text className="text-[13px] font-medium text-primary-foreground">
                      Hari ini
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </Card>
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
