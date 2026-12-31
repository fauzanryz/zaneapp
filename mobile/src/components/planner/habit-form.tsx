import { KeyboardAvoidingView } from '@/components/ui/keyboard-avoid';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import type {
  PlannerHabit,
  PlannerHabitDraft,
  PlannerHabitFrequency,
} from '@/features/planner/types';

import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
type HabitFormProps = {
  habit?: PlannerHabit;
  onClose: () => void;
  onSave: (draft: PlannerHabitDraft, habitId?: string) => Promise<void>;
};

const frequencyOptions: { value: PlannerHabitFrequency; label: string }[] = [
  { value: 'daily', label: 'Harian' },
  { value: 'weekly', label: 'Mingguan' },
];

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Kebiasaan gagal disimpan. Coba lagi.';
}

export function HabitForm({ habit, onClose, onSave }: HabitFormProps) {
  const [name, setName] = useState(habit?.name ?? '');
  const [frequency, setFrequency] = useState<PlannerHabitFrequency>(
    habit?.frequency ?? 'daily'
  );
  const [target, setTarget] = useState(habit?.targetPerPeriod ?? 1);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function changeTarget(delta: number) {
    setTarget((current) => Math.min(20, Math.max(1, current + delta)));
  }

  async function submit() {
    setError(null);
    const normalizedName = name.trim();
    if (normalizedName.length === 0 || normalizedName.length > 80) {
      setError('Nama kebiasaan harus berisi 1 sampai 80 karakter.');
      return;
    }
    setIsSaving(true);
    try {
      await onSave({ name: normalizedName, frequency, targetPerPeriod: target }, habit?.id);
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
          behavior="padding">
          <ScrollView
            className="flex-1"
            contentContainerClassName="mx-auto w-full max-w-[680px] gap-3.5 px-5 pb-5 pt-3"
            keyboardShouldPersistTaps="handled">
            <View className="flex-row items-start justify-between gap-4">
              <View className="flex-1 gap-1">
                <Text className="text-[20px] font-semibold tracking-[-0.02em] text-foreground">
                  {habit ? 'Edit kebiasaan' : 'Kebiasaan baru'}
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Pilih periode dan berapa kali harus selesai per periode. Mingguan dihitung
                  Senin–Minggu.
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

            <View className="gap-1.5">
              <Text className="text-[13px] font-medium text-foreground">Nama kebiasaan</Text>
              <TextField
                accessibilityLabel="Nama kebiasaan"
                maxLength={80}
                onChangeText={setName}
                placeholder="Contoh: Baca 10 menit"
                placeholderTextColor="#9AA4AE"
                value={name}
              />
            </View>

            <View className="gap-1.5">
              <Text className="text-[13px] font-medium text-foreground">Periode</Text>
              <View className="flex-row gap-2">
                {frequencyOptions.map((option) => {
                  const isActive = frequency === option.value;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      className={`flex-1 items-center rounded-xl border px-4 py-3 active:scale-95 active:opacity-90 ${
                        isActive ? 'border-primary bg-accent' : 'border-border bg-card'
                      }`}
                      key={option.value}
                      onPress={() => setFrequency(option.value)}>
                      <Text
                        className={`text-sm font-medium ${
                          isActive ? 'text-brand' : 'text-foreground'
                        }`}>
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View className="gap-1.5">
              <Text className="text-[13px] font-medium text-foreground">
                Target per {frequency === 'weekly' ? 'minggu' : 'hari'}
              </Text>
              <View className="flex-row items-center gap-3">
                <Button
                  accessibilityLabel="Kurangi target"
                  disabled={target <= 1}
                  onPress={() => changeTarget(-1)}
                  variant="outline">
                  <Text className="text-foreground">−</Text>
                </Button>
                <Text className="min-w-[48px] text-center text-2xl font-semibold tracking-[-0.02em] text-foreground">
                  {target}
                </Text>
                <Button
                  accessibilityLabel="Tambah target"
                  disabled={target >= 20}
                  onPress={() => changeTarget(1)}
                  variant="outline">
                  <Text className="text-foreground">+</Text>
                </Button>
              </View>
            </View>

          </ScrollView>
            <View className="border-t border-border bg-background px-5 pb-3 pt-3">
              <View className="mx-auto w-full max-w-[680px] gap-2">
    {error ? (
              <Text
                accessibilityRole="alert"
                className="rounded-xl border border-destructive/25 bg-destructive/10 px-3 py-2 text-[13px] leading-5 text-destructive">
                {error}
              </Text>
            ) : null}
            <Button className="h-12" disabled={isSaving} onPress={() => void submit()}>
                  {isSaving ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text className="text-primary-foreground">
                      {habit ? 'Simpan perubahan' : 'Simpan kebiasaan'}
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
