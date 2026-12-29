import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Share, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';

import { DeleteAccountForm } from '@/components/profile/delete-account-form';
import { ImportDataForm } from '@/components/profile/import-data-form';
import { NotificationPreferencesCard } from '@/components/profile/notification-preferences-card';
import { ListCard, ListRow } from '@/components/list-card';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/screen';
import { useAuth } from '@/contexts/use-auth';
import { AI_DAILY_LIMIT, loadAiDailyUsage } from '@/features/assistant/assistant-service';
import { exportFileName } from '@/features/account/account-export';
import { exportAccountData } from '@/features/account/account-service';

import { Text } from '@/components/ui/text';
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
    <Screen contentClassName="gap-6" title="Profil">
      <Card variant="subtle" className="px-4 py-4">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-secondary">
            <Text className="text-lg font-semibold text-foreground">{initial}</Text>
          </View>
          <View className="min-w-0 flex-1 gap-0.5">
            <Text className="text-[17px] font-semibold text-foreground" numberOfLines={1}>
              {displayName}
            </Text>
            <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
              {email}
            </Text>
          </View>
        </View>
      </Card>

      <View className="gap-2">
        <Text className="px-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
          Akun
        </Text>
        <ListCard>
          <ListRow
            divider={false}
            right={
              <Text className="max-w-[55%] text-[13px] text-muted-foreground" numberOfLines={1}>
                {email}
              </Text>
            }
            subtitle="Email"
            title="Google"
          />
          <ListRow
            divider
            leading={
              <SymbolView
                name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }}
                size={18}
                tintColor="#B91C1C"
              />
            }
            onPress={() => void signOut()}
            title={isBusy ? 'Keluar...' : 'Keluar dari akun'}
          />
        </ListCard>
        {error ? <Notice message={error} tone="error" /> : null}
      </View>

      <View className="gap-2">
        <Text className="px-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
          Data & akun
        </Text>
        <ListCard>
          <ListRow
            divider={false}
            leading={
              <SymbolView
                name={{ ios: 'square.and.arrow.up', android: 'upload', web: 'upload' }}
                size={18}
                tintColor="#0F172A"
              />
            }
            onPress={() => void handleExport()}
            right={
              isExporting ? (
                <ActivityIndicator size="small" color="#233D4D" />
              ) : (
                <Text className="text-xs text-muted-foreground">JSON</Text>
              )
            }
            title={isExporting ? 'Menyiapkan ekspor...' : 'Ekspor data'}
          />
          <ListRow
            leading={
              <SymbolView
                name={{ ios: 'square.and.arrow.down', android: 'download', web: 'download' }}
                size={18}
                tintColor="#0F172A"
              />
            }
            onPress={() => setIsImportOpen(true)}
            subtitle="Gabungkan data dari file ekspor sebelumnya"
            title="Impor data"
          />
          <ListRow
            leading={
              <SymbolView
                name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                size={18}
                tintColor="#B91C1C"
              />
            }
            onPress={() => setIsDeleteOpen(true)}
            subtitle="Menghapus akun membuang seluruh data ZaneApp secara permanen"
            title="Hapus akun"
          />
        </ListCard>
        {accountError ? <Notice message={accountError} tone="error" /> : null}
        {accountNotice ? <Notice message={accountNotice} /> : null}
      </View>

      <NotificationPreferencesCard />

      <View className="gap-2">
        <Text className="px-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
          Asisten AI
        </Text>
        <ListCard>
          <ListRow
            divider={false}
            leading={
              <SymbolView
                name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                size={18}
                tintColor="#0F172A"
              />
            }
            right={
              isUsageLoading ? (
                <ActivityIndicator size="small" color="#233D4D" />
              ) : aiUsageError ? (
                <Text className="text-xs text-destructive">Gagal dimuat</Text>
              ) : (
                <Text className="text-[15px] font-semibold text-foreground">
                  {aiUsage ?? 0} / {AI_DAILY_LIMIT}
                </Text>
              )
            }
            subtitle="Reset 00.00 WIB · pesan gagal tetap terhitung"
            title="Pemakaian hari ini"
          />
        </ListCard>
        {aiUsageError ? <Notice message={aiUsageError} tone="error" /> : null}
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
