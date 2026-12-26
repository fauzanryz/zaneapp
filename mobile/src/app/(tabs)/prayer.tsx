import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { PrayerSettingsForm } from '@/components/prayer/prayer-settings-form';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/screen';
import { formatHijriDate } from '@/features/prayer/hijri';
import {
  disablePrayerNotifications,
  enablePrayerNotifications,
  isPrayerNotificationEnabled,
  reschedulePrayerNotifications,
} from '@/features/prayer/prayer-notification-device';
import {
  calculatePrayerSchedule,
  formatPrayerCountdown,
  formatPrayerTime,
  loadPrayerSettings,
  PRAYER_METHOD_OPTIONS,
  PRAYER_MADHAB_OPTIONS,
  savePrayerSettings,
} from '@/features/prayer/prayer-service';
import type { PrayerSchedule, PrayerSettings } from '@/features/prayer/prayer-service';

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Pengaturan jadwal salat gagal dimuat.';
}

const tabular = { fontVariant: ['tabular-nums'] } as const;

export default function PrayerScreen() {
  const [settings, setSettings] = useState<PrayerSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [isTogglingNotifications, setIsTogglingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [notificationNotice, setNotificationNotice] = useState<string | null>(null);
  const requestId = useRef(0);

  const refreshSettings = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    try {
      const loadedSettings = await loadPrayerSettings();
      if (currentRequestId === requestId.current) {
        setSettings(loadedSettings);
        setError(null);
      }
    } catch (loadError) {
      if (currentRequestId === requestId.current) {
        setSettings(null);
        setError(getErrorMessage(loadError));
      }
    } finally {
      if (currentRequestId === requestId.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshSettings();
      return () => {
        requestId.current += 1;
      };
    }, [refreshSettings])
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let isMounted = true;
    void isPrayerNotificationEnabled()
      .then((enabled) => {
        if (isMounted) {
          setNotificationsEnabled(enabled);
        }
      })
      .catch(() => undefined);
    return () => {
      isMounted = false;
    };
  }, []);

  let schedule: PrayerSchedule | null = null;
  let scheduleError: string | null = null;
  if (settings) {
    try {
      schedule = calculatePrayerSchedule(settings, now);
    } catch (calculationError) {
      scheduleError = getErrorMessage(calculationError);
    }
  }

  useEffect(() => {
    if (!notificationsEnabled || !settings) {
      return;
    }
    try {
      const current = calculatePrayerSchedule(settings, new Date());
      void reschedulePrayerNotifications(current).catch(() => undefined);
    } catch {
      // Failed recalculation keeps the existing schedule; surfaced by the schedule error card.
    }
  }, [notificationsEnabled, settings]);

  async function toggleNotifications() {
    if (!settings || !schedule) {
      return;
    }
    setIsTogglingNotifications(true);
    setNotificationError(null);
    setNotificationNotice(null);
    try {
      if (notificationsEnabled) {
        await disablePrayerNotifications();
        setNotificationsEnabled(false);
        setNotificationNotice('Pengingat salat dimatikan.');
      } else {
        await enablePrayerNotifications(schedule);
        setNotificationsEnabled(true);
        setNotificationNotice('Pengingat salat aktif di perangkat ini.');
      }
    } catch (toggleError) {
      setNotificationError(
        toggleError instanceof Error
          ? toggleError.message
          : 'Pengingat salat gagal diubah. Coba lagi.'
      );
    } finally {
      setIsTogglingNotifications(false);
    }
  }

  async function saveSettings(draft: PrayerSettings) {
    const savedSettings = await savePrayerSettings(draft);
    setSettings(savedSettings);
    setError(null);
    return savedSettings;
  }

  const calculationMethod =
    PRAYER_METHOD_OPTIONS.find((option) => option.value === settings?.calculationMethod)?.label ?? 'Kemenag Indonesia';
  const madhab = PRAYER_MADHAB_OPTIONS.find((option) => option.value === settings?.madhab)?.label ?? "Syafi'i";

  return (
    <Screen title="Ibadah" contentClassName="gap-8">
      {isLoading ? (
        <View className="items-center gap-3 py-12">
          <ActivityIndicator />
          <Text className="text-sm text-muted-foreground">Memuat...</Text>
        </View>
      ) : null}

      {error ? (
        <Card variant="subtle" className="gap-4">
          <Notice message={error} tone="error" />
          <Button
            onPress={() => {
              setIsLoading(true);
              void refreshSettings();
            }}
            variant="outline">
            <Text className="text-foreground">Coba lagi</Text>
          </Button>
        </Card>
      ) : null}

      {scheduleError ? (
        <Card variant="subtle" className="gap-4">
          <Text className="text-lg font-semibold text-foreground">Jadwal belum dapat dihitung</Text>
          <Text className="text-sm text-muted-foreground">{scheduleError}</Text>
        </Card>
      ) : null}

      {schedule && settings ? (
        <>
          {/* Next Prayer Card */}
          <Card variant="default" className="gap-0 overflow-hidden p-0">
            <View className="gap-3 px-5 py-6">
              <View className="flex-row items-center justify-between gap-3">
                <Badge label="Salat berikutnya" tone="subtle" />
                <Text className="text-xs text-muted-foreground">{schedule.timeZone}</Text>
              </View>
              <Text className="text-xl font-semibold tracking-tight text-foreground">
                {schedule.nextPrayer.label}
              </Text>
              <Text
                className="text-[40px] font-semibold leading-[46px] tracking-[-0.02em] text-foreground"
                style={tabular}>
                {formatPrayerTime(schedule.nextPrayer.time, schedule.timeZone)}
              </Text>
              <Text className="text-sm text-muted-foreground">
                {formatPrayerCountdown(schedule.nextPrayer.time, now)}
              </Text>
            </View>
            <View className="gap-1 border-t border-border px-5 py-4">
              <Text className="text-xs leading-5 text-muted-foreground">
                {settings.latitude.toFixed(3)}, {settings.longitude.toFixed(3)}
              </Text>
              <Text className="text-xs leading-5 text-muted-foreground">
                {calculationMethod} · Mazhab {madhab}
              </Text>
              <Text className="text-xs leading-5 text-muted-foreground">
                {formatHijriDate(now)} (perkiraan tabular, bisa selisih ±1 hari)
              </Text>
            </View>
          </Card>

          {/* Today's Schedule */}
          <Card variant="subtle" className="gap-4 px-4 py-4">
            <View className="gap-1">
              <Text className="text-base font-semibold text-foreground">Jadwal hari ini</Text>
              <Text className="text-sm text-muted-foreground">Waktu mengikuti zona waktu perangkat.</Text>
              {schedule.times.map((prayer) => {
                const isNext = prayer.key === schedule.nextPrayer.key;
                return (
                  <View
                    className={'flex-row items-center justify-between gap-3 rounded-lg px-3 py-3 ' +
                      (isNext ? 'border border-border bg-secondary' : '')}
                    key={prayer.key}>
                    <View className="flex-row items-center gap-3">
                      <View
                        className={'h-2 w-2 rounded-full ' +
                          (isNext ? 'bg-primary' : 'bg-muted-foreground/50')} />
                      <Text className="text-base text-foreground">{prayer.label}</Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <Text className="text-base font-semibold text-foreground" style={tabular}>
                        {formatPrayerTime(prayer.time, schedule.timeZone)}
                      </Text>
                      {isNext ? <Badge label="Berikutnya" tone="outline" /> : null}
                    </View>
                  </View>
                );
              })}
            </View>
          </Card>
        </>
      ) : !isLoading && !error && !settings ? (
        <Card variant="subtle" className="gap-4 px-4 py-6 text-center">
          <Text className="text-lg font-semibold text-foreground">Atur lokasi terlebih dahulu</Text>
          <Text className="text-sm leading-5 text-muted-foreground">
            Masukkan koordinat manual untuk menghitung jadwal. Izin GPS tidak diperlukan.
          </Text>
        </Card>
      ) : null}

      {!isLoading ? (
        <PrayerSettingsForm
          key={settings ? 'saved-settings' : 'new-settings'}
          onSave={saveSettings}
          settings={settings}
        />
      ) : null}

      {settings && schedule ? (
        <View className="gap-3">
          <Text className="text-base font-semibold text-foreground">Pengingat salat</Text>
          <Card variant="subtle" className="gap-3 px-4 py-4">
            <Text className="text-sm leading-5 text-muted-foreground">
              {notificationsEnabled
                ? 'Pengingat aktif. Notifikasi muncul di perangkat saat masuk waktu salat, memakai jadwal terakhir yang dihitung. Buka aplikasi bila lokasi atau pengaturan berubah.'
                : 'Notifikasi lokal di perangkat ini untuk 5 waktu salat. Tanpa server, tanpa data keluar dari perangkat.'}
            </Text>
            {Platform.OS === 'web' ? (
              <Text className="text-xs leading-5 text-muted-foreground">
                Pengingat hanya tersedia di aplikasi Android atau iOS.
              </Text>
            ) : (
              <>
                {notificationError ? <Notice message={notificationError} tone="error" /> : null}
                {notificationNotice ? <Notice message={notificationNotice} /> : null}
                <Button
                  accessibilityLabel={
                    notificationsEnabled
                      ? 'Matikan pengingat salat'
                      : 'Aktifkan pengingat salat'
                  }
                  disabled={isTogglingNotifications}
                  onPress={() => void toggleNotifications()}
                  variant={notificationsEnabled ? 'outline' : 'default'}>
                  <Text
                    className={
                      notificationsEnabled ? 'text-foreground' : 'text-primary-foreground'
                    }>
                    {isTogglingNotifications
                      ? 'Memproses...'
                      : notificationsEnabled
                        ? 'Matikan pengingat'
                        : 'Aktifkan pengingat'}
                  </Text>
                </Button>
              </>
            )}
          </Card>
        </View>
      ) : null}

      {settings ? (
        <Pressable
          accessibilityRole="button"
          className="items-center rounded-lg border border-border py-3 active:bg-secondary w-full"
          onPress={() => {
            setIsLoading(true);
            void refreshSettings();
          }}>
          <Text className="text-sm font-medium text-foreground">Muat ulang pengaturan</Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}