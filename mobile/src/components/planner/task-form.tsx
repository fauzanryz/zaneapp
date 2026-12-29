import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import {
  createPlannerReminder,
  getPlannerReminderFields,
  PLANNER_DESCRIPTION_MAX_LENGTH,
  PLANNER_TITLE_MAX_LENGTH,
  isValidPlannerDate,
} from '@/features/planner/planner-domain';
import type {
  PlannerTask,
  PlannerTaskDraft,
  PlannerTaskPriority,
  PlannerTaskStatus,
} from '@/features/planner/types';

import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { DateField } from '@/components/ui/date-field';
import { TimeField } from '@/components/ui/time-field';
type TaskFormProps = {
  task?: PlannerTask;
  onClose: () => void;
  onSave: (draft: PlannerTaskDraft, taskId?: string) => Promise<void>;
};

const statuses: { value: PlannerTaskStatus; label: string }[] = [
  { value: 'todo', label: 'Belum dikerjakan' },
  { value: 'in_progress', label: 'Sedang dikerjakan' },
  { value: 'done', label: 'Selesai' },
];

const priorities: { value: PlannerTaskPriority; label: string }[] = [
  { value: 'low', label: 'Rendah' },
  { value: 'medium', label: 'Sedang' },
  { value: 'high', label: 'Tinggi' },
];

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Tugas gagal disimpan. Coba lagi.';
}

