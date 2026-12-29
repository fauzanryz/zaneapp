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
import type {
  FinanceCategory,
  FinanceRecurringFrequency,
  FinanceRecurringSchedule,
  FinanceRecurringScheduleDraft,
  FinanceWallet,
  TransactionType,
} from '@/features/finance/types';

import { Text } from '@/components/ui/text';
type RecurringFormProps = {
  categories: FinanceCategory[];
  wallets: FinanceWallet[];
  defaultWalletId: string;
  schedule?: FinanceRecurringSchedule;
  onClose: () => void;
  onSave: (draft: FinanceRecurringScheduleDraft, scheduleId?: string) => Promise<void>;
};

const FREQUENCIES: { value: FinanceRecurringFrequency; label: string }[] = [
  { value: 'weekly', label: 'Mingguan' },
  { value: 'monthly', label: 'Bulanan' },
  { value: 'yearly', label: 'Tahunan' },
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
  return error instanceof Error ? error.message : 'Jadwal transaksi gagal disimpan. Coba lagi.';
}

function formatDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day, 12));
}

export function RecurringForm({
  categories,
  wallets,
  defaultWalletId,
  schedule,
  onClose,
  onSave,
}: RecurringFormProps) {
  const [walletId, setWalletId] = useState(schedule?.walletId ?? defaultWalletId);
  const [type, setType] = useState<TransactionType>(schedule?.type ?? 'expense');
  const [amount, setAmount] = useState(schedule ? String(schedule.amount) : '');
  const [categoryId, setCategoryId] = useState<string | null>(schedule?.categoryId ?? null);
  const [description, setDescription] = useState(schedule?.description ?? '');
  const [frequency, setFrequency] = useState<FinanceRecurringFrequency>(
    schedule?.frequency ?? 'monthly'
  );
  const [startDate, setStartDate] = useState(
    schedule?.startDate ?? getLocalDateKey(new Date())
  );
  const [endDate, setEndDate] = useState(schedule?.endDate ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const availableCategories = categories.filter((category) => category.type === type);
  const availableWallets = wallets.filter(
    (wallet) => !wallet.isArchived || wallet.id === schedule?.walletId
  );

  function changeType(nextType: TransactionType) {
    setType(nextType);
    setCategoryId(null);
    setError(null);
  }

  async function submit() {
    setError(null);
    const amountText = amount.trim();
    const normalizedDescription = description.trim();
    const normalizedStartDate = startDate.trim();
    const normalizedEndDate = endDate.trim();

    if (!/^\d+$/.test(amountText)) {
      setError('Masukkan nominal dalam bilangan bulat rupiah.');
      return;
    }

    const parsedAmount = Number(amountText);
    if (
      !Number.isSafeInteger(parsedAmount) ||
      parsedAmount <= 0 ||
      parsedAmount > 999_999_999_999
    ) {
      setError('Nominal harus lebih dari nol dan tidak melebihi Rp999.999.999.999.');
      return;
    }
    if (!isValidDateKey(normalizedStartDate)) {
      setError('Tanggal mulai tidak valid. Gunakan format YYYY-MM-DD.');
      return;
    }
    if (normalizedEndDate && !isValidDateKey(normalizedEndDate)) {
      setError('Tanggal akhir tidak valid. Gunakan format YYYY-MM-DD atau kosongkan.');
      return;
    }
    if (normalizedEndDate && normalizedStartDate > normalizedEndDate) {
      setError('Tanggal akhir harus sama dengan atau setelah tanggal mulai.');
      return;
    }
    if (normalizedDescription.length > 500) {
      setError('Catatan transaksi maksimal 500 karakter.');
      return;
    }
    if (
      categoryId &&
      !availableCategories.some((category) => category.id === categoryId)
    ) {
      setError('Kategori tidak sesuai dengan jenis transaksi.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          walletId,
          type,
          amount: parsedAmount,
          categoryId,
          description: normalizedDescription || null,
          frequency,
          startDate: normalizedStartDate,
          endDate: normalizedEndDate || null,
        },
        schedule?.id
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
                  {schedule ? 'Edit jadwal berulang' : 'Jadwal berulang baru'}
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Jadwal tidak mencatat transaksi otomatis. Setiap kejadian perlu kamu konfirmasi.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form jadwal berulang"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isSaving}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Dompet</Text>
              <View className="flex-row flex-wrap gap-2">
                {availableWallets.map((wallet) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: walletId === wallet.id }}
                    className={`rounded-full border px-3 py-2 ${
                      walletId === wallet.id
                        ? 'border-primary bg-secondary'
                        : 'border-border bg-card'
                    }`}
                    key={wallet.id}
                    onPress={() => setWalletId(wallet.id)}>
                    <Text className="text-sm text-foreground">
                      {wallet.name}{wallet.isArchived ? ' · Diarsipkan' : ''}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Jenis transaksi</Text>
              <View className="flex-row gap-2">
                {([
                  { value: 'expense', label: 'Pengeluaran' },
                  { value: 'income', label: 'Pemasukan' },
                ] as const).map((option) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: type === option.value }}
                    className={`flex-1 items-center rounded-lg border px-3 py-3 ${
                      type === option.value
                        ? 'border-primary bg-secondary'
                        : 'border-border bg-card'
                    }`}
                    key={option.value}
                    onPress={() => changeType(option.value)}>
                    <Text className="text-sm font-medium text-foreground">{option.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Nominal (IDR)</Text>
              <TextInput
                accessibilityLabel="Nominal transaksi berulang"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                keyboardType="number-pad"
                maxLength={12}
                onChangeText={setAmount}
                placeholder="Contoh: 500000"
                placeholderTextColor="#8a8a8a"
                value={amount}
              />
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
                {availableCategories.map((category) => (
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
              <Text className="text-sm font-medium text-foreground">Catatan (opsional)</Text>
              <TextInput
                accessibilityLabel="Catatan transaksi berulang"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={500}
                onChangeText={setDescription}
                placeholder="Contoh: Langganan internet"
                placeholderTextColor="#8a8a8a"
                value={description}
              />
            </View>

            {schedule ? (
              <View className="gap-2 rounded-xl border border-border bg-card px-3 py-3">
                <Text className="text-sm font-medium text-foreground">Aturan jadwal</Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  {FREQUENCIES.find((item) => item.value === schedule.frequency)?.label} mulai{' '}
                  {formatDateKey(schedule.startDate)}
                  {schedule.endDate ? ` sampai ${formatDateKey(schedule.endDate)}` : ' tanpa batas akhir'}
                </Text>
                <Text className="text-xs leading-5 text-muted-foreground">
                  Frekuensi dan tanggal jadwal tidak dapat diubah setelah dibuat. Hapus lalu buat
                  jadwal baru jika perlu mengubahnya.
                </Text>
              </View>
            ) : (
              <>
                <View className="gap-2">
                  <Text className="text-sm font-medium text-foreground">Frekuensi</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {FREQUENCIES.map((option) => (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: frequency === option.value }}
                        className={`rounded-full border px-3 py-2 ${
                          frequency === option.value
                            ? 'border-primary bg-secondary'
                            : 'border-border bg-card'
                        }`}
                        key={option.value}
                        onPress={() => setFrequency(option.value)}>
                        <Text className="text-sm text-foreground">{option.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View className="flex-row gap-3">
                  <View className="min-w-0 flex-1 gap-2">
                    <Text className="text-sm font-medium text-foreground">Tanggal mulai</Text>
                    <TextInput
                      accessibilityLabel="Tanggal mulai transaksi berulang"
                      autoCapitalize="none"
                      className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                      maxLength={10}
                      onChangeText={setStartDate}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor="#8a8a8a"
                      value={startDate}
                    />
                  </View>
                  <View className="min-w-0 flex-1 gap-2">
                    <Text className="text-sm font-medium text-foreground">
                      Tanggal akhir
                    </Text>
                    <TextInput
                      accessibilityLabel="Tanggal akhir transaksi berulang"
                      autoCapitalize="none"
                      className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                      maxLength={10}
                      onChangeText={setEndDate}
                      placeholder="Opsional"
                      placeholderTextColor="#8a8a8a"
                      value={endDate}
                    />
                  </View>
                </View>

                <Text className="text-xs leading-5 text-muted-foreground">
                  Jadwal bulanan/tahunan yang jatuh pada tanggal yang tidak tersedia akan berjalan
                  pada hari terakhir bulan itu. Jadwal terlewat tetap menunggu sampai kamu catat
                  atau lewati satu per satu.
                </Text>
              </>
            )}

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
                      {schedule ? 'Simpan perubahan' : 'Simpan jadwal'}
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
