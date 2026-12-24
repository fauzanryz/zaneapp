import { useState } from 'react';
import { Alert, Platform, Text, View } from 'react-native';

import { TransferForm } from '@/components/finance/transfer-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { formatFinanceDate, formatIDR } from '@/features/finance/format';
import {
  deleteFinanceTransfer,
  saveFinanceTransfer,
} from '@/features/finance/finance-service';
import type {
  FinanceTransfer,
  FinanceTransferDraft,
  FinanceWallet,
} from '@/features/finance/types';

type TransferSectionProps = {
  wallets: FinanceWallet[];
  transfers: FinanceTransfer[];
  defaultWalletId: string;
  onChanged: (message: string) => void;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Transfer gagal diperbarui. Coba lagi.';
}

export function TransferSection({
  wallets,
  transfers,
  defaultWalletId,
  onChanged,
}: TransferSectionProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTransfer, setEditingTransfer] = useState<FinanceTransfer>();
  const [busyTransferId, setBusyTransferId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveTransfer(
    draft: FinanceTransferDraft,
    transferId: string,
    isEditing: boolean
  ) {
    await saveFinanceTransfer(draft, transferId, isEditing);
    setIsFormOpen(false);
    setEditingTransfer(undefined);
    onChanged(isEditing ? 'Transfer berhasil diperbarui.' : 'Transfer berhasil dicatat.');
  }

  async function removeTransfer(transfer: FinanceTransfer) {
    setBusyTransferId(transfer.id);
    setError(null);
    try {
      await deleteFinanceTransfer(transfer.id);
      onChanged('Transfer berhasil dihapus dan saldo dompet dihitung ulang.');
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setBusyTransferId(null);
    }
  }

  function confirmDelete(transfer: FinanceTransfer) {
    const message = 'Transfer akan dihapus permanen. Saldo kedua dompet akan dihitung ulang.';
    const action = () => void removeTransfer(transfer);
    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Hapus transfer ${formatIDR(transfer.amount)}?\n\n${message}`)) {
        action();
      }
      return;
    }
    Alert.alert('Hapus transfer?', message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: action },
    ]);
  }

  const walletNames = new Map(wallets.map((wallet) => [wallet.id, wallet.name]));

  return (
    <View className="gap-3">
      <SectionHeader
        description="Mutasi antar-dompet tidak menambah pemasukan atau pengeluaran."
        right={
          <Button
            accessibilityLabel="Tambah transfer antar-dompet"
            disabled={wallets.filter((wallet) => !wallet.isArchived).length < 2}
            onPress={() => {
              setEditingTransfer(undefined);
              setIsFormOpen(true);
            }}
            size="sm">
            <Text className="text-primary-foreground">Tambah</Text>
          </Button>
        }
        title="Transfer"
      />

      {wallets.filter((wallet) => !wallet.isArchived).length < 2 ? (
        <Text className="text-xs leading-5 text-muted-foreground">
          Buat minimal dua dompet aktif untuk mencatat transfer.
        </Text>
      ) : null}
      {error ? <Notice message={error} tone="error" /> : null}

      {transfers.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Belum ada transfer</CardTitle>
            <CardDescription>
              Transfer akan mengurangi saldo asal dan menambah saldo tujuan tanpa mengubah laporan pemasukan/pengeluaran.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        transfers.map((transfer) => {
          const isBusy = busyTransferId === transfer.id;
          const fromName = walletNames.get(transfer.fromWalletId) ?? 'Dompet';
          const toName = walletNames.get(transfer.toWalletId) ?? 'Dompet';
          return (
            <Card className="gap-3 px-4 py-4" key={transfer.id}>
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1 gap-1">
                  <Text className="text-base font-semibold text-foreground">
                    {transfer.description || `${fromName} → ${toName}`}
                  </Text>
                  <Text className="text-xs text-muted-foreground">
                    {fromName} → {toName} · {formatFinanceDate(transfer.occurredAt)}
                  </Text>
                </View>
                <Text className="text-sm font-semibold text-foreground">
                  {formatIDR(transfer.amount)}
                </Text>
              </View>
              <CardContent className="flex-row justify-end gap-2 px-0">
                <Button
                  disabled={isBusy}
                  onPress={() => {
                    setEditingTransfer(transfer);
                    setIsFormOpen(true);
                  }}
                  size="sm"
                  variant="outline">
                  <Text className="text-foreground">Edit</Text>
                </Button>
                <Button
                  disabled={isBusy}
                  onPress={() => confirmDelete(transfer)}
                  size="sm"
                  variant="ghost">
                  <Text className="text-destructive">
                    {isBusy ? 'Menghapus...' : 'Hapus'}
                  </Text>
                </Button>
              </CardContent>
            </Card>
          );
        })
      )}

      {isFormOpen ? (
        <TransferForm
          defaultWalletId={defaultWalletId}
          key={editingTransfer?.id ?? 'new-transfer'}
          onClose={() => {
            setIsFormOpen(false);
            setEditingTransfer(undefined);
          }}
          onSave={saveTransfer}
          transfer={editingTransfer}
          wallets={wallets}
        />
      ) : null}
    </View>
  );
}