export function TaskForm({ task, onClose, onSave }: TaskFormProps) {
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [status, setStatus] = useState<PlannerTaskStatus>(task?.status ?? 'todo');
  const [priority, setPriority] = useState<PlannerTaskPriority>(task?.priority ?? 'medium');
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '');
  const initialReminder = task?.reminderAt && task.reminderTimezone
    ? getPlannerReminderFields(task.reminderAt, task.reminderTimezone)
    : null;
  const [reminderDate, setReminderDate] = useState(initialReminder?.date ?? '');
  const [reminderTime, setReminderTime] = useState(initialReminder?.time ?? '');
  const reminderTimezone = task?.reminderTimezone ?? '';
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const normalizedDate = dueDate.trim();
    if (normalizedDate && !isValidPlannerDate(normalizedDate)) {
      setError('Tanggal tenggat harus berupa tanggal yang valid dengan format YYYY-MM-DD.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      let reminderFields = {
        reminderAt: null as string | null,
        reminderTime: null as string | null,
        reminderTimezone: null as string | null,
      };
      if (Platform.OS === 'web') {
        reminderFields = {
          reminderAt: task?.reminderAt ?? null,
          reminderTime: task?.reminderTime ?? null,
          reminderTimezone: task?.reminderTimezone ?? null,
        };
      } else if (reminderDate.trim() || reminderTime.trim()) {
        const selectedTimezone =
          reminderTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
        const unchanged =
          task?.reminderAt !== null &&
          task?.reminderAt !== undefined &&
          reminderDate.trim() === initialReminder?.date &&
          reminderTime.trim() === initialReminder?.time &&
          selectedTimezone === task.reminderTimezone;
        reminderFields = unchanged
          ? {
              reminderAt: task.reminderAt,
              reminderTime: reminderTime.trim(),
              reminderTimezone: selectedTimezone,
            }
          : createPlannerReminder(
              reminderDate.trim(),
              reminderTime.trim(),
              selectedTimezone
            );
      }

      await onSave(
        {
          title,
          description,
          status,
          priority,
          dueDate: normalizedDate || null,
          ...reminderFields,
        },
        task?.id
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
            <Text className="text-[20px] font-semibold tracking-tight text-foreground">
              {task ? 'Edit tugas' : 'Tugas baru'}
            </Text>
            <Text className="text-sm leading-5 text-muted-foreground">
              Pengingat bersifat opsional dan menampilkan pesan umum, bukan judul tugas.
            </Text>
          </View>
          <Pressable
            accessibilityLabel="Tutup form tugas"
            accessibilityRole="button"
            className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
            disabled={isSaving}
            onPress={onClose}>
            <Text className="text-sm text-foreground">Tutup</Text>
          </Pressable>
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-foreground">Judul tugas</Text>
          <TextField
            accessibilityLabel="Judul tugas"
            className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
            maxLength={PLANNER_TITLE_MAX_LENGTH}
            onChangeText={setTitle}
            placeholder="Contoh: Rapikan meja kerja"
            placeholderTextColor="#94A3B8"
            value={title}
          />
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-foreground">Deskripsi (opsional)</Text>
          <TextField
            accessibilityLabel="Deskripsi tugas"
            className="min-h-24 rounded-xl border border-border bg-card px-3 py-3 text-base text-foreground"
            maxLength={PLANNER_DESCRIPTION_MAX_LENGTH}
            multiline
            onChangeText={setDescription}
            placeholder="Tambahkan catatan singkat"
            placeholderTextColor="#94A3B8"
            textAlignVertical="top"
            value={description}
          />
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-foreground">Status</Text>
          <View className="flex-row flex-wrap gap-2">
            {statuses.map((option) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: status === option.value }}
                className={`min-h-10 items-center justify-center rounded-xl border px-3.5 py-2 ${
                  status === option.value ? 'border-brand bg-[#E9EEF3]' : 'border-border bg-card'
                }`}
                key={option.value}
                onPress={() => setStatus(option.value)}>
                <Text className="text-sm text-foreground">{option.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-foreground">Prioritas</Text>
          <View className="flex-row flex-wrap gap-2">
            {priorities.map((option) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: priority === option.value }}
                className={`min-h-10 items-center justify-center rounded-xl border px-3.5 py-2 ${
                  priority === option.value
                    ? 'border-brand bg-[#E9EEF3]'
                    : 'border-border bg-card'
                }`}
                key={option.value}
                onPress={() => setPriority(option.value)}>
                <Text className="text-sm text-foreground">{option.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-foreground">Tenggat (opsional)</Text>
          <DateField
            accessibilityLabel="Tanggal tenggat tugas"
            allowClear
            onChange={setDueDate}
            placeholder="Tanpa tenggat"
            value={dueDate}
          />
          <Text className="text-xs leading-5 text-muted-foreground">
            Tanggal mengikuti kalender lokal perangkat.
          </Text>
        </View>

        <View className="gap-2 rounded-xl border border-border bg-card p-4">
          <Text className="text-[13px] font-medium text-foreground">Pengingat harian (opsional)</Text>
          {Platform.OS === 'web' ? (
            <Text className="text-xs leading-5 text-muted-foreground">
              Pengingat push hanya tersedia di aplikasi Android/iOS.
              {initialReminder
                ? ` Pengingat saat ini: ${initialReminder.date} pukul ${initialReminder.time}.`
                : ''}
            </Text>
          ) : (
            <>
              <View className="gap-2">
                <Text className="text-xs text-muted-foreground">Tanggal pertama</Text>
                <DateField
                  accessibilityLabel="Tanggal pertama pengingat"
                  allowClear
                  onChange={setReminderDate}
                  placeholder="Pilih tanggal"
                  value={reminderDate}
                />
              </View>
              <View className="gap-2">
                <Text className="text-xs text-muted-foreground">Jam pengingat</Text>
                <TimeField
                  accessibilityLabel="Jam pengingat"
                  allowClear
                  onChange={setReminderTime}
                  placeholder="09:00"
                  value={reminderTime}
                />
              </View>
              <Text className="text-xs leading-5 text-muted-foreground">
                Diulang setiap hari pada zona waktu {reminderTimezone || 'perangkat ini'} sampai
                tugas ditandai selesai. Izin diperlukan; token perangkat dan pesan umum dikirim
                melalui Expo Push Service.
              </Text>
            </>
          )}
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
                    {task ? 'Simpan perubahan' : 'Simpan tugas'}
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
