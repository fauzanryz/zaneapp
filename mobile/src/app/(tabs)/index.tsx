import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { PlannerScreen } from '@/components/planner/planner-screen';
import { Screen } from '@/components/screen';
import { WeatherCard } from '@/components/weather/weather-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { loadFinanceSnapshot } from '@/features/finance/finance-service';
import { formatFinanceDate, formatIDR, getLocalDateKey } from '@/features/finance/format';
import type { FinanceSnapshot } from '@/features/finance/types';
import { formatPlannerDate, getPlannerHomePreview } from '@/features/planner/planner-domain';
import { appColors } from '@/lib/app-theme';
import { useAppColorScheme } from '@/lib/theme';
import { loadPlannerTasks } from '@/features/planner/planner-service';
import type { PlannerTask } from '@/features/planner/types';
import {
  calculatePrayerSchedule,
  formatPrayerCountdown,
  formatPrayerTime,
  loadPrayerSettings,
} from '@/features/prayer/prayer-service';
import type { PrayerSchedule, PrayerSettings } from '@/features/prayer/prayer-service';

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

function getInitial(label: string) {
  return label.trim().charAt(0).toUpperCase() || '?';
}

export default function HomeScreen() {
  const router = useRouter();
  const colors = appColors[useAppColorScheme()];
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

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;

      void Promise.resolve()
        .then(() => loadPrayerSettings())
        .then((settings) => {
          if (isMounted) {
            setPrayerSettings(settings);
            setPrayerError(null);
          }
        })
        .catch((loadError: unknown) => {
          if (isMounted) {
            setPrayerSettings(null);
            setPrayerError(getPrayerErrorMessage(loadError));
          }
        })
        .finally(() => {
          if (isMounted) {
            setIsPrayerLoading(false);
          }
        });

      void Promise.resolve()
        .then(() => loadFinanceSnapshot())
        .then((data) => {
          if (isMounted) {
            setSnapshot(data);
            setError(null);
          }
        })
        .catch((loadError: unknown) => {
          if (isMounted) {
            setSnapshot(null);
            setError(getErrorMessage(loadError));
          }
        })
        .finally(() => {
          if (isMounted) {
            setIsLoading(false);
          }
        });

      void Promise.resolve()
        .then(() => loadPlannerTasks())
        .then((tasks) => {
          if (isMounted) {
            setPlannerTasks(tasks);
            setPlannerError(null);
          }
        })
        .catch((loadError: unknown) => {
          if (isMounted) {
            setPlannerError(getPlannerErrorMessage(loadError));
          }
        })
        .finally(() => {
          if (isMounted) {
            setIsPlannerLoading(false);
          }
        });

      return () => {
        isMounted = false;
      };
    }, [])
  );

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
    <Screen description={greeting + ' · ' + dateLabel} title="Beranda" contentClassName="gap-8">
      {/* Balance */}
      <Card className="gap-0 overflow-hidden p-0">
        <View className="gap-2 px-5 pb-5 pt-5">
          <Text className="text-[13px] text-muted-foreground">Total saldo</Text>
          {snapshot ? (
            <Text
              className="text-[40px] font-semibold leading-[46px] tracking-[-0.02em] text-foreground"
              style={tabular}>
              {formatIDR(snapshot.balance)}
            </Text>
          ) : isLoading ? (
            <View className="flex-row items-center gap-2 py-2">
              <ActivityIndicator />
              <Text className="text-sm text-muted-foreground">Memuat...</Text>
            </View>
          ) : (
            <Text
              className="text-[40px] font-semibold leading-[46px] tracking-[-0.02em] text-muted-foreground"
              style={tabular}>
              Rp0
            </Text>
          )}
          {snapshot ? (
            <Text className="text-[13px] text-muted-foreground">
              {snapshot.wallets.filter((wallet) => !wallet.isArchived).length} dompet aktif
            </Text>
          ) : !isLoading ? (
            <Notice message={error ?? 'Saldo belum tersedia.'} tone="error" />
          ) : null}
        </View>

        {snapshot ? (
          <View className="flex-row border-t border-border">
            <View className="flex-1 gap-1 px-5 py-4">
              <Text className="text-xs text-muted-foreground">Masuk bulan ini</Text>
              <Text className="text-base font-semibold text-success" style={tabular}>
                + {formatIDR(snapshot.monthIncome)}
              </Text>
            </View>
            <View className="w-px bg-border" />
            <View className="flex-1 gap-1 px-5 py-4">
              <Text className="text-xs text-muted-foreground">Keluar bulan ini</Text>
              <Text className="text-base font-semibold text-destructive" style={tabular}>
                − {formatIDR(snapshot.monthExpense)}
              </Text>
            </View>
          </View>
        ) : null}
      </Card>

      {/* Weather */}
      <View className="gap-3">
        <SectionHeader title="Cuaca" />
        {prayerSettings ? (
          <WeatherCard latitude={prayerSettings.latitude} longitude={prayerSettings.longitude} />
        ) : (
          <Card variant="subtle" className="px-4 py-4">
            <Text className="text-sm leading-5 text-muted-foreground">
              Atur lokasi di halaman Ibadah untuk melihat cuaca di sekitarmu.
            </Text>
          </Card>
        )}
      </View>

      {/* Quick actions */}
      <View className="flex-row gap-3">
        {quickActions.map((action) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            className="flex-1 items-center gap-2 rounded-xl border border-border bg-card px-2 py-4 active:bg-secondary"
            key={action.key}
            onPress={() => runQuickAction(action.key)}>
            <SymbolView
              name={action.icon}
              size={22}
              tintColor={action.key === 'expense' ? colors.destructive : colors.primary}
            />
            <Text className="text-xs font-medium text-foreground">{action.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Tasks */}
      <View className="gap-3">
        <SectionHeader
          description={plannerPreview.tasks.length > 0 ? undefined : 'Belum ada tugas hari ini'}
          right={
            plannerPreview.tasks.length > 0 ? (
              <Badge label={plannerPreview.totalCount + ' tugas'} tone="outline" />
            ) : undefined
          }
          title="Tugas"
        />

        <Card variant="subtle" className="gap-3 px-4 py-4">
          {isPlannerLoading ? (
            <View className="flex-row items-center gap-3">
              <ActivityIndicator />
              <Text className="text-sm text-muted-foreground">Memuat tugas...</Text>
            </View>
          ) : plannerError ? (
            <View className="gap-3">
              <Notice message={plannerError} tone="error" />
              <Button onPress={() => void refreshPlannerTasks()} size="sm" variant="outline">
                <Text className="text-foreground">Coba lagi</Text>
              </Button>
            </View>
          ) : plannerPreview.tasks.length > 0 ? (
            <View className="gap-3">
              {plannerPreview.tasks.map((task, index) => {
                const dueDate = task.dueDate ?? '';
                const isOverdue = dueDate !== '' && dueDate < plannerToday;
                const dueLabel = isOverdue
                  ? 'Terlambat · ' + formatPlannerDate(dueDate)
                  : dueDate === plannerToday
                    ? 'Hari ini'
                    : dueDate
                      ? formatPlannerDate(dueDate)
                      : '';
                return (
                  <View
                    className={'flex-row items-center gap-3 ' +
                      (index > 0 ? 'border-t border-border pt-3' : '')}
                    key={task.id}>
                    <View
                      className={'h-2 w-2 rounded-full ' +
                        (task.status === 'in_progress' ? 'bg-primary' : 'bg-muted-foreground/40')}
                    />
                    <View className="min-w-0 flex-1">
                      <Text className="text-sm font-medium text-foreground" numberOfLines={1}>
                        {task.title}
                      </Text>
                    </View>
                    {dueLabel ? (
                      <Badge label={dueLabel} tone={isOverdue ? 'danger' : 'outline'} />
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : (
            <Text className="text-sm leading-5 text-muted-foreground">
              Tugas yang kamu tambahkan akan muncul di sini.
            </Text>
          )}
          <Button className="w-full" onPress={() => setIsPlannerOpen(true)} variant="outline">
            <Text className="text-foreground">
              {plannerPreview.tasks.length > 0 ? 'Lihat semua tugas' : 'Tambah tugas'}
            </Text>
          </Button>
        </Card>
      </View>

      {/* Recent transactions */}
      <View className="gap-3">
        <SectionHeader
          right={
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.push('/finance')}>
              <Text className="text-[13px] font-medium text-primary">Lihat semua</Text>
            </Pressable>
          }
          title="Transaksi terbaru"
        />

        {isLoading ? (
          <Card variant="subtle" className="flex-row items-center gap-3 px-4 py-3">
            <ActivityIndicator />
            <Text className="text-sm text-muted-foreground">Memuat...</Text>
          </Card>
        ) : snapshot && snapshot.transactions.length > 0 ? (
          <Card variant="subtle" className="gap-0 overflow-hidden px-0 py-0">
            {snapshot.transactions.slice(0, 3).map((transaction, index) => {
              const label =
                transaction.description ||
                snapshot.categories.find((category) => category.id === transaction.categoryId)?.name ||
                'Tanpa kategori';
              const isIncome = transaction.type === 'income';
              return (
                <View
                  className={'flex-row items-center gap-3 px-4 py-3 ' +
                    (index > 0 ? 'border-t border-border' : '')}
                  key={transaction.id}>
                  <View className="h-9 w-9 items-center justify-center rounded-lg bg-secondary">
                    <Text className="text-xs font-semibold text-secondary-foreground">
                      {getInitial(label)}
                    </Text>
                  </View>
                  <View className="min-w-0 flex-1 gap-0.5">
                    <Text className="text-sm font-medium text-foreground" numberOfLines={1}>
                      {label}
                    </Text>
                    <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                      {snapshot.wallets.find((wallet) => wallet.id === transaction.walletId)?.name ??
                        'Dompet'}{' '}
                      · {formatFinanceDate(transaction.occurredAt)}
                    </Text>
                  </View>
                  <Text
                    className={'text-sm font-semibold ' + (isIncome ? 'text-success' : 'text-foreground')}
                    style={tabular}>
                    {isIncome ? '+' : '−'} {formatIDR(transaction.amount)}
                  </Text>
                </View>
              );
            })}
          </Card>
        ) : snapshot ? (
          <Card variant="subtle" className="px-4 py-4">
            <Text className="text-sm leading-5 text-muted-foreground">
              Belum ada transaksi. Mulai dari tombol Pemasukan atau Pengeluaran.
            </Text>
          </Card>
        ) : (
          <Card variant="subtle" className="px-4 py-4">
            <Text className="text-sm leading-5 text-muted-foreground">
              Data transaksi tidak tersedia.
            </Text>
          </Card>
        )}
      </View>

      {/* Notification center link */}
      <Pressable
        accessibilityRole="button"
        className="flex-row items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-4 active:bg-secondary"
        onPress={() => router.push('/notifications')}>
        <Text className="text-sm font-medium text-foreground">Pusat notifikasi</Text>
        <Text className="text-sm text-muted-foreground">Salat · Agenda · Tugas</Text>
      </Pressable>

      {/* Prayer */}
      <View className="gap-3">
        <SectionHeader title="Salat berikutnya" />
        <Card variant="subtle" className="gap-3 px-4 py-4">
          {isPrayerLoading ? (
            <View className="flex-row items-center gap-3">
              <ActivityIndicator />
              <Text className="text-sm text-muted-foreground">Memuat...</Text>
            </View>
          ) : prayerError || prayerScheduleError ? (
            <Notice message={prayerError ?? prayerScheduleError ?? 'Jadwal belum tersedia.'} tone="error" />
          ) : prayerSchedule ? (
            <View className="gap-1">
              <Text className="text-sm font-medium text-foreground">
                {prayerSchedule.nextPrayer.label}
              </Text>
              <Text
                className="text-[34px] font-semibold leading-10 tracking-[-0.02em] text-foreground"
                style={tabular}>
                {formatPrayerTime(prayerSchedule.nextPrayer.time, prayerSchedule.timeZone)}
              </Text>
              <Text className="text-xs text-muted-foreground">
                {formatPrayerCountdown(prayerSchedule.nextPrayer.time, now)} ·{' '}
                {prayerSchedule.timeZone}
              </Text>
            </View>
          ) : (
            <Text className="text-sm leading-5 text-muted-foreground">
              Atur lokasi di halaman Ibadah untuk melihat jadwal salat.
            </Text>
          )}
          <Button className="w-full" onPress={() => router.push('/prayer')} variant="outline">
            <Text className="text-foreground">
              {prayerSchedule ? 'Jadwal lengkap' : 'Atur jadwal'}
            </Text>
          </Button>
        </Card>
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
