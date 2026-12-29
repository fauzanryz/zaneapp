import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from '@/components/ui/icon';
import { ActivityIndicator, AppState, RefreshControl, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlannerScreen } from '@/components/planner/planner-screen';
import { WeatherCard } from '@/components/weather/weather-card';
import { AppBar } from '@/components/app-bar';
import { AmbientBackground } from '@/components/ui/ambient-background';
import { ListCard, ListRow } from '@/components/list-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { useAuth } from '@/contexts/use-auth';
import { loadFinanceSnapshot } from '@/features/finance/finance-service';
import { loadFinanceBudgets } from '@/features/finance/budget-service';
import { loadFinanceSavingsGoals } from '@/features/finance/savings-goal-service';
import { loadFinanceDebts } from '@/features/finance/debt-service';
import { summarizeDebts } from '@/features/finance/debt-domain';
import { formatFinanceDate, formatIDR, formatIDRCompact, getLocalDateKey } from '@/features/finance/format';
import type {
  FinanceBudgetUsage,
  FinanceSavingsGoal,
  FinanceSnapshot,
} from '@/features/finance/types';
import { subscribeUserRealtime } from '@/lib/realtime';
import { formatPlannerDate, getPlannerHomePreview } from '@/features/planner/planner-domain';
import { loadPlannerTasks, setPlannerTaskStatus } from '@/features/planner/planner-service';
import type { PlannerTask } from '@/features/planner/types';
import {
  calculatePrayerSchedule,
  formatPrayerCountdown,
  formatPrayerTime,
  loadPrayerSettings,
} from '@/features/prayer/prayer-service';
import type { PrayerSchedule, PrayerSettings } from '@/features/prayer/prayer-service';

import { Text } from '@/components/ui/text';
const tabular = { fontVariant: ['tabular-nums'] } as const;

const quickActions = [
  {
    key: 'income',
    label: 'Pemasukan',
    icon: { ios: 'plus.circle.fill', android: 'add_circle', web: 'add_circle' },
    tint: '#15803D',
    surface: '#E6F4EC',
    edge: '#CBE6D6',
  },
  {
    key: 'expense',
    label: 'Pengeluaran',
    icon: { ios: 'minus.circle.fill', android: 'remove_circle', web: 'remove_circle' },
    tint: '#B91C1C',
    surface: '#FBEAEA',
    edge: '#F1D2D2',
  },
  {
    key: 'finance',
    label: 'Keuangan',
    icon: { ios: 'wallet.bifold', android: 'account_balance_wallet', web: 'account_balance_wallet' },
    tint: '#233D4D',
    surface: '#E9EEF3',
    edge: '#D7E0E8',
  },
  {
    key: 'transfer',
    label: 'Transfer',
    icon: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
    tint: '#B4641C',
    surface: '#FBF0E2',
    edge: '#F3DFC4',
  },
] as const;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Ringkasan keuangan gagal dimuat.';
}

function getPrayerErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Jadwal salat gagal dimuat.';
}

function getPlannerErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Ringkasan tugas gagal dimuat.';
}

