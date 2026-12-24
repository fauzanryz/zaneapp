import { useState } from 'react';
import { Alert, Platform, Text, View } from 'react-native';

import { WalletForm } from '@/components/finance/wallet-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { formatIDR } from '@/features/finance/format';
import {
  deleteEmptyFinanceWallet,
  saveFinanceWallet,
  setFinanceWalletArchived,
} from '@/features/finance/finance-service';
import type { FinanceWallet, FinanceWalletDraft } from '@/features/finance/types';

type WalletSectionProps = {
  wallets: FinanceWallet[];
  balances: Record<string, number>;
  selectedWalletId: string;
  onSelectWallet: (walletId: string) => void;
  onChanged: (message: string) => void;
};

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
          <Button
            accessibilityLabel="Tambah dompet"
            onPress={() => {
              setEditingWallet(undefined);
              setIsFormOpen(true);
            }}
            size="sm">
            <Text className="text-primary-foreground">Tambah</Text>
          </Button>
        }
        title="Dompet"
      />

      {error ? <Notice message={error} tone="error" /> : null}

      {wallets.map((wallet) => {
        const isBusy = busyWalletId === wallet.id;
        const isSelected = selectedWalletId === wallet.id;
        return (
          <Card className={`gap-3 px-4 py-4 ${isSelected ? 'border-primary/60' : ''}`} key={wallet.id}>
            <CardHeader className="gap-1.5 px-0">
              <View className="flex-row items-center gap-2">
                <Badge
                  label={wallet.isArchived ? 'Diarsipkan' : isSelected ? 'Dipilih' : 'Aktif'}
                  tone={isSelected ? 'solid' : 'outline'}
                />
                <Text className="text-[11px] text-muted-foreground">{wallet.currency}</Text>
              </View>
              <CardTitle className="text-lg">{wallet.name}</CardTitle>
              <Text
                className="text-2xl font-semibold tracking-tight text-foreground"
                style={{ fontVariant: ['tabular-nums'] }}>
                {formatIDR(balances[wallet.id] ?? wallet.openingBalance)}
              </Text>
            </CardHeader>
            <View className="flex-row flex-wrap justify-end gap-2">
              {!wallet.isArchived ? (
                <Button
                  disabled={isBusy || isSelected}
                  onPress={() => onSelectWallet(wallet.id)}
                  size="sm"
                  variant="outline">
                  <Text className="text-foreground">{isSelected ? 'Dipilih' : 'Pilih'}</Text>
                </Button>
              ) : null}
              <Button
                disabled={isBusy}
                onPress={() => {
                  setEditingWallet(wallet);
                  setIsFormOpen(true);
                }}
                size="sm"
                variant="outline">
                <Text className="text-foreground">Edit</Text>
              </Button>
              <Button
                disabled={isBusy}
                onPress={() => confirmArchive(wallet, !wallet.isArchived)}
                size="sm"
                variant="ghost">
                <Text className="text-foreground">
                  {wallet.isArchived ? 'Pulihkan' : 'Arsipkan'}
                </Text>
              </Button>
              <Button
                disabled={isBusy}
                onPress={() => confirmDelete(wallet)}
                size="sm"
                variant="ghost">
                <Text className="text-destructive">Hapus jika kosong</Text>
              </Button>
            </View>
          </Card>
        );
      })}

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
