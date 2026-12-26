import { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
    <Card variant="subtle" className="gap-0 overflow-hidden p-0">
      <SectionHeader title="Notifikasi" className="px-4 py-4" />
      <View className="gap-3 px-5 py-4">
        <Text className="text-sm leading-5 text-muted-foreground">{statusLabels[status]}</Text>
        {Platform.OS !== 'web' && status !== 'granted' ? (
          <Button onPress={() => void openNotificationSettings()} variant="outline">
            <Text className="text-foreground">Buka pengaturan perangkat</Text>
          </Button>
        ) : null}
        {error ? <Notice message={error} tone="error" /> : null}
      </View>
      <View className="flex-row items-center justify-between gap-3 border-t border-border px-5 py-4">
        <View className="flex-1 gap-0.5">
          <Text className="text-sm font-medium text-foreground">Pengingat agenda</Text>
          <Text className="text-xs leading-5 text-muted-foreground">
            Notifikasi lokal untuk acara yang punya pengingat.
          </Text>
        </View>
        <Button
          accessibilityLabel="Ubah preferensi pengingat agenda"
          disabled={isBusy || status === 'unsupported'}
          onPress={() => void toggleEventReminders()}
          size="sm"
          variant={eventReminders ? 'outline' : 'default'}>
          <Text className={eventReminders ? 'text-foreground' : 'text-primary-foreground'}>
            {eventReminders ? 'Aktif' : 'Mati'}
          </Text>
        </Button>
      </View>
      <View className="border-t border-border px-5 py-4">
        <Text className="text-xs leading-5 text-muted-foreground">
          Pengingat salat diatur di halaman Ibadah. Pengingat tugas memakai push dari server dan
          diatur per tugas di Planner.
        </Text>
      </View>
    </Card>
  );
}
