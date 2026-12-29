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
import { toLocalNoonIsoDate } from '@/features/finance/format';
import type {
  FinanceCategory,
  FinanceTransaction,
  FinanceWallet,
  TransactionDraft,
  TransactionType,
} from '@/features/finance/types';

import { Text } from '@/components/ui/text';
type TransactionFormProps = {
  categories: FinanceCategory[];
  wallets: FinanceWallet[];
  defaultWalletId: string;
  initialType?: TransactionType;
  initialDraft?: TransactionDraft;
  transaction?: FinanceTransaction;
  onClose: () => void;
  onSave: (draft: TransactionDraft, transactionId?: string) => Promise<void>;
};

function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toDateInput(value?: string) {
  if (!value) {
    return getTodayDate();
  }
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Transaksi gagal disimpan. Coba lagi.';
}

export function TransactionForm({
  categories,
  wallets,
  defaultWalletId,
  initialType = 'expense',
  initialDraft,
  transaction,
  onClose,
  onSave,
}: TransactionFormProps) {
  const [walletId, setWalletId] = useState(
    transaction?.walletId ?? initialDraft?.walletId ?? defaultWalletId
  );
  const [type, setType] = useState<TransactionType>(
    transaction?.type ?? initialDraft?.type ?? initialType
  );
  const [amount, setAmount] = useState(
    transaction ? String(transaction.amount) : initialDraft ? String(initialDraft.amount) : ''
  );
  const [categoryId, setCategoryId] = useState<string | null>(
    transaction?.categoryId ?? initialDraft?.categoryId ?? null
  );
  const [description, setDescription] = useState(
    transaction?.description ?? initialDraft?.description ?? ''
  );
  const [date, setDate] = useState(
    toDateInput(transaction?.occurredAt ?? initialDraft?.occurredAt)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availableCategories = categories.filter((category) => category.type === type);
  const availableWallets = wallets.filter(
    (wallet) => !wallet.isArchived || wallet.id === transaction?.walletId
  );

  function changeType(nextType: TransactionType) {
    setType(nextType);
    setCategoryId(null);
    setError(null);
  }

  async function submit() {
    const amountText = amount.trim();
    const normalizedDate = toLocalNoonIsoDate(date.trim());

    if (!/^\d+$/.test(amountText)) {
      setError('Masukkan jumlah dalam angka bulat, tanpa titik atau koma.');
      return;
    }

    const parsedAmount = Number(amountText);
    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0 || parsedAmount > 999_999_999_999) {
      setError('Jumlah harus lebih dari nol dan tidak melebihi Rp999.999.999.999.');
      return;
    }
    if (!normalizedDate) {
      setError('Tanggal tidak valid. Gunakan format YYYY-MM-DD.');
      return;
    }
    if (description.trim().length > 500) {
      setError('Catatan maksimal 500 karakter.');
      return;
    }
    if (categoryId && !availableCategories.some((category) => category.id === categoryId)) {
      setError('Kategori tidak sesuai dengan jenis transaksi.');
      return;
    }
    if (!availableWallets.some((wallet) => wallet.id === walletId)) {
      setError('Pilih dompet yang masih aktif.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSave(
        {
          walletId,
          type,
          amount: parsedAmount,
          categoryId,
          description: description.trim() || null,
          occurredAt: normalizedDate,
        },
        transaction?.id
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
                  {transaction ? 'Edit transaksi' : 'Transaksi baru'}
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Catat pemasukan atau pengeluaran dalam IDR.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isSaving}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            <View className="flex-row gap-3">
              <Button
                accessibilityLabel="Jenis pemasukan"
                className="h-12 flex-1"
                onPress={() => changeType('income')}
                variant={type === 'income' ? 'default' : 'outline'}>
                <Text className={type === 'income' ? 'text-primary-foreground' : 'text-foreground'}>
                  Pemasukan
                </Text>
              </Button>
              <Button
                accessibilityLabel="Jenis pengeluaran"
                className="h-12 flex-1"
                onPress={() => changeType('expense')}
                variant={type === 'expense' ? 'default' : 'outline'}>
                <Text className={type === 'expense' ? 'text-primary-foreground' : 'text-foreground'}>
                  Pengeluaran
                </Text>
              </Button>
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
              <Text className="text-sm font-medium text-foreground">Jumlah (IDR)</Text>
              <TextInput
                accessibilityLabel="Jumlah transaksi dalam rupiah"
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
              <Text className="text-sm font-medium text-foreground">Kategori (opsional)</Text>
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
              <Text className="text-sm font-medium text-foreground">Tanggal</Text>
              <TextInput
                accessibilityLabel="Tanggal transaksi"
                autoCapitalize="none"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={10}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#8a8a8a"
                value={date}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Catatan (opsional)</Text>
              <TextInput
                accessibilityLabel="Catatan transaksi"
                className="min-h-24 rounded-xl border border-border bg-card px-3 py-3 text-base text-foreground"
                maxLength={500}
                multiline
                onChangeText={setDescription}
                placeholder="Contoh: Belanja kebutuhan rumah"
                placeholderTextColor="#8a8a8a"
                textAlignVertical="top"
                value={description}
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
                      {transaction ? 'Simpan perubahan' : 'Simpan transaksi'}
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
