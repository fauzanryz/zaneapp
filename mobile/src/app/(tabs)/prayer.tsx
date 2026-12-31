import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Switch, useColorScheme, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';
import { SectionHeader } from '@/components/ui/section-header';
import { useFocusEffect } from 'expo-router';

import { PrayerSettingsForm } from '@/components/prayer/prayer-settings-form';
import { QiblaCard } from '@/components/prayer/qibla-card';
import { HeroCard } from '@/components/ui/hero-card';
import { ListCard, ListRow } from '@/components/list-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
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

import { Text } from '@/components/ui/text';
function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Pengaturan jadwal salat gagal dimuat.';
}

const tabular = { fontVariant: ['tabular-nums'] } as const;

export default function PrayerScreen() {
  const isDark = useColorScheme() === 'dark';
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

  const [editingSettings, setEditingSettings] = useState(false);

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
    <Screen
      contentClassName="gap-6"
      description={settings ? `${formatHijriDate(now)} · perkiraan ±1 hari` : undefined}
      title="Ibadah">
      {isLoading ? (
        <ListCard>
          <View className="gap-3 px-4 py-4">
            <Skeleton width="35%" height={12} />
            <Skeleton width="55%" height={36} />
            <Skeleton width="30%" height={12} />
          </View>
        </ListCard>
      ) : null}

      {error ? (
        <Card variant="subtle" className="gap-3 px-4 py-4">
          <Notice message={error} tone="error" />
          <Button
            onPress={() => {
              setIsLoading(true);
              void refreshSettings();
            }}
            size="sm"
            variant="outline">
            <Text className="text-foreground">Coba lagi</Text>
          </Button>
        </Card>
      ) : null}

      {scheduleError ? (
        <Card variant="subtle" className="gap-2 px-4 py-4">
          <Text className="text-[15px] font-semibold text-foreground">Jadwal belum dapat dihitung</Text>
          <Text className="text-[13px] leading-5 text-muted-foreground">{scheduleError}</Text>
        </Card>
      ) : null}

      {schedule && settings ? (
        <>
          {/* Next prayer hero */}
          <HeroCard>
            <View className="gap-1 px-5 pb-4 pt-5">
              <Text className="text-[13px] font-medium text-[#B8C7D9]">Salat berikutnya</Text>
              <Text className="text-[20px] font-medium text-white">
                {schedule.nextPrayer.label}
              </Text>
              <Text
                className="text-[40px] font-semibold leading-[46px] tracking-[-0.03em] text-white"
                style={tabular}>
                {formatPrayerTime(schedule.nextPrayer.time, schedule.timeZone)}
              </Text>
              <Text className="text-sm text-[#F3D0D6]">
                {formatPrayerCountdown(schedule.nextPrayer.time, now)}
              </Text>
            </View>
            <View className="gap-0.5 border-t border-white/15 px-5 py-3">
              <Text className="text-[12px] leading-4 text-[#9FB4CB]">
                {settings.latitude.toFixed(3)}, {settings.longitude.toFixed(3)} · {schedule.timeZone}
              </Text>
              <Text className="text-[12px] leading-4 text-[#9FB4CB]">
                {calculationMethod} · Mazhab {madhab}
              </Text>
            </View>
          </HeroCard>

          <QiblaCard latitude={settings.latitude} longitude={settings.longitude} />

          {/* Today's schedule */}
          <View className="gap-2">
            <SectionHeader title="Jadwal hari ini" />
            <ListCard>
              {schedule.times.map((prayer, index) => {
                const isNext = prayer.key === schedule.nextPrayer.key;
                return (
                  <View
                    className={`${index > 0 ? 'border-t border-border' : ''} ${
                      isNext ? 'bg-accent' : ''
                    }`}
                    key={prayer.key}>
                    {isNext ? (
                      <View className="absolute bottom-0 left-0 top-0 w-[3px] bg-primary" />
                    ) : null}
                    <ListRow
                      divider={false}
                      leading={
                        <View
                          className={`h-2 w-2 rounded-full ${isNext ? 'bg-primary' : 'bg-muted-foreground/40'}`}
                        />
                      }
                      right={
                        <View className="items-end">
                          <Text
                            className={`text-[17px] font-semibold ${
                              isNext ? 'text-primary' : 'text-muted-foreground'
                            }`}
                            style={tabular}>
                            {formatPrayerTime(prayer.time, schedule.timeZone)}
                          </Text>
                          {isNext ? (
                            <Text className="text-[11px] font-medium text-highlight">Berikutnya</Text>
                          ) : null}
                        </View>
                      }
                      title={prayer.label}
                    />
                  </View>
                );
              })}
            </ListCard>
          </View>
        </>
      ) : !isLoading && !error && !settings ? (
        <Card variant="subtle" className="items-center gap-2 px-5 py-8">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-secondary">
            <SymbolView
              name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
              size={22}
              tintColor="#636E7B"
            />
          </View>
          <Text className="text-[15px] font-semibold text-foreground">Atur lokasi terlebih dahulu</Text>
          <Text className="text-center text-[13px] leading-5 text-muted-foreground">
            Masukkan koordinat manual untuk menghitung jadwal. Izin GPS tidak diperlukan.
          </Text>
        </Card>
      ) : null}

      {!isLoading ? (
        settings && !editingSettings ? (
          <View className="gap-2">
            <SectionHeader
              right={
                <Pressable
                  accessibilityLabel="Ubah pengaturan ibadah"
                  accessibilityRole="button"
                  className="rounded-full border border-border bg-card px-3.5 py-1.5 active:bg-secondary"
                  hitSlop={6}
                  onPress={() => setEditingSettings(true)}>
                  <Text className="text-[13px] font-medium text-foreground">Ubah</Text>
                </Pressable>
              }
              title="Pengaturan"
            />
            <ListCard>
              <ListRow
                subtitle={`${settings.latitude.toFixed(3)}, ${settings.longitude.toFixed(3)}`}
                title="Lokasi"
              />
              <ListRow
                divider
                subtitle={`${calculationMethod} · Mazhab ${madhab}`}
                title="Metode perhitungan"
              />
            </ListCard>
          </View>
        ) : (
          <PrayerSettingsForm
            key={settings ? 'saved-settings' : 'new-settings'}
            onSave={async (draft) => {
              const saved = await saveSettings(draft);
              setEditingSettings(false);
              return saved;
            }}
            settings={settings}
          />
        )
      ) : null}

      {settings && schedule && Platform.OS !== 'web' ? (
        <View className="gap-2">
          <SectionHeader title="Pengingat" />
          <ListCard>
            <View className="flex-row items-center gap-3 px-4 py-3">
              <View className="h-9 w-9 items-center justify-center rounded-full bg-secondary">
                <SymbolView
                  name={{ ios: 'bell.badge', android: 'notifications_active', web: 'notifications_active' }}
                  size={18}
                  tintColor="#1F2933"
                />
              </View>
              <View className="min-w-0 flex-1 gap-0.5">
                <Text className="text-[15px] font-medium text-foreground">Pengingat salat</Text>
                <Text className="text-xs text-muted-foreground">
                  {notificationsEnabled
                    ? 'Aktif di perangkat ini untuk 5 waktu salat.'
                    : 'Notifikasi lokal, tanpa server dan tanpa data keluar dari perangkat.'}
                </Text>
              </View>
              <Switch
                accessibilityLabel="Pengingat salat"
                disabled={isTogglingNotifications}
                onValueChange={() => void toggleNotifications()}
                thumbColor="#ffffff"
                trackColor={{ false: isDark ? '#3A4753' : '#E2E5E9', true: isDark ? '#9EC3E0' : '#0F2F52' }}
                value={notificationsEnabled}
              />
            </View>
            {notificationError ? (
              <View className="border-t border-border px-4 py-3">
                <Notice message={notificationError} tone="error" />
              </View>
            ) : null}
            {notificationNotice ? (
              <View className="border-t border-border px-4 py-3">
                <Notice message={notificationNotice} />
              </View>
            ) : null}
          </ListCard>
        </View>
      ) : null}
    </Screen>
  );
}
