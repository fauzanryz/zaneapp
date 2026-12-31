import { useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { TransferForm } from '@/components/finance/transfer-form';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { IconButton } from '@/components/ui/icon-button';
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

import { Text } from '@/components/ui/text';
type TransferSectionProps = {
  wallets: FinanceWallet[];
  transfers: FinanceTransfer[];
  defaultWalletId: string;
  onChanged: (message: string) => void;
  openFormOnMount?: boolean;
  onFormOpened?: () => void;
};

const tabular = { fontVariant: ['tabular-nums'] } as const;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Transfer gagal diperbarui. Coba lagi.';
}

export function TransferSection({
  wallets,
  transfers,
  defaultWalletId,
  onChanged,
  openFormOnMount = false,
  onFormOpened,
}: TransferSectionProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTransfer, setEditingTransfer] = useState<FinanceTransfer>();
  const [busyTransferId, setBusyTransferId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!openFormOnMount) {
      return;
    }
    const canOpen = wallets.filter((wallet) => !wallet.isArchived).length >= 2;
    const timer = setTimeout(() => {
      if (canOpen) {
        setEditingTransfer(undefined);
        setIsFormOpen(true);
      }
      onFormOpened?.();
    }, 0);
    return () => clearTimeout(timer);
  }, [onFormOpened, openFormOnMount, wallets]);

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
          <IconButton
            disabled={wallets.filter((wallet) => !wallet.isArchived).length < 2}
            label="Tambah transfer antar-dompet"
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            onPress={() => {
              setEditingTransfer(undefined);
              setIsFormOpen(true);
            }}
            variant="solid"
          />
        }
        title="Transfer"
      />

      {wallets.filter((wallet) => !wallet.isArchived).length < 2 ? (
        <EmptyState
          description="Buat minimal dua dompet aktif untuk mencatat transfer."
          icon={{ ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' }}
          title="Belum bisa transfer"
        />
      ) : null}
      {error ? <Notice message={error} tone="error" /> : null}

      {transfers.length === 0 ? (
        <Card variant="subtle" className="px-4 py-4">
          <Text className="text-sm leading-5 text-muted-foreground">
            Belum ada transfer. Mutasi antar-dompet tidak mengubah pemasukan atau pengeluaran.
          </Text>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden px-0 py-0">
          {transfers.map((transfer, index) => {
            const isBusy = busyTransferId === transfer.id;
            const fromName = walletNames.get(transfer.fromWalletId) ?? 'Dompet';
            const toName = walletNames.get(transfer.toWalletId) ?? 'Dompet';
            return (
              <View
                className={`flex-row items-center gap-2 py-3 pl-4 pr-2 ${
                  index > 0 ? 'border-t border-border' : ''
                }`}
                key={transfer.id}>
                <View className="min-w-0 flex-1 gap-0.5">
                  <Text className="text-[15px] font-medium text-foreground" numberOfLines={1}>
                    {transfer.description || `${fromName} → ${toName}`}
                  </Text>
                  <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                    {fromName} → {toName} · {formatFinanceDate(transfer.occurredAt)}
                  </Text>
                </View>
                <Text className="text-[15px] font-semibold text-foreground" style={tabular}>
                  {formatIDR(transfer.amount)}
                </Text>
                <IconButton
                  disabled={isBusy}
                  label={`Edit transfer ${formatIDR(transfer.amount)}`}
                  name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                  onPress={() => {
                    setEditingTransfer(transfer);
                    setIsFormOpen(true);
                  }}
                  tone="muted"
                />
                <IconButton
                  disabled={isBusy}
                  label={`Hapus transfer ${formatIDR(transfer.amount)}`}
                  name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                  onPress={() => confirmDelete(transfer)}
                  tone="destructive"
                />
              </View>
            );
          })}
        </Card>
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
