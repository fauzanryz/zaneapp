import { useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';

import { WalletForm } from '@/components/finance/wallet-form';
import { Card } from '@/components/ui/card';
import { IconButton } from '@/components/ui/icon-button';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { formatIDR } from '@/features/finance/format';
import {
  deleteEmptyFinanceWallet,
  saveFinanceWallet,
  setFinanceWalletArchived,
} from '@/features/finance/finance-service';
import type { FinanceWallet, FinanceWalletDraft } from '@/features/finance/types';

import { Text } from '@/components/ui/text';
type WalletSectionProps = {
  wallets: FinanceWallet[];
  balances: Record<string, number>;
  selectedWalletId: string;
  onSelectWallet: (walletId: string) => void;
  onChanged: (message: string) => void;
};

const tabular = { fontVariant: ['tabular-nums'] } as const;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Dompet gagal diperbarui. Coba lagi.';
}

export function WalletSection({
  wallets,
  balances,
  selectedWalletId,
  onSelectWallet,
  onChanged,
}: WalletSectionProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<FinanceWallet>();
  const [busyWalletId, setBusyWalletId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveWallet(draft: FinanceWalletDraft, walletId?: string) {
    await saveFinanceWallet(draft, walletId);
    setIsFormOpen(false);
    setEditingWallet(undefined);
    onChanged(walletId ? 'Dompet berhasil diperbarui.' : 'Dompet baru berhasil dibuat.');
  }

  async function changeArchiveState(wallet: FinanceWallet, isArchived: boolean) {
    setBusyWalletId(wallet.id);
    setError(null);
    try {
      await setFinanceWalletArchived(wallet.id, isArchived);
      onChanged(isArchived ? 'Dompet diarsipkan.' : 'Dompet dipulihkan.');
    } catch (actionError) {
      setError(getErrorMessage(actionError));
    } finally {
      setBusyWalletId(null);
    }
  }

  async function deleteWallet(wallet: FinanceWallet) {
    setBusyWalletId(wallet.id);
    setError(null);
    try {
      await deleteEmptyFinanceWallet(wallet.id);
      onChanged('Dompet kosong berhasil dihapus.');
    } catch (actionError) {
      setError(getErrorMessage(actionError));
    } finally {
      setBusyWalletId(null);
    }
  }

  function confirmArchive(wallet: FinanceWallet, isArchived: boolean) {
    const message = isArchived
      ? 'Riwayat dan saldo dompet tetap disimpan. Dompet ini tidak bisa dipakai untuk transaksi baru.'
      : 'Dompet akan kembali tersedia untuk transaksi baru.';
    const action = () => void changeArchiveState(wallet, isArchived);

    if (Platform.OS === 'web') {
      if (globalThis.confirm(`${isArchived ? 'Arsipkan' : 'Pulihkan'} dompet "${wallet.name}"?\n\n${message}`)) {
        action();
      }
      return;
    }
    Alert.alert(
      isArchived ? 'Arsipkan dompet?' : 'Pulihkan dompet?',
      message,
      [
        { text: 'Batal', style: 'cancel' },
        { text: isArchived ? 'Arsipkan' : 'Pulihkan', onPress: action },
      ]
    );
  }

  function confirmDelete(wallet: FinanceWallet) {
    const message = 'Dompet hanya bisa dihapus jika saldo awal nol dan belum memiliki transaksi, transfer, atau jadwal.';
    const action = () => void deleteWallet(wallet);

    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Hapus dompet "${wallet.name}"?\n\n${message}`)) {
        action();
      }
      return;
    }
    Alert.alert('Hapus dompet kosong?', message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: action },
    ]);
  }

  return (
    <View className="gap-3">
      <SectionHeader
        description="Saldo total mencakup dompet aktif dan yang diarsipkan."
        right={
          <IconButton
            label="Tambah dompet"
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            onPress={() => {
              setEditingWallet(undefined);
              setIsFormOpen(true);
            }}
            variant="solid"
          />
        }
        title="Dompet"
      />

      {error ? <Notice message={error} tone="error" /> : null}

      <Card className="gap-0 overflow-hidden px-0 py-0">
        {wallets.map((wallet, index) => {
          const isBusy = busyWalletId === wallet.id;
          const isSelected = selectedWalletId === wallet.id;
          const statusLabel = wallet.isArchived ? 'Diarsipkan' : isSelected ? 'Dipilih' : 'Aktif';
          return (
            <View
              className={`gap-1 py-3 pl-4 pr-2 ${index > 0 ? 'border-t border-border' : ''}`}
              key={wallet.id}>
              <View className="flex-row items-center gap-3">
                <Pressable
                  accessibilityLabel={`Pilih dompet ${wallet.name}`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected, disabled: wallet.isArchived || isBusy }}
                  disabled={isBusy || wallet.isArchived || isSelected}
                  hitSlop={6}
                  onPress={() => onSelectWallet(wallet.id)}>
                  <SymbolView
                    name={
                      isSelected
                        ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
                        : { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' }
                    }
                    size={22}
                    tintColor={isSelected ? '#0F2F52' : wallet.isArchived ? '#E2E5E9' : '#1F2933'}
                  />
                </Pressable>
                <View className="min-w-0 flex-1 gap-0.5">
                  <Text
                    className={`text-[15px] font-medium ${
                      wallet.isArchived ? 'text-muted-foreground' : 'text-foreground'
                    }`}
                    numberOfLines={1}>
                    {wallet.name}
                  </Text>
                  <Text className="text-xs text-muted-foreground">
                    {statusLabel} · {wallet.currency}
                  </Text>
                </View>
                <Text
                  className={`text-[15px] font-semibold ${
                    wallet.isArchived ? 'text-muted-foreground' : 'text-foreground'
                  }`}
                  style={tabular}>
                  {formatIDR(balances[wallet.id] ?? wallet.openingBalance)}
                </Text>
              </View>
              <View className="flex-row justify-end">
                <IconButton
                  disabled={isBusy}
                  label={`Edit dompet ${wallet.name}`}
                  name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                  onPress={() => {
                    setEditingWallet(wallet);
                    setIsFormOpen(true);
                  }}
                  tone="muted"
                />
                <IconButton
                  disabled={isBusy}
                  label={`${wallet.isArchived ? 'Pulihkan' : 'Arsipkan'} dompet ${wallet.name}`}
                  name={
                    wallet.isArchived
                      ? { ios: 'arrow.uturn.backward', android: 'restore', web: 'restore' }
                      : { ios: 'archivebox', android: 'archive', web: 'archive' }
                  }
                  onPress={() => confirmArchive(wallet, !wallet.isArchived)}
                  tone="muted"
                />
                <IconButton
                  disabled={isBusy}
                  label={`Hapus dompet ${wallet.name}`}
                  name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                  onPress={() => confirmDelete(wallet)}
                  tone="destructive"
                />
              </View>
            </View>
          );
        })}
      </Card>

      {isFormOpen ? (
        <WalletForm
          onClose={() => {
            setIsFormOpen(false);
            setEditingWallet(undefined);
          }}
          onSave={saveWallet}
          wallet={editingWallet}
        />
      ) : null}
    </View>
  );
}