export default function HomeScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [snapshot, setSnapshot] = useState<FinanceSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [prayerSettings, setPrayerSettings] = useState<PrayerSettings | null>(null);
  const [isPrayerLoading, setIsPrayerLoading] = useState(true);
  const [prayerError, setPrayerError] = useState<string | null>(null);
  const [plannerTasks, setPlannerTasks] = useState<PlannerTask[]>([]);
  const [isPlannerLoading, setIsPlannerLoading] = useState(true);
  const [plannerError, setPlannerError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [isPlannerOpen, setIsPlannerOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hideBalance, setHideBalance] = useState(false);
  const [budgetState, setBudgetState] = useState<{
    snapshot: FinanceSnapshot;
    budgets: FinanceBudgetUsage[];
  } | null>(null);
  const [savingsGoals, setSavingsGoals] = useState<FinanceSavingsGoal[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [debtsSummary, setDebtsSummary] = useState<ReturnType<typeof summarizeDebts> | null>(null);
  const [goalsLoaded, setGoalsLoaded] = useState(false);
  const allBudgets = budgetState && budgetState.snapshot === snapshot ? budgetState.budgets : [];
  const todayKey = getLocalDateKey(now);
  const runningBudgets = allBudgets.filter(
    (budget) => budget.periodStart <= todayKey && todayKey <= budget.periodEnd
  );
  const activeGoal = savingsGoals.find((goal) => goal.currentAmount < goal.targetAmount);
  const budgetsPending = snapshot !== null && budgetState?.snapshot !== snapshot;
  const cashFlow7 = snapshot
    ? (() => {
        const days: { key: string; label: string; net: number }[] = [];
        for (let offset = 6; offset >= 0; offset -= 1) {
          const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
          days.push({
            key: getLocalDateKey(date),
            label: date.toLocaleDateString('id-ID', { weekday: 'narrow' }),
            net: 0,
          });
        }
        const byKey = new Map(days.map((day) => [day.key, day]));
        for (const transaction of snapshot.transactions) {
          const day = byKey.get(getLocalDateKey(new Date(transaction.occurredAt)));
          if (day) {
            day.net += transaction.type === 'income' ? transaction.amount : -transaction.amount;
          }
        }
        return days;
      })()
    : [];
  const cashFlowMax = Math.max(1, ...cashFlow7.map((day) => Math.abs(day.net)));
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);
  const plannerToday = getLocalDateKey(now);
  const plannerPreview = getPlannerHomePreview(plannerTasks, plannerToday);
  const dateLabel = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const hour = now.getHours();
  const greeting = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
  const hasOverdueTask = plannerTasks.some(
    (task) => task.status !== 'done' && task.dueDate !== null && task.dueDate < plannerToday
  );
  const showBellDot = hasOverdueTask || (prayerSettings === null && !isLoading && !error);
  const onboardingSteps = [
    {
      key: 'transaction',
      title: 'Catat transaksi pertama',
      done: (snapshot?.transactions.length ?? 0) > 0,
      action: () => router.push({ pathname: '/finance', params: { addType: 'expense' } }),
    },
    {
      key: 'budget',
      title: 'Buat anggaran bulanan',
      done: allBudgets.length > 0,
      action: () => router.push('/finance'),
    },
    {
      key: 'task',
      title: 'Tulis tugas pertama',
      done: plannerTasks.length > 0,
      action: () => setIsPlannerOpen(true),
    },
    {
      key: 'prayer',
      title: 'Atur lokasi jadwal salat',
      done: prayerSettings !== null,
      action: () => router.push('/prayer'),
    },
  ];
  const showOnboarding =
    snapshot !== null && !isLoading && snapshot.transactions.length === 0 && onboardingSteps.some((step) => !step.done);
  const updatedLabel = lastUpdated
    ? lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    : null;

  const refreshPlannerTasks = useCallback(async () => {
    setIsPlannerLoading(true);
    setPlannerError(null);
    try {
      setPlannerTasks(await loadPlannerTasks());
    } catch (loadError) {
      setPlannerError(getPlannerErrorMessage(loadError));
    } finally {
      setIsPlannerLoading(false);
    }
  }, []);

  const loadAll = useCallback(async (isCurrent: () => boolean) => {
    const prayers = loadPrayerSettings()
      .then((settings) => {
        if (isCurrent()) {
          setPrayerSettings(settings);
          setPrayerError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (isCurrent()) {
          setPrayerSettings(null);
          setPrayerError(getPrayerErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (isCurrent()) {
          setIsPrayerLoading(false);
        }
      });

    const finance = loadFinanceSnapshot()
      .then((data) => {
        if (isCurrent()) {
          setSnapshot(data);
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (isCurrent()) {
          setSnapshot(null);
          setError(getErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (isCurrent()) {
          setIsLoading(false);
        }
      });

    const tasks = loadPlannerTasks()
      .then((loadedTasks) => {
        if (isCurrent()) {
          setPlannerTasks(loadedTasks);
          setPlannerError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (isCurrent()) {
          setPlannerError(getPlannerErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (isCurrent()) {
          setIsPlannerLoading(false);
        }
      });

    const goals = loadFinanceSavingsGoals()
      .then((loaded) => {
        if (isCurrent()) {
          setSavingsGoals(loaded);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (isCurrent()) {
          setGoalsLoaded(true);
        }
      });

    const debts = loadFinanceDebts()
      .then((loaded) => {
        if (isCurrent()) {
          setDebtsSummary(summarizeDebts(loaded, getLocalDateKey(new Date())));
        }
      })
      .catch(() => undefined);

    await Promise.all([prayers, finance, tasks, goals, debts]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      void Promise.resolve()
        .then(() => loadAll(() => isMounted))
        .then(() => {
          if (isMounted) {
            setLastUpdated(new Date());
          }
        });
      return () => {
        isMounted = false;
      };
    }, [loadAll])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void loadAll(() => true)
      .then(() => setLastUpdated(new Date()))
      .finally(() => setRefreshing(false));
  }, [loadAll]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!userId) {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = subscribeUserRealtime(userId, () => {
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        void loadAll(() => true).then(() => setLastUpdated(new Date()));
      }, 800);
    });
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
      unsubscribe();
    };
  }, [loadAll, userId]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void loadAll(() => true).then(() => setLastUpdated(new Date()));
      }
    });
    return () => subscription.remove();
  }, [loadAll]);

  let prayerSchedule: PrayerSchedule | null = null;
  let prayerScheduleError: string | null = null;
  if (prayerSettings) {
    try {
      prayerSchedule = calculatePrayerSchedule(prayerSettings, now);
    } catch (calculationError) {
      prayerScheduleError =
        calculationError instanceof Error
          ? calculationError.message
          : 'Jadwal salat tidak dapat dihitung.';
    }
  }

  useEffect(() => {
    if (!snapshot) {
      return;
    }
    let isMounted = true;
    const currentSnapshot = snapshot;
    void loadFinanceBudgets(currentSnapshot.transactions, currentSnapshot.categories)
      .then((budgets) => {
        if (isMounted) {
          setBudgetState({ snapshot: currentSnapshot, budgets });
        }
      })
      .catch(() => {
        if (isMounted) {
          setBudgetState({ snapshot: currentSnapshot, budgets: [] });
        }
      });
    return () => {
      isMounted = false;
    };
  }, [snapshot]);

  async function toggleTask(task: PlannerTask) {
    setTogglingTaskId(task.id);
    setPlannerError(null);
    try {
      const nextStatus =
        task.status === 'todo' ? 'in_progress' : task.status === 'in_progress' ? 'done' : 'todo';
      const updated = await setPlannerTaskStatus(task.id, nextStatus);
      setPlannerTasks((current) =>
        current.map((item) => (item.id === task.id ? updated : item))
      );
    } catch (toggleError) {
      setPlannerError(getPlannerErrorMessage(toggleError));
    } finally {
      setTogglingTaskId(null);
    }
  }

  function runQuickAction(key: (typeof quickActions)[number]['key']) {
    if (key === 'income' || key === 'expense') {
      router.push({ pathname: '/finance', params: { addType: key } });
      return;
    }
    if (key === 'transfer') {
      router.push({ pathname: '/finance', params: { addType: 'transfer' } });
      return;
    }
    if (key === 'finance') {
      router.push('/finance');
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <AmbientBackground />
      <ScrollView
        className="flex-1"
        contentContainerClassName="mx-auto w-full max-w-[720px] gap-6 px-5 pb-24 pt-4"
        refreshControl={
          <RefreshControl
            colors={['#233D4D']}
            onRefresh={handleRefresh}
            refreshing={refreshing}
            tintColor="#233D4D"
          />
        }
        showsVerticalScrollIndicator={false}>
        <AppBar
          right={
            <Pressable
              accessibilityLabel="Pusat notifikasi"
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card active:scale-[0.97] active:opacity-75"
              hitSlop={8}
              onPress={() => router.push('/notifications')}>
              <SymbolView
                name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
                size={20}
                tintColor="#0F172A"
              />
              {showBellDot ? (
                <View
                  className="absolute right-2 top-2 rounded-full bg-[#233D4D]"
                  style={{ height: 7, width: 7 }}
                />
              ) : null}
            </Pressable>
          }
          subtitle={updatedLabel ? `${dateLabel} · Diperbarui ${updatedLabel}` : dateLabel}
          title={greeting}
        />

      {/* Balance */}
      <View
        className="overflow-hidden rounded-3xl border border-border bg-card"
        style={{
          elevation: 2,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.06,
          shadowRadius: 12,
        }}>
        <View className="h-1 w-full" style={{ backgroundColor: '#E08A3C' }} />
        <View className="gap-2 px-5 pb-4 pt-5">
          <View className="flex-row items-center gap-2">
            <Text className="text-[12px] text-[#64748B]">Total saldo</Text>
            <Pressable
              accessibilityLabel={hideBalance ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => setHideBalance((current) => !current)}>
              <SymbolView
                name={
                  hideBalance
                    ? { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' }
                    : { ios: 'eye', android: 'visibility', web: 'visibility' }
                }
                size={15}
                tintColor="#64748B"
              />
            </Pressable>
          </View>
          {snapshot ? (
            <>
              <Text
                className="text-[34px] font-semibold leading-10 tracking-[-0.03em] text-foreground"
                style={tabular}>
                {hideBalance ? 'Rp ••••••' : formatIDRCompact(snapshot.balance)}
              </Text>
              <Text className="text-[12px] text-[#64748B]">
                {snapshot.wallets.filter((wallet) => !wallet.isArchived).length} dompet aktif
              </Text>
            </>
          ) : isLoading ? (
            <>
              <Skeleton height={34} width={190} />
              <Skeleton height={12} width={90} />
            </>
          ) : (
            <Text
              className="text-[34px] font-semibold leading-10 tracking-[-0.02em] text-[#64748B]"
              style={tabular}>
              Rp0
            </Text>
          )}
        </View>

        {snapshot && cashFlow7.length > 0 ? (
          <View className="gap-1.5 border-t border-border px-4 py-3">
            <View className="gap-1.5 rounded-2xl px-3 py-2.5" style={{ backgroundColor: '#EAEEF2' }}>
              <Text className="px-1 text-[12px] text-[#64748B]">Arus kas 7 hari</Text>
              <View className="flex-row items-end gap-2">
                {cashFlow7.map((day) => {
                  const height = Math.max(3, Math.round((Math.abs(day.net) / cashFlowMax) * 28));
                  return (
                    <View className="flex-1 items-center gap-1" key={day.key}>
                      <View
                        style={{
                          height,
                          width: '100%',
                          borderRadius: 3,
                          backgroundColor:
                            day.net > 0
                              ? '#233D4D'
                              : day.net < 0
                                ? '#B91C1C'
                                : '#DCE3E9',
                        }}
                      />
                      <Text className="text-[9px] text-[#64748B]">{day.label}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        ) : null}

        {snapshot ? (
          <View className="flex-row border-t border-border">
            <View className="flex-1 gap-0.5 px-5 py-3">
              <Text className="text-[12px] text-[#64748B]">Masuk bulan ini</Text>
              <Text className="text-sm font-semibold text-foreground" style={tabular}>
                {hideBalance ? '+ Rp ••••••' : `+ ${formatIDR(snapshot.monthIncome)}`}
              </Text>
            </View>
            <View className="w-px bg-border" />
            <View className="flex-1 gap-0.5 px-5 py-3">
              <Text className="text-[12px] text-[#64748B]">Keluar bulan ini</Text>
              <Text className="text-sm font-semibold text-foreground" style={tabular}>
                {hideBalance ? '− Rp ••••••' : `− ${formatIDR(snapshot.monthExpense)}`}
              </Text>
            </View>
          </View>
        ) : isLoading ? (
          <View className="flex-row border-t border-border px-5 py-3">
            <Skeleton height={12} width={110} />
          </View>
        ) : null}
      </View>

      {/* Quick actions */}
      <View className="flex-row rounded-2xl border border-border bg-card px-2 py-3">
        {quickActions.map((action) => (
          <Pressable
            accessibilityLabel={action.label}
            accessibilityRole="button"
            className="flex-1 items-center gap-1.5 rounded-xl py-1 active:scale-[0.97] active:opacity-75"
            key={action.key}
            onPress={() => runQuickAction(action.key)}>
            <View
              className="h-11 w-11 items-center justify-center rounded-full border"
              style={{ backgroundColor: action.surface, borderColor: action.edge }}>
              <SymbolView name={action.icon} size={20} tintColor={action.tint} />
            </View>
            <Text className="text-[12px] font-medium text-foreground">{action.label}</Text>
          </Pressable>
        ))}
      </View>

      {error && !snapshot ? <Notice message={error} tone="error" /> : null}

      {/* Onboarding checklist */}
      {showOnboarding ? (
        <View className="gap-2">
          <Text className="px-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
            Mulai di sini
          </Text>
          <ListCard>
            {onboardingSteps.map((step, index) => (
              <ListRow
                divider={index > 0}
                key={step.key}
                leading={
                  <SymbolView
                    name={
                      step.done
                        ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
                        : { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' }
                    }
                    size={20}
                    tintColor={step.done ? '#233D4D' : '#64748B'}
                  />
                }
                onPress={step.done ? undefined : step.action}
                title={step.title}
              />
            ))}
          </ListCard>
        </View>
      ) : null}

      {/* Monthly budget summary */}
      {snapshot ? (
        <Pressable
          accessibilityLabel="Ringkasan anggaran bulan ini"
          accessibilityRole="button"
          className="active:opacity-80"
          onPress={() => router.push('/finance')}>
          <Card variant="subtle" className="gap-2 px-4 py-3">
            {budgetsPending ? (
              <View className="gap-2">
                <View className="flex-row items-center justify-between">
                  <Skeleton width={140} height={12} />
                  <Skeleton width={36} height={12} />
                </View>
                <Skeleton height={6} />
                <Skeleton width={120} height={10} />
              </View>
            ) : runningBudgets.length > 0 ? (
              (() => {
                const totalLimit = runningBudgets.reduce(
                  (sum, budget) => sum + budget.effectiveLimit,
                  0
                );
                const totalSpent = runningBudgets.reduce((sum, budget) => sum + budget.spent, 0);
                const percent =
                  totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
                const isOver = totalSpent > totalLimit;
                const topBudgets = [...runningBudgets]
                  .sort(
                    (left, right) =>
                      right.spent / Math.max(right.effectiveLimit, 1) -
                      left.spent / Math.max(left.effectiveLimit, 1)
                  )
                  .slice(0, 3);
                return (
                  <>
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="text-[13px] font-medium text-foreground">
                        Anggaran bulan ini
                      </Text>
                      <Text
                        className={`text-[13px] font-semibold ${
                          isOver ? 'text-destructive' : 'text-[#233D4D]'
                        }`}
                        style={tabular}>
                        {percent}%
                      </Text>
                    </View>
                    <Text className="text-[12px] text-muted-foreground" style={tabular}>
                      {formatIDR(totalSpent)} dari {formatIDR(totalLimit)}
                    </Text>
                    <View className="gap-2 pt-1">
                      {topBudgets.map((budget) => {
                        const budgetPercent = Math.min(
                          100,
                          Math.round((budget.spent / Math.max(budget.effectiveLimit, 1)) * 100)
                        );
                        const over = budget.spent > budget.effectiveLimit;
                        return (
                          <View className="gap-1" key={budget.id}>
                            <View className="flex-row items-center justify-between gap-2">
                              <Text
                                className="flex-1 text-[12px] text-foreground"
                                numberOfLines={1}>
                                {budget.categoryName}
                              </Text>
                              <Text
                                className={`text-[12px] ${
                                  over ? 'text-destructive' : 'text-muted-foreground'
                                }`}
                                style={tabular}>
                                {formatIDR(budget.spent)} / {formatIDR(budget.effectiveLimit)}
                              </Text>
                            </View>
                            <View className="h-1 overflow-hidden rounded-full bg-secondary">
                              <View
                                className={`h-full rounded-full ${
                                  over ? 'bg-destructive' : 'bg-[#233D4D]'
                                }`}
                                style={{ width: `${budgetPercent}%` }}
                              />
                            </View>
                          </View>
                        );
                      })}
                      {runningBudgets.length > topBudgets.length ? (
                        <Text className="text-[12px] text-muted-foreground">
                          +{runningBudgets.length - topBudgets.length} anggaran lain
                        </Text>
                      ) : null}
                    </View>
                  </>
                );
              })()
            ) : (
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-[13px] text-muted-foreground">
                  Belum ada anggaran bulan ini
                </Text>
                <Text className="text-[13px] font-medium text-[#233D4D]">Atur</Text>
              </View>
            )}
          </Card>
        </Pressable>
      ) : null}

      {/* Nearest savings goal */}
      {snapshot && !goalsLoaded ? (
        <Card variant="subtle" className="gap-2 px-4 py-3">
          <View className="flex-row items-center justify-between">
            <Skeleton height={12} width={120} />
            <Skeleton height={12} width={32} />
          </View>
          <Skeleton height={6} />
          <Skeleton height={10} width={110} />
        </Card>
      ) : activeGoal ? (
        (() => {
          const percent = Math.min(
            100,
            Math.round((activeGoal.currentAmount / Math.max(activeGoal.targetAmount, 1)) * 100)
          );
          return (
            <Pressable
              accessibilityLabel={`Target tabungan ${activeGoal.title}`}
              accessibilityRole="button"
              className="active:opacity-80"
              onPress={() => router.push('/finance')}>
              <Card variant="subtle" className="gap-2 px-4 py-3">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="flex-1 text-[13px] font-medium text-foreground" numberOfLines={1}>
                    {activeGoal.title}
                  </Text>
                  <Text className="text-[13px] font-semibold text-[#233D4D]" style={tabular}>
                    {percent}%
                  </Text>
                </View>
                <View className="h-1.5 overflow-hidden rounded-full bg-secondary">
                  <View className="h-full rounded-full bg-[#233D4D]" style={{ width: `${percent}%` }} />
                </View>
                <Text className="text-[12px] text-muted-foreground" style={tabular}>
                  {formatIDR(activeGoal.currentAmount)} dari {formatIDR(activeGoal.targetAmount)}
                </Text>
              </Card>
            </Pressable>
          );
        })()
      ) : null}

      {/* Unsettled debts */}
      {debtsSummary && debtsSummary.unsettledCount > 0 ? (
        <Pressable
          accessibilityLabel="Ringkasan utang dan piutang"
          accessibilityRole="button"
          className="active:opacity-80"
          onPress={() => router.push('/finance')}>
          <Card variant="subtle" className="flex-row items-center gap-3 px-4 py-3">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-secondary">
              <SymbolView
                name={{ ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' }}
                size={18}
                tintColor="#0F172A"
              />
            </View>
            <View className="min-w-0 flex-1 gap-0.5">
              <Text className="text-[13px] font-medium text-foreground">
                {debtsSummary.unsettledCount} catatan belum lunas
              </Text>
              <Text className="text-[12px] text-muted-foreground" style={tabular}>
                Utang {formatIDR(debtsSummary.payableTotal)} · Piutang{' '}
                {formatIDR(debtsSummary.receivableTotal)}
              </Text>
            </View>
            {debtsSummary.overdueCount > 0 ? (
              <Text className="text-[12px] font-medium text-destructive">
                {debtsSummary.overdueCount} lewat jatuh tempo
              </Text>
            ) : null}
          </Card>
        </Pressable>
      ) : null}

      {/* Weather and prayer */}
      {prayerSettings ? (
        <WeatherCard
          latitude={prayerSettings.latitude}
          longitude={prayerSettings.longitude}
          prayer={
            isPrayerLoading
              ? undefined
              : prayerSchedule
                ? {
                    title: `${prayerSchedule.nextPrayer.label} ${formatPrayerTime(
                      prayerSchedule.nextPrayer.time,
                      prayerSchedule.timeZone
                    )}`,
                    subtitle: formatPrayerCountdown(prayerSchedule.nextPrayer.time, now),
                    onPress: () => router.push('/prayer'),
                  }
                : {
                    title: 'Jadwal salat',
                    subtitle: prayerError ?? prayerScheduleError ?? 'Atur di Ibadah',
                    onPress: () => router.push('/prayer'),
                  }
          }
        />
      ) : (
        <ListCard>
          <ListRow
            divider={false}
            leading={
              <SymbolView
                name={{ ios: 'moon.stars', android: 'dark_mode', web: 'dark_mode' }}
                size={18}
                tintColor="#0F172A"
              />
            }
            onPress={() => router.push('/prayer')}
            subtitle="Atur koordinat di Ibadah untuk cuaca dan jadwal salat"
            title="Jadwal salat"
          />
        </ListCard>
      )}

      {/* Recent transactions */}
      <View className="gap-2">
        <SectionHeader
          right={
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.push('/finance')}>
              <Text className="text-[13px] font-medium text-[#233D4D]">Lihat semua</Text>
            </Pressable>
          }
          title="Transaksi terbaru"
        />

        {isLoading ? (
          <ListCard>
            {[0, 1, 2].map((index) => (
              <View
                className={`h-14 flex-row items-center gap-3 px-4 ${
                  index > 0 ? 'border-t border-border' : ''
                }`}
                key={index}>
                <Skeleton height={36} width={36} />
                <View className="flex-1 gap-1.5">
                  <Skeleton width="60%" />
                  <Skeleton height={10} width="40%" />
                </View>
              </View>
            ))}
          </ListCard>
        ) : snapshot && snapshot.transactions.length > 0 ? (
          <ListCard>
            {snapshot.transactions.slice(0, 3).map((transaction, index) => {
              const label =
                transaction.description ||
                snapshot.categories.find((category) => category.id === transaction.categoryId)?.name ||
                'Tanpa kategori';
              const isIncome = transaction.type === 'income';
              return (
                <ListRow
                  divider={index > 0}
                  key={transaction.id}
                  onPress={() => router.push('/finance')}
                  leading={
                    <SymbolView
                      name={
                        isIncome
                          ? { ios: 'arrow.down.left', android: 'south_west', web: 'south_west' }
                          : { ios: 'arrow.up.right', android: 'north_east', web: 'north_east' }
                      }
                      size={16}
                      tintColor={isIncome ? '#0F172A' : '#B91C1C'}
                    />
                  }
                  right={
                    <Text className="text-[15px] font-semibold text-foreground" style={tabular}>
                      {isIncome ? '+' : '−'} {formatIDR(transaction.amount)}
                    </Text>
                  }
                  subtitle={`${
                    snapshot.wallets.find((wallet) => wallet.id === transaction.walletId)?.name ??
                    'Dompet'
                  } · ${formatFinanceDate(transaction.occurredAt)}`}
                  title={label}
                />
              );
            })}
          </ListCard>
        ) : (
          <Card variant="subtle" className="gap-3 px-4 py-4">
            <Text className="text-sm leading-5 text-muted-foreground">
              Belum ada transaksi. Mulai dari tombol Pemasukan atau Pengeluaran.
            </Text>
            <Button
              className="self-start"
              onPress={() => router.push({ pathname: '/finance', params: { addType: 'expense' } })}
              size="sm">
              <Text className="text-primary-foreground">Catat transaksi</Text>
            </Button>
          </Card>
        )}
      </View>

      {/* Tasks */}
      <View className="gap-2">
        <SectionHeader
          right={
            plannerPreview.tasks.length > 0 ? (
              <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setIsPlannerOpen(true)}>
                <Text className="text-[13px] font-medium text-[#233D4D]">Semua tugas</Text>
              </Pressable>
            ) : undefined
          }
          title="Tugas hari ini"
        />

        {isPlannerLoading ? (
          <ListCard>
            {[0, 1].map((index) => (
              <View
                className={`h-14 flex-row items-center gap-3 px-4 ${
                  index > 0 ? 'border-t border-border' : ''
                }`}
                key={index}>
                <Skeleton height={36} width={36} />
                <Skeleton width="55%" />
              </View>
            ))}
          </ListCard>
        ) : plannerError ? (
          <Card variant="subtle" className="gap-3 px-4 py-4">
            <Notice message={plannerError} tone="error" />
            <Button onPress={() => void refreshPlannerTasks()} size="sm" variant="outline">
              <Text className="text-foreground">Coba lagi</Text>
            </Button>
          </Card>
        ) : plannerPreview.tasks.length > 0 ? (
          <ListCard>
            {plannerPreview.tasks.map((task, index) => {
              const dueDate = task.dueDate ?? '';
              const isOverdue = dueDate !== '' && dueDate < plannerToday;
              const dueLabel = isOverdue
                ? 'Terlambat'
                : dueDate === plannerToday
                  ? 'Hari ini'
                  : dueDate
                    ? formatPlannerDate(dueDate)
                    : '';
              return (
                <ListRow
                  divider={index > 0}
                  key={task.id}
                  leading={
                    togglingTaskId === task.id ? (
                      <ActivityIndicator size="small" color="#233D4D" />
                    ) : (
                      <Pressable
                        accessibilityLabel={`Ubah status ${task.title}`}
                        accessibilityRole="button"
                        hitSlop={8}
                        onPress={() => void toggleTask(task)}>
                        <SymbolView
                          name={{
                            ios:
                              task.status === 'in_progress'
                                ? 'circle.lefthalf.filled'
                                : task.status === 'done'
                                  ? 'checkmark.circle.fill'
                                  : 'circle',
                            android:
                              task.status === 'in_progress'
                                ? 'contrast'
                                : task.status === 'done'
                                  ? 'check_circle'
                                  : 'radio_button_unchecked',
                            web:
                              task.status === 'in_progress'
                                ? 'contrast'
                                : task.status === 'done'
                                  ? 'check_circle'
                                  : 'radio_button_unchecked',
                          }}
                          size={20}
                          tintColor="#0F172A"
                        />
                      </Pressable>
                    )
                  }
                  right={
                    dueLabel ? (
                      <Text
                        className={
                          'text-xs ' + (isOverdue ? 'text-destructive' : 'text-muted-foreground')
                        }>
                        {dueLabel}
                      </Text>
                    ) : undefined
                  }
                  title={task.title}
                />
              );
            })}
          </ListCard>
        ) : (
          <Card variant="subtle" className="gap-3 px-4 py-4">
            <Text className="text-sm leading-5 text-muted-foreground">
              Belum ada tugas hari ini.
            </Text>
            <Button
              className="self-start"
              onPress={() => setIsPlannerOpen(true)}
              size="sm"
              variant="outline">
              <Text className="text-foreground">Tulis tugas</Text>
            </Button>
          </Card>
        )}
      </View>

      {isPlannerOpen ? (
        <PlannerScreen
          onClose={() => setIsPlannerOpen(false)}
          onTasksChanged={() => void refreshPlannerTasks()}
        />
      ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}