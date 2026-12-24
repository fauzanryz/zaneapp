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
import { Text } from '@/components/ui/text';
import type { PlannerHabit, PlannerHabitDraft } from '@/features/planner/types';

type HabitFormProps = {
  habit?: PlannerHabit;
  onClose: () => void;
  onSave: (draft: PlannerHabitDraft, habitId?: string) => Promise<void>;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Kebiasaan gagal disimpan. Coba lagi.';
}

export function HabitForm({ habit, onClose, onSave }: HabitFormProps) {
  const [name, setName] = useState(habit?.name ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const normalizedName = name.trim();
    if (normalizedName.length === 0 || normalizedName.length > 80) {
      setError('Nama kebiasaan harus berisi 1 sampai 80 karakter.');
      return;
    }
    setIsSaving(true);
    try {
      await onSave({ name: normalizedName }, habit?.id);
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
            contentContainerClassName="mx-auto w-full max-w-[680px] gap-5 px-5 pb-8 pt-5"
            keyboardShouldPersistTaps="handled">
            <View className="flex-row items-start justify-between gap-4">
              <View className="flex-1 gap-1">
                <Text className="text-[26px] font-semibold tracking-[-0.02em] text-foreground">
                  {habit ? 'Ubah nama kebiasaan' : 'Kebiasaan baru'}
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Target satu kali sehari. Tandai selesai tiap hari untuk menjaga streak.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form kebiasaan"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isSaving}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Nama kebiasaan</Text>
              <TextInput
                accessibilityLabel="Nama kebiasaan"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={80}
                onChangeText={setName}
                placeholder="Contoh: Baca 10 menit"
                placeholderTextColor="#a39a8c"
                value={name}
              />
            </View>

            {error ? (
              <Text accessibilityRole="alert" className="text-sm leading-5 text-destructive">
                {error}
              </Text>
            ) : null}
            <Button className="h-12" disabled={isSaving} onPress={() => void submit()}>
              {isSaving ? (
                <ActivityIndicator color="#1a1206" />
              ) : (
                <Text className="text-primary-foreground">
                  {habit ? 'Simpan perubahan' : 'Simpan kebiasaan'}
                </Text>
              )}
            </Button>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
