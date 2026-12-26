import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Share, Text, View } from 'react-native';

import { DeleteAccountForm } from '@/components/profile/delete-account-form';
import { ImportDataForm } from '@/components/profile/import-data-form';
import { NotificationPreferencesCard } from '@/components/profile/notification-preferences-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { Screen } from '@/components/screen';
import { useAuth } from '@/contexts/use-auth';
import { AI_DAILY_LIMIT, loadAiDailyUsage } from '@/features/assistant/assistant-service';
import { exportFileName } from '@/features/account/account-export';
import { exportAccountData } from '@/features/account/account-service';

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Permintaan gagal diproses. Coba lagi.';
}

export default function ProfileScreen() {
  const { error, isBusy, session, signOut } = useAuth();
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountNotice, setAccountNotice] = useState<string | null>(null);
  const [aiUsage, setAiUsage] = useState<number | null>(null);
  const [aiUsageError, setAiUsageError] = useState<string | null>(null);
  const [isUsageLoading, setIsUsageLoading] = useState(true);
  const metadataName = session?.user.user_metadata.full_name;
  const email = session?.user.email ?? 'Akun Google';
  const displayName = typeof metadataName === 'string' && metadataName ? metadataName : email;
  const initial = displayName.trim().charAt(0).toUpperCase() || '?';

  useEffect(() => {
    let isMounted = true;
    void loadAiDailyUsage()
      .then((used) => {
        if (isMounted) {
          setAiUsage(used);
          setAiUsageError(null);
        }
      })
      .catch((usageError: unknown) => {
        if (isMounted) {
          setAiUsageError(getErrorMessage(usageError));
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsUsageLoading(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  async function handleExport() {
    setIsExporting(true);
    setAccountError(null);
    setAccountNotice(null);
    try {
      const exported = await exportAccountData();
      const json = JSON.stringify(exported, null, 2);
      const fileName = exportFileName(exported.exportedAt);
      if (Platform.OS === 'web') {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
      } else {
        await Share.share({ message: json, title: fileName });
      }
      setAccountNotice(`Data diekspor sebagai ${fileName}.`);
    } catch (exportError) {
      setAccountError(getErrorMessage(exportError));
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <Screen title="Profil" contentClassName="gap-8">
      <Card variant="default" className="gap-4 px-5 py-6">
        <View className="flex-row items-center gap-4">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-secondary">
            <Text className="text-xl font-semibold text-foreground">{initial}</Text>
          </View>
          <View className="flex-1 gap-1">
            <Text className="text-lg font-semibold text-foreground" numberOfLines={1}>
              {displayName}
            </Text>
            <Text className="text-sm text-muted-foreground" numberOfLines={1}>
              {email}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center gap-2">
          <Badge label="Akun Google" tone="outline" />
          <Badge label="Data pribadi" tone="subtle" />
        </View>
      </Card>

      <View className="gap-6">
        <Card variant="subtle" className="gap-0 overflow-hidden p-0">
          <SectionHeader title="Akun" className="px-4 py-4" />
          <View className="flex-row items-center justify-between gap-3 px-5 py-4">
            <Text className="text-sm text-muted-foreground">Email</Text>
            <Text className="flex-1 text-right text-sm font-medium text-foreground" numberOfLines={1}>
              {email}
            </Text>
          </View>
          <View className="flex-row items-center justify-between gap-3 border-t border-border px-5 py-4">
            <Text className="text-sm text-muted-foreground">Metode masuk</Text>
            <Text className="text-sm font-medium text-foreground">Google</Text>
          </View>
          <View className="gap-3 border-t border-border px-5 py-4">
            {error ? <Notice message={error} tone="error" /> : null}
            <Button disabled={isBusy} onPress={() => void signOut()} variant="destructive">
              <Text className="text-destructive-foreground">
                {isBusy ? 'Keluar...' : 'Keluar dari akun'}
              </Text>
            </Button>
          </View>
        </Card>

        <Card variant="subtle" className="gap-0 overflow-hidden p-0">
          <SectionHeader title="Data & akun" className="px-4 py-4" />
          <View className="gap-3 px-5 py-4">
            <Text className="text-sm leading-5 text-muted-foreground">
              Ekspor berisi semua data milikmu dalam satu file JSON. Token push perangkat dan
              catatan kuota AI internal tidak ikut diekspor.
            </Text>
            {accountError ? <Notice message={accountError} tone="error" /> : null}
            {accountNotice ? <Notice message={accountNotice} /> : null}
            <Button
              disabled={isExporting}
              onPress={() => void handleExport()}
              variant="outline">
              <Text className="text-foreground">
                {isExporting ? 'Menyiapkan ekspor...' : 'Ekspor data (JSON)'}
              </Text>
            </Button>
            <Button onPress={() => setIsImportOpen(true)} variant="outline">
              <Text className="text-foreground">Impor data (JSON)</Text>
            </Button>
          </View>
          <View className="gap-3 border-t border-border px-5 py-4">
            <Text className="text-sm leading-5 text-muted-foreground">
              Menghapus akun membuang seluruh data ZaneApp secara permanen. Akun Google tetap ada.
            </Text>
            <Button onPress={() => setIsDeleteOpen(true)} variant="destructive">
              <Text className="text-destructive-foreground">Hapus akun</Text>
            </Button>
          </View>
        </Card>

        <NotificationPreferencesCard />

        <Card variant="subtle" className="gap-0 overflow-hidden p-0">
          <SectionHeader title="Asisten AI" className="px-4 py-4" />
          <View className="gap-2 px-5 py-4">
            {isUsageLoading ? (
              <View className="flex-row items-center gap-2">
                <ActivityIndicator />
                <Text className="text-sm text-muted-foreground">Memuat pemakaian...</Text>
              </View>
            ) : aiUsageError ? (
              <Text className="text-sm leading-5 text-destructive">{aiUsageError}</Text>
            ) : (
              <>
                <Text className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
                  {aiUsage ?? 0} / {AI_DAILY_LIMIT}
                </Text>
                <Text className="text-xs leading-5 text-muted-foreground">
                  Pesan AI terpakai hari ini. Kuota direset pukul 00.00 WIB; pesan yang terkirim
                  tetap dihitung meski Gemini gagal.
                </Text>
              </>
            )}
          </View>
        </Card>

      </View>

      {isImportOpen ? <ImportDataForm onClose={() => setIsImportOpen(false)} /> : null}

      {isDeleteOpen ? (
        <DeleteAccountForm
          email={email}
          onClose={() => setIsDeleteOpen(false)}
          onDeleted={async () => {
            setIsDeleteOpen(false);
            await signOut().catch(() => undefined);
          }}
        />
      ) : null}
    </Screen>
  );
}
