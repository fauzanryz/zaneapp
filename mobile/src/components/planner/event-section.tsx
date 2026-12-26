import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';

import { EventForm } from '@/components/planner/event-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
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
    return (
      <Card className="gap-3 px-4 py-4" key={event.id}>
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1 gap-1">
            <Text className="text-base font-semibold text-foreground" numberOfLines={2}>
              {event.title}
            </Text>
            <Text className="text-xs text-muted-foreground">
              {formatDateKey(showDate)} · {formatEventTimeRange(event)}
            </Text>
          </View>
          {isPast ? <Badge label="Lewat" tone="outline" /> : null}
        </View>

        {event.note ? (
          <Text className="text-sm leading-5 text-muted-foreground">{event.note}</Text>
        ) : null}

        {event.recurrence !== 'none' || reminder ? (
          <View className="flex-row flex-wrap gap-2">
            {event.recurrence !== 'none' ? (
              <Badge label={'Berulang ' + recurrenceLabels[event.recurrence]} tone="subtle" />
            ) : null}
            {reminder ? <Badge label={'Pengingat ' + reminder} tone="outline" /> : null}
          </View>
        ) : null}

        <View className="flex-row flex-wrap justify-end gap-2">
          <Button
            disabled={isDeleting}
            onPress={() => {
              setNotice(null);
              setEditingEvent(event);
              setIsFormOpen(true);
            }}
            size="sm"
            variant="outline">
            <Text className="text-foreground">Edit</Text>
          </Button>
          <Button
            disabled={isDeleting}
            onPress={() => confirmDelete(event)}
            size="sm"
            variant="ghost">
            <Text className="text-destructive">{isDeleting ? 'Menghapus...' : 'Hapus'}</Text>
          </Button>
        </View>
      </Card>
    );
  }

  return (
    <View className="gap-3">
      <SectionHeader
        description="Acara dengan tanggal, jam opsional, pengulangan, dan pengingat di perangkat."
        right={
          <Button
            accessibilityLabel="Tambah agenda"
            onPress={() => {
              setNotice(null);
              setEditingEvent(undefined);
              setIsFormOpen(true);
            }}
            size="sm">
            <Text className="text-primary-foreground">Tambah</Text>
          </Button>
        }
        title="Agenda"
      />

      {notice ? <Notice message={notice} /> : null}

      {error ? (
        <Card variant="subtle" className="gap-3 px-4 py-4">
          <Notice message={error} tone="error" />
          <Button onPress={refresh} variant="outline">
            <Text className="text-foreground">Coba lagi</Text>
          </Button>
        </Card>
      ) : isLoading ? (
        <View className="items-center gap-2 py-5">
          <ActivityIndicator />
          <Text className="text-xs text-muted-foreground">Memuat agenda...</Text>
        </View>
      ) : events.length === 0 ? (
        <Card variant="subtle" className="px-4 py-4">
          <Text className="text-sm leading-5 text-muted-foreground">
            Belum ada agenda. Tambahkan acara yang ingin diingat.
          </Text>
        </Card>
      ) : (
        <>
          {upcoming.length > 0 ? (
            <View className="gap-3">
              <Text className="text-xs font-medium text-muted-foreground">Akan datang</Text>
              {upcoming.map((event) => renderEvent(event, false))}
            </View>
          ) : null}
          {past.length > 0 ? (
            <View className="gap-3">
              <Text className="text-xs font-medium text-muted-foreground">Sudah lewat</Text>
              {past.map((event) => renderEvent(event, true))}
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
