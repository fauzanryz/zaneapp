import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';

import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
type OpeningBalanceFormProps = {
  currentAmount: number;
  onClose: () => void;
  onSave: (amount: number) => Promise<void>;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Saldo awal gagal disimpan. Coba lagi.';
}

export function OpeningBalanceForm({ currentAmount, onClose, onSave }: OpeningBalanceFormProps) {
  const [amount, setAmount] = useState(String(currentAmount));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const value = amount.trim();
    if (!/^\d+$/.test(value)) {
      setError('Masukkan saldo awal dalam angka bulat, tanpa titik atau koma.');
      return;
    }

    const parsedAmount = Number(value);
    if (!Number.isSafeInteger(parsedAmount) || parsedAmount > 999_999_999_999) {
      setError('Saldo awal tidak boleh melebihi Rp999.999.999.999.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSave(parsedAmount);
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
                <Text className="text-[20px] font-semibold tracking-tight text-foreground">Saldo awal</Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Saldo awal ditambah pemasukan lalu dikurangi pengeluaran untuk menghitung saldo kini.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form saldo awal"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isSaving}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            <View className="gap-2">
              <Text className="text-[13px] font-medium text-foreground">Jumlah (IDR)</Text>
              <TextField
                accessibilityLabel="Saldo awal dalam rupiah"
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                keyboardType="number-pad"
                maxLength={12}
                onChangeText={setAmount}
                placeholder="Contoh: 500000"
                placeholderTextColor="#94A3B8"
                value={amount}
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
                    <Text className="text-primary-foreground">Simpan saldo awal</Text>
                  )}
                </Button>
              </View>
            </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
