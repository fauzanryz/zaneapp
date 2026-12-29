import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { importAccountData, type ImportSummary } from '@/features/account/account-import-service';

import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
type ImportDataFormProps = {
  onClose: () => void;
};

function summaryLines(summary: ImportSummary) {
  return Object.entries(summary.counts).map(([table, count]) => `${table}: ${count} baris`);
}

export function ImportDataForm({ onClose }: ImportDataFormProps) {
  const [raw, setRaw] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  async function submit() {
    setError(null);
    setSummary(null);
    if (raw.trim().length === 0) {
      setError('Tempel isi file JSON ekspor ZaneApp terlebih dahulu.');
      return;
    }
    setIsImporting(true);
    try {
      const result = await importAccountData(raw);
      setSummary(result);
      if (result.errors.length > 0) {
        setError('Sebagian data gagal diimpor: ' + result.errors.join(' · '));
      }
    } catch (importError) {
      setError(
        importError instanceof Error ? importError.message : 'Data gagal diimpor. Coba lagi.'
      );
    } finally {
      setIsImporting(false);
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
                  Impor data
                </Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Tempel isi file JSON hasil Ekspor data. Data ditambahkan ke akun ini, bukan
                  ditimpa.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Tutup form impor"
                accessibilityRole="button"
                className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
                disabled={isImporting}
                onPress={onClose}>
                <Text className="text-sm text-foreground">Tutup</Text>
              </Pressable>
            </View>

            <Text className="text-xs leading-5 text-muted-foreground">
              Yang diimpor: dompet, kategori, transaksi, transfer, target tabungan, utang, catatan,
              tugas, agenda, kebiasaan beserta catatannya, dan pengaturan salat. Yang dilewati:
              anggaran, transaksi berulang, dan riwayat Asisten AI.
            </Text>

            <View className="gap-2">
              <Text className="text-[13px] font-medium text-foreground">Isi JSON ekspor</Text>
              <TextField
                accessibilityLabel="Isi JSON ekspor"
                autoCapitalize="none"
                autoCorrect={false}
                style={{ minHeight: 208 }}
                editable={!isImporting}
                multiline
                onChangeText={setRaw}
                placeholder='{"app":"ZaneApp","formatVersion":1,"tables":{...}}'
                placeholderTextColor="#94A3B8"
                textAlignVertical="top"
                value={raw}
              />
            </View>

            {error ? <Notice message={error} tone="error" /> : null}
            {summary ? (
              <View className="gap-1">
                <Text className="text-[13px] font-medium text-foreground">Selesai diimpor</Text>
                {summaryLines(summary).length === 0 ? (
                  <Text className="text-sm text-muted-foreground">Tidak ada baris baru.</Text>
                ) : (
                  summaryLines(summary).map((line) => (
                    <Text className="text-xs text-muted-foreground" key={line}>
                      {line}
                    </Text>
                  ))
                )}
                {summary.skipped.length > 0 ? (
                  <Text className="text-xs text-muted-foreground">
                    Dilewati: {summary.skipped.join(', ')}
                  </Text>
                ) : null}
              </View>
            ) : null}

            
          </ScrollView>
          <View className="border-t border-border bg-background px-5 pb-3 pt-3">
            <View className="mx-auto w-full max-w-[680px]">
    <Button
                  className="h-12"
                  disabled={isImporting}
                  onPress={() => void submit()}>
                  {isImporting ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text className="text-primary-foreground">Impor sekarang</Text>
                  )}
                </Button>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
