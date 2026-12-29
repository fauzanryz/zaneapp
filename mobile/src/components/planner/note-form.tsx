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
import { getLocalDateKey } from '@/features/finance/format';
import type { PlannerNote, PlannerNoteDraft } from '@/features/planner/types';

import { Text } from '@/components/ui/text';
type NoteFormProps = {
  note?: PlannerNote;
  onClose: () => void;
  onSave: (draft: PlannerNoteDraft, noteId?: string) => Promise<void>;
};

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
  return error instanceof Error ? error.message : 'Catatan gagal disimpan. Coba lagi.';
}

export function NoteForm({ note, onClose, onSave }: NoteFormProps) {
  const [title, setTitle] = useState(note?.title ?? '');
  const [body, setBody] = useState(note?.body ?? '');
  const [noteDate, setNoteDate] = useState(note?.noteDate ?? getLocalDateKey(new Date()));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const normalizedTitle = title.trim();
    const normalizedBody = body.trim();
    const normalizedDate = noteDate.trim();

    if (normalizedBody.length === 0 || normalizedBody.length > 2000) {
      setError('Isi catatan harus berisi 1 sampai 2000 karakter.');
      return;
    }
    if (normalizedTitle.length > 80) {
      setError('Judul catatan maksimal 80 karakter.');
      return;
    }
    if (!isValidDateKey(normalizedDate)) {
      setError('Tanggal catatan tidak valid. Gunakan format YYYY-MM-DD.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          title: normalizedTitle || null,
          body: normalizedBody,
          noteDate: normalizedDate,
        },
        note?.id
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
                  {note ? 'Edit catatan' : 'Catatan baru'}
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Catatan pribadi, hanya terlihat oleh akunmu. Tidak mengubah keuangan atau tugas.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form catatan"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isSaving}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Judul (opsional)</Text>
              <TextInput
                accessibilityLabel="Judul catatan"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={80}
                onChangeText={setTitle}
                placeholder="Contoh: Refleksi hari ini"
                placeholderTextColor="#8a8a8a"
                value={title}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Tanggal</Text>
              <TextInput
                accessibilityLabel="Tanggal catatan"
                autoCapitalize="none"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={10}
                onChangeText={setNoteDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#8a8a8a"
                value={noteDate}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Isi catatan</Text>
              <TextInput
                accessibilityLabel="Isi catatan"
                className="min-h-40 rounded-xl border border-border bg-card px-3 py-3 text-base text-foreground"
                maxLength={2000}
                multiline
                onChangeText={setBody}
                placeholder="Tulis apa saja..."
                placeholderTextColor="#8a8a8a"
                textAlignVertical="top"
                value={body}
              />
              <Text className="text-xs text-muted-foreground">{body.length}/2000</Text>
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
                      {note ? 'Simpan perubahan' : 'Simpan catatan'}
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
