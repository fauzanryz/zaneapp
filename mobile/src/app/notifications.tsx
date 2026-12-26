import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Screen } from '@/components/screen';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { Button } from '@/components/ui/button';
import { SectionHeader } from '@/components/ui/section-header';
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
import type { PlannerEvent, PlannerTask } from '@/features/planner/types';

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

  function retry() {
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
  }

  return (
    <Screen
      description="Ringkasan pengingat dari Ibadah, Planner, dan tugas. Sumber datanya tetap modul masing-masing."
      onBack={() => {
        if (router.canGoBack()) {
          router.back();
        }
      }}
      title="Pusat notifikasi">
      {isLoading ? (
        <View className="items-center gap-2 py-8">
          <ActivityIndicator />
          <Text className="text-sm text-muted-foreground">Memuat pengingat...</Text>
        </View>
      ) : (
        <>
          {error ? (
            <Card variant="subtle" className="gap-3 px-4 py-4">
              <Notice message={error} tone="error" />
              <Button onPress={retry} variant="outline">
                <Text className="text-foreground">Coba lagi</Text>
              </Button>
            </Card>
          ) : null}

          <View className="gap-3">
            <SectionHeader title="Salat" />
            <Card variant="subtle" className="px-4 py-4">
              <Text className="text-sm leading-5 text-foreground">
                {prayerRow ?? 'Atur lokasi dan pengingat di halaman Ibadah.'}
              </Text>
            </Card>
          </View>

          <View className="gap-3">
            <SectionHeader title="Agenda" />
            {eventRows.length === 0 ? (
              <Card variant="subtle" className="px-4 py-4">
                <Text className="text-sm leading-5 text-muted-foreground">
                  Belum ada pengingat agenda yang terjadwal.
                </Text>
              </Card>
            ) : (
              <Card variant="subtle" className="gap-0 px-0 py-0">
                {eventRows.map((row, index) => (
                  <View
                    className={'gap-0.5 px-4 py-3 ' + (index > 0 ? 'border-t border-border' : '')}
                    key={row.id}>
                    <Text className="text-sm font-medium text-foreground">{row.title}</Text>
                    <Text className="text-xs text-muted-foreground">{row.detail}</Text>
                  </View>
                ))}
              </Card>
            )}
          </View>

          <View className="gap-3">
            <SectionHeader title="Tugas" />
            {taskRows.length === 0 ? (
              <Card variant="subtle" className="px-4 py-4">
                <Text className="text-sm leading-5 text-muted-foreground">
                  Belum ada tugas dengan pengingat harian.
                </Text>
              </Card>
            ) : (
              <Card variant="subtle" className="gap-0 px-0 py-0">
                {taskRows.map((row, index) => (
                  <View
                    className={'gap-0.5 px-4 py-3 ' + (index > 0 ? 'border-t border-border' : '')}
                    key={row.id}>
                    <Text className="text-sm font-medium text-foreground">{row.title}</Text>
                    <Text className="text-xs text-muted-foreground">{row.detail}</Text>
                  </View>
                ))}
              </Card>
            )}
          </View>
        </>
      )}
    </Screen>
  );
}
