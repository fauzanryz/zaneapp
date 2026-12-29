import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, View } from 'react-native';

import { PlannerScreen } from '@/components/planner/planner-screen';
import { Screen } from '@/components/screen';
import { WeatherCard } from '@/components/weather/weather-card';
import { ListCard, ListRow } from '@/components/list-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { loadFinanceSnapshot } from '@/features/finance/finance-service';
import { formatFinanceDate, formatIDR, formatIDRCompact, getLocalDateKey } from '@/features/finance/format';
import type { FinanceSnapshot } from '@/features/finance/types';
import { formatPlannerDate, getPlannerHomePreview } from '@/features/planner/planner-domain';
import { loadPlannerTasks } from '@/features/planner/planner-service';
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
  },
  {
    key: 'expense',
    label: 'Pengeluaran',
    icon: { ios: 'minus.circle.fill', android: 'remove_circle', web: 'remove_circle' },
  },
  {
    key: 'finance',
    label: 'Keuangan',
    icon: { ios: 'wallet.bifold', android: 'account_balance_wallet', web: 'account_balance_wallet' },
  },
  {
    key: 'planner',
    label: 'Planner',
    icon: { ios: 'checklist', android: 'checklist', web: 'checklist' },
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
  const plannerToday = getLocalDateKey(now);
  const plannerPreview = getPlannerHomePreview(plannerTasks, plannerToday);
  const dateLabel = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const hour = now.getHours();
  const greeting = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';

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

    await Promise.all([prayers, finance, tasks]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      void Promise.resolve().then(() => loadAll(() => isMounted));
      return () => {
        isMounted = false;
      };
    }, [loadAll])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void loadAll(() => true).finally(() => setRefreshing(false));
  }, [loadAll]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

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

  function runQuickAction(key: (typeof quickActions)[number]['key']) {
    if (key === 'income' || key === 'expense') {
      router.push({ pathname: '/finance', params: { addType: key } });
      return;
    }
    if (key === 'finance') {
      router.push('/finance');
      return;
    }
    setIsPlannerOpen(true);
  }

  return (
    <Screen
      contentClassName="gap-6"
      description={dateLabel}
      onRefresh={handleRefresh}
      refreshing={refreshing}
      right={
        <Pressable
          accessibilityLabel="Pusat notifikasi"
          accessibilityRole="button"
          className="h-10 w-10 items-center justify-center rounded-full bg-card active:opacity-70"
          hitSlop={8}
          onPress={() => router.push('/notifications')}>
          <SymbolView
            name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
            size={20}
            tintColor="#0a0a0a"
          />
        </Pressable>
      }
      title={greeting}>

      {/* Balance */}
      <Card className="gap-0 overflow-hidden border-0 bg-[#0a0a0a] p-0">
        <View className="gap-2 px-5 pb-4 pt-5">
          <Text className="text-[13px] text-white/60">Total saldo</Text>
          {snapshot ? (
            <>
              <Text
                className="text-[34px] font-semibold leading-10 tracking-[-0.02em] text-white"
                style={tabular}>
                {formatIDRCompact(snapshot.balance)}
              </Text>
              <Text className="text-xs text-white/50">
                {snapshot.wallets.filter((wallet) => !wallet.isArchived).length} dompet aktif
              </Text>
            </>
          ) : isLoading ? (
            <>
              <Skeleton dark height={34} width={190} />
              <Skeleton dark height={12} width={90} />
            </>
          ) : (
            <Text
              className="text-[34px] font-semibold leading-10 tracking-[-0.02em] text-white/50"
              style={tabular}>
              Rp0
            </Text>
          )}
        </View>

        <View className="flex-row px-3 pb-3">
          {quickActions.map((action) => (
            <Pressable
              accessibilityLabel={action.label}
              accessibilityRole="button"
              className="flex-1 items-center gap-1.5 rounded-xl py-2 active:opacity-80"
              key={action.key}
              onPress={() => runQuickAction(action.key)}>
              <View className="h-10 w-10 items-center justify-center rounded-full bg-white/10">
                <SymbolView name={action.icon} size={20} tintColor="#ffffff" />
              </View>
              <Text className="text-[11px] font-medium text-white/70">{action.label}</Text>
            </Pressable>
          ))}
        </View>

        {snapshot ? (
          <View className="flex-row border-t border-white/10">
            <View className="flex-1 gap-0.5 px-5 py-3">
              <Text className="text-[11px] text-white/50">Masuk bulan ini</Text>
              <Text className="text-sm font-semibold text-white" style={tabular}>
                + {formatIDR(snapshot.monthIncome)}
              </Text>
            </View>
            <View className="w-px bg-white/10" />
            <View className="flex-1 gap-0.5 px-5 py-3">
              <Text className="text-[11px] text-white/50">Keluar bulan ini</Text>
              <Text className="text-sm font-semibold text-white" style={tabular}>
                − {formatIDR(snapshot.monthExpense)}
              </Text>
            </View>
          </View>
        ) : isLoading ? (
          <View className="flex-row border-t border-white/10 px-5 py-3">
            <Skeleton dark height={12} width={110} />
          </View>
        ) : null}
      </Card>

      {error && !snapshot ? <Notice message={error} tone="error" /> : null}

      {/* Weather and prayer */}
      <View className="gap-2">
        {prayerSettings ? (
          <WeatherCard latitude={prayerSettings.latitude} longitude={prayerSettings.longitude} />
        ) : null}

        <ListCard>
          <ListRow
            accessibilityLabel="Jadwal salat"
            divider={false}
            leading={
              <SymbolView
                name={{ ios: 'moon.stars', android: 'dark_mode', web: 'dark_mode' }}
                size={18}
                tintColor="#0a0a0a"
              />
            }
            onPress={() => router.push('/prayer')}
            right={
              isPrayerLoading ? null : prayerSchedule ? (
                <Text className="text-xs text-muted-foreground">
                  {formatPrayerCountdown(prayerSchedule.nextPrayer.time, now)}
                </Text>
              ) : null
            }
            subtitle={
              isPrayerLoading ? (
                <Skeleton height={12} width={120} />
              ) : prayerError || prayerScheduleError ? (
                prayerError ?? prayerScheduleError ?? 'Jadwal belum tersedia.'
              ) : prayerSchedule ? (
                'Salat berikutnya'
              ) : (
                'Atur lokasi di Ibadah untuk melihat jadwal salat.'
              )
            }
            title={
              isPrayerLoading
                ? 'Memuat jadwal...'
                : prayerSchedule
                  ? `${prayerSchedule.nextPrayer.label} ${formatPrayerTime(
                      prayerSchedule.nextPrayer.time,
                      prayerSchedule.timeZone
                    )}`
                  : 'Jadwal salat'
            }
          />
        </ListCard>
      </View>

      {/* Recent transactions */}
      <View className="gap-2">
        <SectionHeader
          right={
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.push('/finance')}>
              <Text className="text-[13px] font-medium text-brand">Lihat semua</Text>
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
                  leading={
                    <SymbolView
                      name={
                        isIncome
                          ? { ios: 'arrow.down.left', android: 'south_west', web: 'south_west' }
                          : { ios: 'arrow.up.right', android: 'north_east', web: 'north_east' }
                      }
                      size={16}
                      tintColor={isIncome ? '#0a0a0a' : '#b91c1c'}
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
          <Card variant="subtle" className="px-4 py-4">
            <Text className="text-sm leading-5 text-muted-foreground">
              Belum ada transaksi. Mulai dari tombol Pemasukan atau Pengeluaran.
            </Text>
          </Card>
        )}
      </View>

      {/* Tasks */}
      <View className="gap-2">
        <SectionHeader
          right={
            plannerPreview.tasks.length > 0 ? (
              <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setIsPlannerOpen(true)}>
                <Text className="text-[13px] font-medium text-brand">Semua tugas</Text>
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
                    <SymbolView
                      name={{
                        ios: task.status === 'in_progress' ? 'circle.lefthalf.filled' : 'circle',
                        android:
                          task.status === 'in_progress' ? 'contrast' : 'radio_button_unchecked',
                        web: task.status === 'in_progress' ? 'contrast' : 'radio_button_unchecked',
                      }}
                      size={18}
                      tintColor="#0a0a0a"
                    />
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
          <Card variant="subtle" className="px-4 py-4">
            <Text className="text-sm leading-5 text-muted-foreground">
              Belum ada tugas hari ini.
            </Text>
          </Card>
        )}
      </View>

      {isPlannerOpen ? (
        <PlannerScreen
          onClose={() => setIsPlannerOpen(false)}
          onTasksChanged={() => void refreshPlannerTasks()}
        />
      ) : null}
    </Screen>
  );
}
