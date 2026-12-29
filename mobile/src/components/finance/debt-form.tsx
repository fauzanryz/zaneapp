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
  FinanceDebt,
  FinanceDebtDirection,
  FinanceDebtDraft,
} from '@/features/finance/types';

import { Text } from '@/components/ui/text';
type DebtFormProps = {
  debt?: FinanceDebt;
  onClose: () => void;
  onSave: (draft: FinanceDebtDraft, debtId?: string) => Promise<void>;
};

const directionOptions: { value: FinanceDebtDirection; label: string; hint: string }[] = [
  { value: 'payable', label: 'Utang', hint: 'Saya berutang ke orang lain' },
  { value: 'receivable', label: 'Piutang', hint: 'Orang lain berutang ke saya' },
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
  return error instanceof Error ? error.message : 'Utang gagal disimpan. Coba lagi.';
}

export function DebtForm({ debt, onClose, onSave }: DebtFormProps) {
  const [direction, setDirection] = useState<FinanceDebtDirection>(debt?.direction ?? 'payable');
  const [counterparty, setCounterparty] = useState(debt?.counterparty ?? '');
  const [amount, setAmount] = useState(debt ? String(debt.amount) : '');
  const [dueDate, setDueDate] = useState(debt?.dueDate ?? '');
  const [note, setNote] = useState(debt?.note ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const normalizedCounterparty = counterparty.trim();
    const amountText = amount.trim();
    const normalizedDueDate = dueDate.trim();
    const normalizedNote = note.trim();

    if (normalizedCounterparty.length === 0 || normalizedCounterparty.length > 80) {
      setError('Nama pihak harus berisi 1 sampai 80 karakter.');
      return;
    }
    if (!/^\d+$/.test(amountText)) {
      setError('Masukkan nominal dalam bilangan bulat rupiah.');
      return;
    }
    const parsedAmount = Number(amountText);
    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0 || parsedAmount > 999_999_999_999) {
      setError('Nominal harus lebih dari nol dan tidak melebihi Rp999.999.999.999.');
      return;
    }
    if (normalizedDueDate && !isValidDateKey(normalizedDueDate)) {
      setError('Tanggal jatuh tempo tidak valid. Gunakan format YYYY-MM-DD atau kosongkan.');
      return;
    }
    if (normalizedNote.length > 200) {
      setError('Catatan maksimal 200 karakter.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          direction,
          counterparty: normalizedCounterparty,
          amount: parsedAmount,
          dueDate: normalizedDueDate || null,
          note: normalizedNote || null,
        },
        debt?.id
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
                  {debt ? 'Edit utang' : 'Catatan utang baru'}
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Catatan manual. Melunasi tidak mengubah saldo dompet atau transaksi.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form utang"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isSaving}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            <View className="flex-row gap-2">
              {directionOptions.map((option) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: direction === option.value }}
                  className={`flex-1 gap-1 rounded-xl border px-4 py-3 active:opacity-80 ${
                    direction === option.value ? 'border-primary bg-secondary' : 'border-border bg-card'
                  }`}
                  key={option.value}
                  onPress={() => setDirection(option.value)}>
                  <Text
                    className={`text-sm font-semibold ${
                      direction === option.value ? 'text-primary' : 'text-foreground'
                    }`}>
                    {option.label}
                  </Text>
                  <Text className="text-xs leading-4 text-muted-foreground">{option.hint}</Text>
                </Pressable>
              ))}
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Nama pihak</Text>
              <TextInput
                accessibilityLabel="Nama pihak yang berutang atau diberi utang"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={80}
                onChangeText={setCounterparty}
                placeholder="Contoh: Andi"
                placeholderTextColor="#8a8a8a"
                value={counterparty}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Nominal (IDR)</Text>
              <TextInput
                accessibilityLabel="Nominal utang rupiah"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                keyboardType="number-pad"
                maxLength={12}
                onChangeText={setAmount}
                placeholder="Contoh: 50000"
                placeholderTextColor="#8a8a8a"
                value={amount}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Jatuh tempo (opsional)</Text>
              <TextInput
                accessibilityLabel="Tanggal jatuh tempo utang"
                autoCapitalize="none"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={10}
                onChangeText={setDueDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#8a8a8a"
                value={dueDate}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Catatan (opsional)</Text>
              <TextInput
                accessibilityLabel="Catatan utang"
                className="rounded-xl border border-border bg-card px-3 py-3 text-base text-foreground"
                maxLength={200}
                multiline
                onChangeText={setNote}
                placeholder="Contoh: Talangan servis motor"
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
                      {debt ? 'Simpan perubahan' : 'Simpan utang'}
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
