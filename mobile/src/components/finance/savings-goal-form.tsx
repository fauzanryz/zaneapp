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
import type {
  FinanceSavingsGoal,
  FinanceSavingsGoalDraft,
} from '@/features/finance/types';

import { Text } from '@/components/ui/text';
type SavingsGoalFormProps = {
  goal?: FinanceSavingsGoal;
  onClose: () => void;
  onSave: (draft: FinanceSavingsGoalDraft, goalId?: string) => Promise<void>;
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
  return error instanceof Error ? error.message : 'Target tabungan gagal disimpan. Coba lagi.';
}

export function SavingsGoalForm({ goal, onClose, onSave }: SavingsGoalFormProps) {
  const [title, setTitle] = useState(goal?.title ?? '');
  const [targetAmount, setTargetAmount] = useState(
    goal ? String(goal.targetAmount) : ''
  );
  const [currentAmount, setCurrentAmount] = useState(
    goal ? String(goal.currentAmount) : '0'
  );
  const [targetDate, setTargetDate] = useState(goal?.targetDate ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const normalizedTitle = title.trim();
    const targetText = targetAmount.trim();
    const currentText = currentAmount.trim();
    const normalizedDate = targetDate.trim();

    if (normalizedTitle.length === 0 || normalizedTitle.length > 80) {
      setError('Nama target harus berisi 1 sampai 80 karakter.');
      return;
    }
    if (!/^\d+$/.test(targetText) || !/^\d+$/.test(currentText)) {
      setError('Masukkan nominal dalam bilangan bulat rupiah.');
      return;
    }

    const parsedTarget = Number(targetText);
    const parsedCurrent = Number(currentText);
    if (
      !Number.isSafeInteger(parsedTarget) ||
      parsedTarget <= 0 ||
      parsedTarget > 999_999_999_999
    ) {
      setError('Target harus lebih dari nol dan tidak melebihi Rp999.999.999.999.');
      return;
    }
    if (
      !Number.isSafeInteger(parsedCurrent) ||
      parsedCurrent < 0 ||
      parsedCurrent > 999_999_999_999
    ) {
      setError('Jumlah terkumpul tidak boleh negatif atau melebihi Rp999.999.999.999.');
      return;
    }
    if (normalizedDate && !isValidDateKey(normalizedDate)) {
      setError('Tanggal target tidak valid. Gunakan format YYYY-MM-DD atau kosongkan.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          title: normalizedTitle,
          targetAmount: parsedTarget,
          currentAmount: parsedCurrent,
          targetDate: normalizedDate || null,
        },
        goal?.id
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
                  {goal ? 'Edit target tabungan' : 'Target tabungan baru'}
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Perbarui jumlah terkumpul secara manual. Data ini tidak mengubah transaksi atau saldo dompet.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form target tabungan"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isSaving}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Nama target</Text>
              <TextInput
                accessibilityLabel="Nama target tabungan"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={80}
                onChangeText={setTitle}
                placeholder="Contoh: Dana darurat"
                placeholderTextColor="#8a8a8a"
                value={title}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Nominal target (IDR)</Text>
              <TextInput
                accessibilityLabel="Nominal target rupiah"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                keyboardType="number-pad"
                maxLength={12}
                onChangeText={setTargetAmount}
                placeholder="Contoh: 10000000"
                placeholderTextColor="#8a8a8a"
                value={targetAmount}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Sudah terkumpul (IDR)</Text>
              <TextInput
                accessibilityLabel="Jumlah tabungan yang sudah terkumpul"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                keyboardType="number-pad"
                maxLength={12}
                onChangeText={setCurrentAmount}
                placeholder="0"
                placeholderTextColor="#8a8a8a"
                value={currentAmount}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">
                Tanggal target (opsional)
              </Text>
              <TextInput
                accessibilityLabel="Tanggal target tabungan"
                autoCapitalize="none"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={10}
                onChangeText={setTargetDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#8a8a8a"
                value={targetDate}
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
                      {goal ? 'Simpan perubahan' : 'Simpan target'}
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
