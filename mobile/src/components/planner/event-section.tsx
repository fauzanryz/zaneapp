import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { EventForm } from '@/components/planner/event-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { IconButton } from '@/components/ui/icon-button';
import { SectionHeader } from '@/components/ui/section-header';
import { getLocalDateKey } from '@/features/finance/format';
import {
  formatEventTimeRange,
  nextOccurrenceOnOrAfter,
  splitEvents,
} from '@/features/planner/event-domain';
import { syncEventReminders } from '@/features/planner/event-reminder-device';
import {
  deletePlannerEvent,
  loadPlannerEvents,
  savePlannerEvent,
} from '@/features/planner/event-service';
import type {
  PlannerEvent,
  PlannerEventDraft,
  PlannerEventRecurrence,
} from '@/features/planner/types';

import { Text } from '@/components/ui/text';
import { Skeleton } from '@/components/ui/skeleton';
import { SymbolView } from '@/components/ui/icon';
const recurrenceLabels: Record<PlannerEventRecurrence, string> = {
  none: '',
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  yearly: 'Tahunan',
};

function reminderLabel(minutes: number | null) {
  if (minutes === null) return null;
  if (minutes === 0) return 'Saat acara';
  if (minutes < 60) return `${minutes} menit sebelum`;
  if (minutes < 1440) return `${minutes / 60} jam sebelum`;
  return `${minutes / 1440} hari sebelum`;
}

function formatDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day, 12));
}

const tabular = { fontVariant: ['tabular-nums'] } as const;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Agenda gagal dimuat. Coba lagi.';
}

export function EventSection() {
  const [events, setEvents] = useState<PlannerEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingEvent, setEditingEvent] = useState<PlannerEvent>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    void loadPlannerEvents()
      .then((loaded) => {
        if (isMounted) {
          setEvents(loaded);
          setError(null);
          void syncEventReminders(loaded, false).catch(() => undefined);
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
  const { upcoming, past } = useMemo(() => splitEvents(events, today), [events, today]);

  async function saveEvent(draft: PlannerEventDraft, eventId?: string) {
    await savePlannerEvent(draft, eventId);
    setIsFormOpen(false);
    setEditingEvent(undefined);
    setNotice(eventId ? 'Agenda berhasil diperbarui.' : 'Agenda berhasil disimpan.');
    try {
      const loaded = await loadPlannerEvents();
      setEvents(loaded);
      const scheduled = await syncEventReminders(loaded, draft.reminderMinutesBefore !== null);
      if (scheduled === -1) {
        setNotice('Agenda tersimpan, tetapi izin notifikasi ditolak sehingga pengingat tidak aktif.');
      }
    } catch {
      refresh();
    }
  }

  async function removeEvent(event: PlannerEvent) {
    setDeletingId(event.id);
    setError(null);
    try {
      await deletePlannerEvent(event.id);
      setNotice('Agenda berhasil dihapus.');
      refresh();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setDeletingId(null);
    }
  }

  function confirmDelete(event: PlannerEvent) {
    const message = 'Agenda ini dihapus permanen. Tugas tidak terpengaruh.';
    const action = () => void removeEvent(event);
    if (Platform.OS === 'web') {
      if (globalThis.confirm('Hapus agenda?\n\n' + message)) {
        action();
      }
      return;
    }
    Alert.alert('Hapus agenda?', message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: action },
    ]);
  }

  function renderEvent(event: PlannerEvent, isPast: boolean) {
    const isDeleting = deletingId === event.id;
    const nextDate = nextOccurrenceOnOrAfter(event, today);
    const showDate = nextDate ?? event.eventDate;
    const reminder = reminderLabel(event.reminderMinutesBefore);
    const meta = [
      `${formatDateKey(showDate)} · ${formatEventTimeRange(event)}`,
      event.recurrence !== 'none' ? `Berulang ${recurrenceLabels[event.recurrence]}` : null,
      reminder ? `Pengingat ${reminder}` : null,
      isPast ? 'Sudah lewat' : null,
    ]
      .filter(Boolean)
      .join(' · ');
    return (
      <View className="gap-2 px-4 py-3" key={event.id}>
        <View className="flex-row items-start gap-2">
          <View className="min-w-0 flex-1 gap-0.5">
            <Text
              className={`text-[15px] font-medium ${
                isPast ? 'text-muted-foreground' : 'text-foreground'
              }`}
              numberOfLines={2}>
              {event.title}
            </Text>
            <Text className="text-xs leading-4 text-muted-foreground">{meta}</Text>
          </View>
          {!isPast ? (
            <Text className="text-[13px] font-medium text-foreground" style={tabular}>
              {formatDateKey(showDate)}
            </Text>
          ) : null}
        </View>
        {event.note ? (
          <Text className="text-xs leading-4 text-muted-foreground">{event.note}</Text>
        ) : null}
        <View className="flex-row justify-end">
          <IconButton
            disabled={isDeleting}
            label={`Edit agenda ${event.title}`}
            name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
            onPress={() => {
              setNotice(null);
              setEditingEvent(event);
              setIsFormOpen(true);
            }}
            tone="muted"
          />
          <IconButton
            disabled={isDeleting}
            label={`Hapus agenda ${event.title}`}
            name={{ ios: 'trash', android: 'delete', web: 'delete' }}
            onPress={() => confirmDelete(event)}
            tone="destructive"
          />
        </View>
      </View>
    );
  }

  return (
    <View className="gap-3">
      <SectionHeader
        description="Acara dengan tanggal, jam opsional, pengulangan, dan pengingat di perangkat."
        right={
          <IconButton
            label="Tambah agenda"
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            onPress={() => {
              setNotice(null);
              setEditingEvent(undefined);
              setIsFormOpen(true);
            }}
            variant="solid"
          />
        }
        title="Agenda"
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
      ) : events.length === 0 ? (
        <Card variant="subtle" className="flex-row items-center gap-3 px-4 py-4">
          <View className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card">
            <SymbolView name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} size={18} tintColor="#233D4D" />
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-semibold text-foreground">Belum ada agenda</Text>
            <Text className="text-[13px] leading-5 text-muted-foreground">
              Belum ada agenda. Tambahkan acara yang ingin diingat lewat tombol +.
            </Text>
          </View>
        </Card>
      ) : (
        <>
          {upcoming.length > 0 ? (
            <View className="gap-2">
              <Text className="px-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                Akan datang
              </Text>
              <Card className="gap-0 overflow-hidden px-0 py-0">
                {upcoming.map((event, index) => (
                  <View className={index > 0 ? 'border-t border-border' : ''} key={event.id}>
                    {renderEvent(event, false)}
                  </View>
                ))}
              </Card>
            </View>
          ) : null}
          {past.length > 0 ? (
            <View className="gap-2">
              <Text className="px-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                Sudah lewat
              </Text>
              <Card className="gap-0 overflow-hidden px-0 py-0">
                {past.map((event, index) => (
                  <View className={index > 0 ? 'border-t border-border' : ''} key={event.id}>
                    {renderEvent(event, true)}
                  </View>
                ))}
              </Card>
            </View>
          ) : null}
        </>
      )}

      {isFormOpen ? (
        <EventForm
          event={editingEvent}
          onClose={() => {
            setIsFormOpen(false);
            setEditingEvent(undefined);
          }}
          onSave={saveEvent}
        />
      ) : null}
    </View>
  );
}
