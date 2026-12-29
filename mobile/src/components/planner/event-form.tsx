import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { isTimeKey } from '@/features/planner/event-service';
import type {
  PlannerEvent,
  PlannerEventDraft,
  PlannerEventRecurrence,
} from '@/features/planner/types';

import { Text } from '@/components/ui/text';
type EventFormProps = {
  event?: PlannerEvent;
  onClose: () => void;
  onSave: (draft: PlannerEventDraft, eventId?: string) => Promise<void>;
};

const recurrenceOptions: { value: PlannerEventRecurrence; label: string }[] = [
  { value: 'none', label: 'Sekali' },
  { value: 'weekly', label: 'Mingguan' },
  { value: 'monthly', label: 'Bulanan' },
  { value: 'yearly', label: 'Tahunan' },
];

const reminderOptions: { value: number | null; label: string }[] = [
  { value: null, label: 'Tanpa' },
  { value: 10, label: '10 mnt' },
  { value: 30, label: '30 mnt' },
  { value: 60, label: '1 jam' },
  { value: 1440, label: '1 hari' },
];

function isValidDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Agenda gagal disimpan. Coba lagi.';
}

export function EventForm({ event, onClose, onSave }: EventFormProps) {
  const [title, setTitle] = useState(event?.title ?? '');
  const [eventDate, setEventDate] = useState(event?.eventDate ?? '');
  const [startTime, setStartTime] = useState(event?.startTime ?? '');
  const [endTime, setEndTime] = useState(event?.endTime ?? '');
  const [note, setNote] = useState(event?.note ?? '');
  const [recurrence, setRecurrence] = useState<PlannerEventRecurrence>(
    event?.recurrence ?? 'none'
  );
  const [recurrenceUntil, setRecurrenceUntil] = useState(event?.recurrenceUntil ?? '');
  const [reminderMinutes, setReminderMinutes] = useState<number | null>(
    event?.reminderMinutesBefore ?? null
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const normalizedTitle = title.trim();
    const normalizedDate = eventDate.trim();
    const normalizedStart = startTime.trim();
    const normalizedEnd = endTime.trim();
    const normalizedNote = note.trim();
    const normalizedUntil = recurrenceUntil.trim();

    if (normalizedTitle.length === 0 || normalizedTitle.length > 80) {
      setError('Judul agenda harus berisi 1 sampai 80 karakter.');
      return;
    }
    if (!isValidDateKey(normalizedDate)) {
      setError('Tanggal agenda tidak valid. Gunakan format YYYY-MM-DD.');
      return;
    }
    if (normalizedStart && !isTimeKey(normalizedStart)) {
      setError('Jam mulai tidak valid. Gunakan format HH:MM.');
      return;
    }
    if (normalizedEnd && !normalizedStart) {
      setError('Isi jam mulai sebelum jam selesai.');
      return;
    }
    if (normalizedEnd && !isTimeKey(normalizedEnd)) {
      setError('Jam selesai tidak valid. Gunakan format HH:MM.');
      return;
    }
    if (normalizedEnd && normalizedEnd <= normalizedStart) {
      setError('Jam selesai harus setelah jam mulai.');
      return;
    }
    if (normalizedNote.length > 200) {
      setError('Catatan maksimal 200 karakter.');
      return;
    }
    if (normalizedUntil) {
      if (recurrence === 'none') {
        setError('Isi pola pengulangan sebelum tanggal akhir.');
        return;
      }
      if (!isValidDateKey(normalizedUntil)) {
        setError('Tanggal akhir pengulangan tidak valid. Gunakan format YYYY-MM-DD.');
        return;
      }
      if (normalizedUntil < normalizedDate) {
        setError('Tanggal akhir pengulangan tidak boleh sebelum tanggal agenda.');
        return;
      }
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          title: normalizedTitle,
          note: normalizedNote || null,
          eventDate: normalizedDate,
          startTime: normalizedStart || null,
          endTime: normalizedEnd || null,
          recurrence,
          recurrenceUntil: recurrence === 'none' ? null : normalizedUntil || null,
          reminderMinutesBefore: reminderMinutes,
        },
        event?.id
      );
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet" visible>
      <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            className="flex-1"
            contentContainerClassName="mx-auto w-full max-w-[680px] gap-5 px-5 pb-6 pt-4"
            keyboardShouldPersistTaps="handled">
            <View className="flex-row items-start justify-between gap-4">
              <View className="flex-1 gap-1">
                <Text className="text-[20px] font-semibold tracking-[-0.02em] text-foreground">
                  {event ? 'Edit agenda' : 'Agenda baru'}
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Tanggal memakai kalender perangkat. Jam opsional, kosongkan untuk acara seharian.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form agenda"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isSaving}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Judul</Text>
              <TextInput
                accessibilityLabel="Judul agenda"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={80}
                onChangeText={setTitle}
                placeholder="Contoh: Kontrol dokter"
                placeholderTextColor="#8a8a8a"
                value={title}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Tanggal</Text>
              <TextInput
                accessibilityLabel="Tanggal agenda"
                autoCapitalize="none"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={10}
                onChangeText={setEventDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#8a8a8a"
                value={eventDate}
              />
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1 gap-2">
                <Text className="text-sm font-medium text-foreground">Jam mulai</Text>
                <TextInput
                  accessibilityLabel="Jam mulai agenda"
                  autoCapitalize="none"
                  className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                  maxLength={5}
                  onChangeText={setStartTime}
                  placeholder="09:00"
                  placeholderTextColor="#8a8a8a"
                  value={startTime}
                />
              </View>
              <View className="flex-1 gap-2">
                <Text className="text-sm font-medium text-foreground">Jam selesai</Text>
                <TextInput
                  accessibilityLabel="Jam selesai agenda"
                  autoCapitalize="none"
                  className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                  maxLength={5}
                  onChangeText={setEndTime}
                  placeholder="10:30"
                  placeholderTextColor="#8a8a8a"
                  value={endTime}
                />
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Pengulangan</Text>
              <View className="flex-row flex-wrap gap-2">
                {recurrenceOptions.map((option) => {
                  const isActive = recurrence === option.value;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      className={`rounded-full border px-4 py-2 active:opacity-80 ${
                        isActive ? 'border-primary bg-primary' : 'border-border bg-card'
                      }`}
                      key={option.value}
                      onPress={() => setRecurrence(option.value)}>
                      <Text
                        className={`text-sm font-medium ${
                          isActive ? 'text-primary-foreground' : 'text-foreground'
                        }`}>
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {recurrence !== 'none' ? (
              <View className="gap-2">
                <Text className="text-sm font-medium text-foreground">
                  Berulang sampai (opsional)
                </Text>
                <TextInput
                  accessibilityLabel="Tanggal akhir pengulangan"
                  autoCapitalize="none"
                  className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                  maxLength={10}
                  onChangeText={setRecurrenceUntil}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#8a8a8a"
                  value={recurrenceUntil}
                />
              </View>
            ) : null}

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Pengingat</Text>
              <View className="flex-row flex-wrap gap-2">
                {reminderOptions.map((option) => {
                  const isActive = reminderMinutes === option.value;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      className={`rounded-full border px-4 py-2 active:opacity-80 ${
                        isActive ? 'border-primary bg-primary' : 'border-border bg-card'
                      }`}
                      key={String(option.value)}
                      onPress={() => setReminderMinutes(option.value)}>
                      <Text
                        className={`text-sm font-medium ${
                          isActive ? 'text-primary-foreground' : 'text-foreground'
                        }`}>
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text className="text-xs leading-5 text-muted-foreground">
                Notifikasi lokal di perangkat ini, sebelum acara dimulai. Acara seharian memakai
                jam 08.00; pengingat berikutnya dijadwalkan ulang saat aplikasi dibuka.
              </Text>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Catatan (opsional)</Text>
              <TextInput
                accessibilityLabel="Catatan agenda"
                className="rounded-xl border border-border bg-card px-3 py-3 text-base text-foreground"
                maxLength={200}
                multiline
                onChangeText={setNote}
                placeholder="Contoh: bawa hasil lab"
                placeholderTextColor="#8a8a8a"
                value={note}
              />
            </View>

            {error ? (
              <Text accessibilityRole="alert" className="text-sm leading-5 text-destructive">
                {error}
              </Text>
            ) : null}
            
          </ScrollView>
            <View className="border-t border-border bg-background px-5 pb-3 pt-3">
              <View className="mx-auto w-full max-w-[680px]">
    <Button className="h-12" disabled={isSaving} onPress={() => void submit()}>
                  {isSaving ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text className="text-primary-foreground">
                      {event ? 'Simpan perubahan' : 'Simpan agenda'}
                    </Text>
                  )}
                </Button>
              </View>
            </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
