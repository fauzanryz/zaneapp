import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { deleteAccount } from '@/features/account/account-service';

import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
type DeleteAccountFormProps = {
  email: string;
  onClose: () => void;
  onDeleted: () => Promise<void> | void;
};

export function DeleteAccountForm({ email, onClose, onDeleted }: DeleteAccountFormProps) {
  const [confirmEmail, setConfirmEmail] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const trimmed = confirmEmail.trim();
    if (trimmed.toLowerCase() !== email.trim().toLowerCase()) {
      setError('Email tidak cocok. Ketik persis seperti email akunmu.');
      return;
    }

    setIsDeleting(true);
    try {
      await deleteAccount(trimmed);
      await onDeleted();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Akun gagal dihapus. Coba lagi nanti.'
      );
      setIsDeleting(false);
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
                  Hapus akun
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Tindakan ini permanen dan tidak bisa dibatalkan.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form hapus akun"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isDeleting}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            <View className="gap-2">
              <Text className="text-sm leading-5 text-foreground">
                Yang dihapus dari ZaneApp:
              </Text>
              <Text className="text-sm leading-5 text-muted-foreground">
                Semua dompet, transaksi, transfer, kategori, anggaran, target tabungan, catatan
                utang, jadwal berulang, pengaturan salat, tugas, agenda, catatan, kebiasaan, dan
                riwayat Asisten AI. Akun Google-mu tidak ikut terhapus.
              </Text>
              <Text className="text-sm leading-5 text-muted-foreground">
                Ekspor dulu datamu bila masih perlu. Setelah dihapus, data tidak dapat dipulihkan.
              </Text>
            </View>

            <View className="gap-2">
              <Text className="text-[13px] font-medium text-foreground">
                Ketik email akun untuk konfirmasi
              </Text>
              <Text className="text-xs text-muted-foreground">{email}</Text>
              <TextField
                accessibilityLabel="Email konfirmasi hapus akun"
                autoCapitalize="none"
                autoCorrect={false}
                className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
                editable={!isDeleting}
                keyboardType="email-address"
                maxLength={254}
                onChangeText={setConfirmEmail}
                placeholder="email@contoh.com"
                placeholderTextColor="#94A3B8"
                value={confirmEmail}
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
    <Button
                  className="h-12"
                  disabled={isDeleting || confirmEmail.trim().length === 0}
                  onPress={() => void submit()}
                  variant="destructive">
                  {isDeleting ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text className="text-destructive-foreground">Hapus akun permanen</Text>
                  )}
                </Button>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
