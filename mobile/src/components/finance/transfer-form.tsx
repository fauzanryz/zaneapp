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
import * as Crypto from 'expo-crypto';

import { Button } from '@/components/ui/button';
import { toLocalNoonIsoDate } from '@/features/finance/format';
import type { FinanceTransfer, FinanceTransferDraft, FinanceWallet } from '@/features/finance/types';

import { Text } from '@/components/ui/text';
type TransferFormProps = {
  wallets: FinanceWallet[];
  defaultWalletId: string;
  transfer?: FinanceTransfer;
  onClose: () => void;
  onSave: (draft: FinanceTransferDraft, transferId: string, isEditing: boolean) => Promise<void>;
};

function getTodayDate() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
}

function toDateInput(value?: string) {
  if (!value) {
    return getTodayDate();
  }
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Transfer gagal disimpan. Coba lagi.';
}

export function TransferForm({
  wallets,
  defaultWalletId,
  transfer,
  onClose,
  onSave,
}: TransferFormProps) {
  const [fromWalletId, setFromWalletId] = useState(
    transfer?.fromWalletId ?? defaultWalletId
  );
  const [toWalletId, setToWalletId] = useState(
    transfer?.toWalletId ??
      wallets.find((wallet) => !wallet.isArchived && wallet.id !== defaultWalletId)?.id ??
      ''
  );
  const [amount, setAmount] = useState(transfer ? String(transfer.amount) : '');
  const [description, setDescription] = useState(transfer?.description ?? '');
  const [date, setDate] = useState(toDateInput(transfer?.occurredAt));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requestId] = useState(() => Crypto.randomUUID());
  const availableWallets = wallets.filter(
    (wallet) =>
      !wallet.isArchived ||
      wallet.id === transfer?.fromWalletId ||
      wallet.id === transfer?.toWalletId
  );

  async function submit() {
    const amountText = amount.trim();
    const occurredAt = toLocalNoonIsoDate(date.trim());
    if (!/^\d+$/.test(amountText)) {
      setError('Masukkan jumlah transfer dalam angka bulat tanpa titik atau koma.');
      return;
    }
    const parsedAmount = Number(amountText);
    if (
      !Number.isSafeInteger(parsedAmount) ||
      parsedAmount <= 0 ||
      parsedAmount > 999_999_999_999
    ) {
      setError('Jumlah harus lebih dari nol dan tidak melebihi Rp999.999.999.999.');
      return;
    }
    if (!occurredAt) {
      setError('Tanggal tidak valid. Gunakan format YYYY-MM-DD.');
      return;
    }
    if (fromWalletId === toWalletId) {
      setError('Dompet asal dan tujuan harus berbeda.');
      return;
    }
    if (description.trim().length > 500) {
      setError('Catatan transfer maksimal 500 karakter.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSave(
        {
          fromWalletId,
          toWalletId,
          amount: parsedAmount,
          description: description.trim() || null,
          occurredAt,
        },
        transfer?.id ?? requestId,
        transfer !== undefined
      );
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  function renderWalletChoices(
    label: string,
    selectedId: string,
    onSelect: (walletId: string) => void,
    otherId: string
  ) {
    return (
      <View className="gap-2">
        <Text className="text-sm font-medium text-foreground">{label}</Text>
        <View className="flex-row flex-wrap gap-2">
          {availableWallets
            .filter((wallet) => wallet.id !== otherId)
            .map((wallet) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: selectedId === wallet.id }}
                className={`rounded-full border px-3 py-2 ${
                  selectedId === wallet.id
                    ? 'border-primary bg-secondary'
                    : 'border-border bg-card'
                }`}
                key={wallet.id}
                onPress={() => onSelect(wallet.id)}>
                <Text className="text-sm text-foreground">
                  {wallet.name}{wallet.isArchived ? ' · Diarsipkan' : ''}
                </Text>
              </Pressable>
            ))}
        </View>
      </View>
    );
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
                  {transfer ? 'Edit transfer' : 'Transfer antar-dompet'}
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Transfer mengurangi saldo dompet asal dan menambah saldo tujuan; tidak dihitung sebagai pemasukan atau pengeluaran.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form transfer"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isSaving}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            {renderWalletChoices(
              'Dari dompet',
              fromWalletId,
              setFromWalletId,
              toWalletId
            )}
            {renderWalletChoices(
              'Ke dompet',
              toWalletId,
              setToWalletId,
              fromWalletId
            )}

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Jumlah (IDR)</Text>
              <TextInput
                accessibilityLabel="Jumlah transfer"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                keyboardType="number-pad"
                maxLength={12}
                onChangeText={setAmount}
                placeholder="Contoh: 100000"
                placeholderTextColor="#8a8a8a"
                value={amount}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Tanggal</Text>
              <TextInput
                accessibilityLabel="Tanggal transfer"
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
                accessibilityLabel="Catatan transfer"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                maxLength={500}
                onChangeText={setDescription}
                placeholder="Contoh: Pindah dana ke tabungan"
                placeholderTextColor="#8a8a8a"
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
                      {transfer ? 'Simpan perubahan' : 'Simpan transfer'}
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
