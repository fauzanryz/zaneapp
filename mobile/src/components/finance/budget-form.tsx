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
  FinanceBudget,
  FinanceBudgetDraft,
  FinanceCategory,
} from '@/features/finance/types';

import { Text } from '@/components/ui/text';
type BudgetFormProps = {
  categories: FinanceCategory[];
  budget?: FinanceBudget;
  onClose: () => void;
  onSave: (draft: FinanceBudgetDraft, budgetId?: string) => Promise<void>;
};

function getDefaultDates() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const toDateKey = (date: Date) => {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  };
  return { start: toDateKey(start), end: toDateKey(end) };
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Anggaran gagal disimpan. Coba lagi.';
}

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

export function BudgetForm({ categories, budget, onClose, onSave }: BudgetFormProps) {
  const defaults = getDefaultDates();
  const [categoryId, setCategoryId] = useState<string | null>(
    budget ? budget.categoryId : categories.find((category) => category.type === 'expense')?.id ?? null
  );
  const [amount, setAmount] = useState(budget ? String(budget.amount) : '');
  const [periodStart, setPeriodStart] = useState(budget?.periodStart ?? defaults.start);
  const [periodEnd, setPeriodEnd] = useState(budget?.periodEnd ?? defaults.end);
  const [carryOver, setCarryOver] = useState(budget?.carryOver ?? false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const expenseCategories = categories.filter((category) => category.type === 'expense');

  async function submit() {
    setError(null);
    const amountText = amount.trim();
    if (!/^\d+$/.test(amountText)) {
      setError('Masukkan batas anggaran dalam bilangan bulat rupiah.');
      return;
    }

    const parsedAmount = Number(amountText);
    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0 || parsedAmount > 999_999_999_999) {
      setError('Batas anggaran harus lebih dari nol dan tidak melebihi Rp999.999.999.999.');
      return;
    }
    if (!isValidDateKey(periodStart) || !isValidDateKey(periodEnd)) {
      setError('Tanggal harus valid dengan format YYYY-MM-DD.');
      return;
    }
    if (periodStart > periodEnd) {
      setError('Tanggal akhir harus sama dengan atau setelah tanggal mulai.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(
        { categoryId, amount: parsedAmount, periodStart, periodEnd, carryOver },
        budget?.id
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
                  {budget ? 'Edit anggaran' : 'Anggaran baru'}
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Tetapkan batas pengeluaran untuk satu kategori dan rentang tanggal.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form anggaran"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isSaving}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Kategori</Text>
              <View className="flex-row flex-wrap gap-2">
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: categoryId === null }}
                  className={`rounded-full border px-3 py-2 ${
                    categoryId === null ? 'border-primary bg-secondary' : 'border-border bg-card'
                  }`}
                  onPress={() => setCategoryId(null)}>
                  <Text className="text-sm text-foreground">Tanpa kategori</Text>
                </Pressable>
                {expenseCategories.map((category) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: categoryId === category.id }}
                    className={`rounded-full border px-3 py-2 ${
                      categoryId === category.id
                        ? 'border-primary bg-secondary'
                        : 'border-border bg-card'
                    }`}
                    key={category.id}
                    onPress={() => setCategoryId(category.id)}>
                    <Text className="text-sm text-foreground">{category.name}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Batas anggaran (IDR)</Text>
              <TextInput
                accessibilityLabel="Batas anggaran rupiah"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                keyboardType="number-pad"
                maxLength={12}
                onChangeText={setAmount}
                placeholder="Contoh: 500000"
                placeholderTextColor="#8a8a8a"
                value={amount}
              />
            </View>

            <View className="flex-row gap-3">
              <View className="min-w-0 flex-1 gap-2">
                <Text className="text-sm font-medium text-foreground">Tanggal mulai</Text>
                <TextInput
                  accessibilityLabel="Tanggal mulai anggaran"
                  autoCapitalize="none"
                  className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                  maxLength={10}
                  onChangeText={setPeriodStart}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#8a8a8a"
                  value={periodStart}
                />
              </View>
              <View className="min-w-0 flex-1 gap-2">
                <Text className="text-sm font-medium text-foreground">Tanggal akhir</Text>
                <TextInput
                  accessibilityLabel="Tanggal akhir anggaran"
                  autoCapitalize="none"
                  className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                  maxLength={10}
                  onChangeText={setPeriodEnd}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#8a8a8a"
                  value={periodEnd}
                />
              </View>
            </View>
            <Text className="text-xs leading-5 text-muted-foreground">
              Rentang untuk kategori yang sama tidak boleh tumpang-tindih. Carry-over hanya
              berpindah ke periode berikutnya yang langsung berurutan dan hanya membawa sisa positif.
            </Text>

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: carryOver }}
              className="flex-row items-center gap-3 rounded-xl border border-border bg-card px-3 py-3"
              onPress={() => setCarryOver((current) => !current)}>
              <View
                className={`h-5 w-5 items-center justify-center rounded border ${
                  carryOver ? 'border-primary bg-primary' : 'border-border bg-background'
                }`}>
                {carryOver ? <Text className="text-xs text-primary-foreground">✓</Text> : null}
              </View>
              <Text className="flex-1 text-sm leading-5 text-foreground">
                Bawa sisa positif ke periode berikutnya
              </Text>
            </Pressable>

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
                      {budget ? 'Simpan perubahan' : 'Simpan anggaran'}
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
