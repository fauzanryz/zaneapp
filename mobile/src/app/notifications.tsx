import { useEffect, useState } from 'react';
import { useColorScheme, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';
import { SectionHeader } from '@/components/ui/section-header';
import { EmptyState } from '@/components/ui/empty-state';
import { useRouter } from 'expo-router';

import { Screen } from '@/components/screen';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { Button } from '@/components/ui/button';
import { ListCard, ListRow } from '@/components/list-card';
import { Skeleton } from '@/components/ui/skeleton';
import { loadPlannerEvents } from '@/features/planner/event-service';
import { nextReminderAt } from '@/features/planner/event-domain';
import { loadPlannerTasks } from '@/features/planner/planner-service';
import {
  calculatePrayerSchedule,
  formatPrayerTime,
  loadPrayerSettings,
} from '@/features/prayer/prayer-service';
import { getLocalDateKey } from '@/features/finance/format';
import { isPrayerNotificationEnabled } from '@/features/prayer/prayer-notification-device';
import { isEventRemindersEnabled } from '@/features/notifications/notification-preferences';
import {
  getNotificationPermissionStatus,
  openNotificationSettings,
  requestNotificationPermission,
  type NotificationPermissionStatus,
} from '@/features/notifications/notification-device';
import type { PlannerEvent, PlannerTask } from '@/features/planner/types';

import { Text } from '@/components/ui/text';
type ReminderRow = {
  id: string;
  title: string;
  detail: string;
};

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

export default function NotificationsScreen() {
  const router = useRouter();
  const [prayerRow, setPrayerRow] = useState<string | null>(null);
  const [eventRows, setEventRows] = useState<ReminderRow[]>([]);
  const [taskRows, setTaskRows] = useState<ReminderRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const isDark = useColorScheme() === 'dark';
  const [permission, setPermission] = useState<NotificationPermissionStatus | null>(null);
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const now = new Date();
    void (async () => {
    const today = getLocalDateKey(now);
    const errors: string[] = [];

    let prayerText: string | null = null;
    try {
      const settings = await loadPrayerSettings();
      const enabled = await isPrayerNotificationEnabled();
      if (settings && enabled) {
        const schedule = calculatePrayerSchedule(settings, now);
        prayerText = `${schedule.nextPrayer.label} ${formatPrayerTime(schedule.nextPrayer.time, schedule.timeZone)} — pengingat lokal aktif`;
      } else if (settings) {
        prayerText = 'Pengingat salat belum diaktifkan di halaman Ibadah.';
      }
    } catch {
      errors.push('Jadwal salat gagal dimuat.');
    }

    let events: PlannerEvent[] = [];
    try {
      events = await loadPlannerEvents();
    } catch {
      errors.push('Agenda gagal dimuat.');
    }

    const eventRemindersEnabled = await isEventRemindersEnabled().catch(() => true);
    const upcomingEvents = eventRemindersEnabled
      ? events.flatMap((event) => {
          const at = nextReminderAt(event, today, now);
          return at === null ? [] : [{ event, at }];
        })
      : [];
    upcomingEvents.sort((left, right) => left.at.getTime() - right.at.getTime());

    let tasks: PlannerTask[] = [];
    try {
      tasks = await loadPlannerTasks();
    } catch {
      errors.push('Tugas gagal dimuat.');
    }
    const reminderTasks = tasks.filter(
      (task) => task.status !== 'done' && task.reminderTime !== null
    );

    setPrayerRow(prayerText);
    setEventRows(
      upcomingEvents.map(({ event, at }) => ({
        id: event.id,
        title: event.title,
        detail: formatDateTime(at),
      }))
    );
    setTaskRows(
      reminderTasks.map((task) => ({
        id: task.id,
        title: task.title,
        detail: `Setiap hari pukul ${task.reminderTime} (push dari server)`,
      }))
    );
    if (isMounted) {
      setError(errors.length > 0 ? errors.join(' ') : null);
      setIsLoading(false);
    }
    })();
    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    let isMounted = true;
    void getNotificationPermissionStatus()
      .then((status) => {
        if (isMounted) {
          setPermission(status);
        }
      })
      .catch(() => undefined);
    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  function retry() {
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
  }

  async function requestPermission() {
    setIsRequesting(true);
    try {
      setPermission(await requestNotificationPermission());
    } catch {
      setPermission(await getNotificationPermissionStatus());
    } finally {
      setIsRequesting(false);
    }
  }

  return (
    <Screen
      contentClassName="gap-6"
      description="Ringkasan pengingat dari Ibadah, Planner, dan tugas."
      onBack={() => {
        if (router.canGoBack()) {
          router.back();
        }
      }}
      title="Pusat notifikasi">
      {isLoading ? (
        <ListCard>
          {[0, 1, 2].map((index) => (
            <View
              className={`h-16 flex-row items-center gap-3 px-4 ${index > 0 ? 'border-t border-border' : ''}`}
              key={index}>
              <Skeleton height={36} width={36} />
              <View className="flex-1 gap-1.5">
                <Skeleton width="55%" />
                <Skeleton height={10} width="35%" />
              </View>
            </View>
          ))}
        </ListCard>
      ) : (
        <>
          {error ? (
            <Card variant="subtle" className="gap-3 px-4 py-4">
              <Notice message={error} tone="error" />
              <Button onPress={retry} size="sm" variant="outline">
                <Text className="text-foreground">Coba lagi</Text>
              </Button>
            </Card>
          ) : null}

          {permission && permission !== 'unsupported' ? (
            <Card variant="subtle" className="flex-row items-center gap-3 px-4 py-3.5">
              <View
                className={`h-10 w-10 items-center justify-center rounded-full ${
                  permission === 'granted'
                    ? 'bg-accent'
                    : permission === 'denied'
                      ? 'bg-destructive/10'
                      : 'bg-secondary'
                } ${isDark ? 'opacity-90' : ''}`}>
                <SymbolView
                  name={
                    permission === 'granted'
                      ? { ios: 'bell.badge.fill', android: 'notifications_active', web: 'notifications_active' }
                      : { ios: 'bell.slash', android: 'notifications_off', web: 'notifications_off' }
                  }
                  size={18}
                  tintColor={permission === 'granted' ? '#0F2F52' : '#8E2434'}
                />
              </View>
              <View className="min-w-0 flex-1 gap-0.5">
                <Text className="text-[14px] font-medium text-foreground">
                  {permission === 'granted'
                    ? 'Izin notifikasi aktif'
                    : permission === 'denied'
                      ? 'Izin notifikasi diblokir'
                      : 'Izin notifikasi belum diberikan'}
                </Text>
                <Text className="text-[12px] leading-4 text-muted-foreground">
                  {permission === 'granted'
                    ? 'Pengingat bisa dikirim ke perangkat ini.'
                    : permission === 'denied'
                      ? 'Aktifkan lewat pengaturan aplikasi di perangkat.'
                      : 'Izinkan agar pengingat salat, agenda, dan tugas bisa muncul.'}
                </Text>
              </View>
              {permission === 'undetermined' ? (
                <Button disabled={isRequesting} onPress={() => void requestPermission()} size="sm">
                  <Text className="text-primary-foreground">Izinkan</Text>
                </Button>
              ) : permission === 'denied' || permission === 'granted' ? (
                <Button onPress={() => void openNotificationSettings()} size="sm" variant="outline">
                  <Text className="text-foreground">Pengaturan</Text>
                </Button>
              ) : null}
            </Card>
          ) : null}

          <View className="gap-2">
            <SectionHeader title="Salat" />
            <ListCard>
              <ListRow
                divider={false}
                leading={
                  <SymbolView
                    name={{ ios: 'moon.stars', android: 'dark_mode', web: 'dark_mode' }}
                    size={18}
                    tintColor="#1F2933"
                  />
                }
                onPress={() => router.push('/prayer')}
                subtitle={prayerRow ? 'Pengingat lokal di perangkat' : 'Belum diatur'}
                title={prayerRow ?? 'Atur lokasi dan pengingat di halaman Ibadah.'}
              />
            </ListCard>
          </View>

          <View className="gap-2">
            <SectionHeader title="Agenda" />
            {eventRows.length === 0 ? (
              <EmptyState
                description="Agenda yang punya waktu pengingat akan muncul di sini."
                icon={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }}
                title="Belum ada pengingat agenda"
              />
            ) : (
              <ListCard>
                {eventRows.map((row, index) => (
                  <ListRow
                    divider={index > 0}
                    key={row.id}
                    leading={
                      <SymbolView
                        name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }}
                        size={18}
                        tintColor="#1F2933"
                      />
                    }
                    subtitle={row.detail}
                    title={row.title}
                  />
                ))}
              </ListCard>
            )}
          </View>

          <View className="gap-2">
            <SectionHeader title="Tugas" />
            {taskRows.length === 0 ? (
              <EmptyState
                description="Tugas yang punya pengingat harian akan muncul di sini."
                icon={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
                title="Belum ada pengingat tugas"
              />
            ) : (
              <ListCard>
                {taskRows.map((row, index) => (
                  <ListRow
                    divider={index > 0}
                    key={row.id}
                    leading={
                      <SymbolView
                        name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
                        size={18}
                        tintColor="#1F2933"
                      />
                    }
                    subtitle={row.detail}
                    title={row.title}
                  />
                ))}
              </ListCard>
            )}
          </View>
        </>
      )}
    </Screen>
  );
}
