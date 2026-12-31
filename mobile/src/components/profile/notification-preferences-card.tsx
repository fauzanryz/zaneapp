import { useEffect, useState } from 'react';
import { Platform, Switch, useColorScheme, View } from 'react-native';

import { ListCard, ListRow } from '@/components/list-card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import {
  getNotificationPermissionStatus,
  openNotificationSettings,
  type NotificationPermissionStatus,
} from '@/features/notifications/notification-device';
import {
  isEventRemindersEnabled,
  setEventRemindersEnabled,
} from '@/features/notifications/notification-preferences';

const statusLabels: Record<NotificationPermissionStatus, string> = {
  granted: 'Izin notifikasi aktif',
  denied: 'Izin notifikasi ditolak di pengaturan perangkat',
  undetermined: 'Izin notifikasi belum diminta',
  unsupported: 'Notifikasi hanya tersedia di aplikasi Android atau iOS',
};

export function NotificationPreferencesCard() {
  const isDark = useColorScheme() === 'dark';
  const [status, setStatus] = useState<NotificationPermissionStatus>('unsupported');
  const [eventReminders, setEventReminders] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let isMounted = true;
    void Promise.all([getNotificationPermissionStatus(), isEventRemindersEnabled()])
      .then(([permission, enabled]) => {
        if (isMounted) {
          setStatus(permission);
          setEventReminders(enabled);
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(
            loadError instanceof Error ? loadError.message : 'Preferensi notifikasi gagal dimuat.'
          );
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  async function toggleEventReminders() {
    setIsBusy(true);
    setError(null);
    try {
      const next = !eventReminders;
      await setEventRemindersEnabled(next);
      setEventReminders(next);
    } catch (toggleError) {
      setError(
        toggleError instanceof Error ? toggleError.message : 'Preferensi gagal disimpan.'
      );
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <View className="gap-2">
      <SectionHeader title="Notifikasi" />
      <ListCard>
        <ListRow
          divider={false}
          onPress={
            Platform.OS !== 'web' && status !== 'granted'
              ? () => void openNotificationSettings()
              : undefined
          }
          subtitle={Platform.OS === 'web' ? 'Hanya tersedia di aplikasi Android atau iOS' : undefined}
          title={statusLabels[status]}
        />
        <ListRow
          right={
            <Switch
              accessibilityLabel="Pengingat agenda"
              disabled={isBusy || status === 'unsupported'}
              onValueChange={() => void toggleEventReminders()}
              thumbColor="#ffffff"
              trackColor={{ false: isDark ? '#3A4753' : '#E2E5E9', true: isDark ? '#9EC3E0' : '#0F2F52' }}
              value={eventReminders}
            />
          }
          subtitle="Notifikasi lokal untuk acara yang punya pengingat"
          title="Pengingat agenda"
        />
        <ListRow
          subtitle="Pengingat salat diatur di Ibadah; pengingat tugas lewat push server diatur per tugas di Planner"
          title="Pengingat lain"
        />
      </ListCard>
      {error ? <Notice message={error} tone="error" /> : null}
    </View>
  );
}
