import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { BudgetSection } from '@/components/finance/budget-section';
import { DebtSection } from '@/components/finance/debt-section';
import { ReportSection } from '@/components/finance/report-section';
import { RecurringSection } from '@/components/finance/recurring-section';
import { SavingsGoalSection } from '@/components/finance/savings-goal-section';
import { TransactionForm } from '@/components/finance/transaction-form';
import { TransferSection } from '@/components/finance/transfer-section';
import { WalletSection } from '@/components/finance/wallet-section';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { Screen } from '@/components/screen';
import {
  deleteFinanceTransaction,
  loadFinanceSnapshot,
  saveFinanceTransaction,
} from '@/features/finance/finance-service';
import { formatFinanceDate, formatIDR } from '@/features/finance/format';
import type {
  FinanceSnapshot,
  FinanceTransaction,
  TransactionDraft,
  TransactionType,
} from '@/features/finance/types';

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Data keuangan gagal dimuat. Coba lagi.';
}

const tabular = { fontVariant: ['tabular-nums'] } as const;

export default function FinanceScreen() {
  const router = useRouter();
  const { addType } = useLocalSearchParams<{ addType?: string }>();
  const [snapshot, setSnapshot] = useState<FinanceSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [visibleCount, setVisibleCount] = useState(20);
  const [editingTransaction, setEditingTransaction] = useState<FinanceTransaction>();
  const [selectedWalletId, setSelectedWalletId] = useState('');
  const [initialTransactionType, setInitialTransactionType] = useState<TransactionType>('expense');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const routeTransactionType =
    addType === 'income' || addType === 'expense' ? addType : undefined;
  const isTransactionFormOpen = isFormOpen || routeTransactionType !== undefined;

  useEffect(() => {
    let isMounted = true;

    void Promise.resolve()
      .then(() => loadFinanceSnapshot())
      .then((data) => {
        if (isMounted) {
          setSnapshot(data);
          setSelectedWalletId((current) =>
            data.wallets.some((wallet) => wallet.id === current && !wallet.isArchived)
              ? current
              : data.wallets.find((wallet) => !wallet.isArchived)?.id ?? ''
          );
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(getErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  const categoryNames = useMemo(
    () => new Map(snapshot?.categories.map((category) => [category.id, category.name]) ?? []),
    [snapshot?.categories]
  );

  const refresh = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadKey((current) => current + 1);
  }, []);

  function handleRecurringTransactionCreated() {
    setNotice('Transaksi berulang berhasil dicatat.');
    refresh();
  }

  function handleFinanceChanged(message: string) {
    setNotice(message);
    refresh();
  }

  function openCreateForm(type: TransactionType = 'expense') {
    setNotice(null);
    setEditingTransaction(undefined);
    setInitialTransactionType(type);
    setIsFormOpen(true);
  }

  function openEditForm(transaction: FinanceTransaction) {
    setNotice(null);
    setEditingTransaction(transaction);
    setIsFormOpen(true);
  }

  function closeTransactionForm() {
    setIsFormOpen(false);
    setEditingTransaction(undefined);
    if (routeTransactionType) {
      router.setParams({ addType: undefined });
    }
  }

  async function saveTransaction(draft: TransactionDraft, transactionId?: string) {
    await saveFinanceTransaction(draft, transactionId);
    closeTransactionForm();
    setNotice(transactionId ? 'Perubahan transaksi berhasil disimpan.' : 'Transaksi berhasil disimpan.');
    refresh();
  }

  async function removeTransaction(transaction: FinanceTransaction) {
    setDeletingId(transaction.id);
    setError(null);
    try {
      await deleteFinanceTransaction(transaction);
      setNotice('Transaksi berhasil dihapus.');
      refresh();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setDeletingId(null);
    }
  }

  function confirmDelete(transaction: FinanceTransaction) {
    const deleteAction = () => void removeTransaction(transaction);
    const message = 'Transaksi ini akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.';

    if (Platform.OS === 'web') {
      if (globalThis.confirm('Hapus transaksi ini?\n\n' + message)) {
        deleteAction();
      }
      return;
    }

    Alert.alert('Hapus transaksi?', message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: deleteAction },
    ]);
  }

  const visibleTransactions = snapshot?.transactions.slice(0, visibleCount) ?? [];
  const defaultWalletId =
    snapshot?.wallets.find((wallet) => wallet.id === selectedWalletId && !wallet.isArchived)?.id ??
    snapshot?.wallets.find((wallet) => !wallet.isArchived)?.id ??
    '';

  return (
    <>
      <Screen title="Keuangan" contentClassName="gap-8">
        {notice ? <Notice message={notice} /> : null}

        {isLoading ? (
          <View className="items-center gap-3 py-12">
            <ActivityIndicator />
            <Text className="text-sm text-muted-foreground">Memuat...</Text>
          </View>
        ) : error ? (
          <Card variant="subtle" className="gap-4">
            <Text className="text-lg font-semibold text-foreground">Data belum dapat dimuat</Text>
            <Text className="text-sm text-muted-foreground">{error}</Text>
            <Button onPress={refresh} variant="outline">
              <Text className="text-foreground">Coba lagi</Text>
            </Button>
          </Card>
        ) : snapshot ? (
          <>
            {/* Balance Card */}
            <Card variant="default" className="gap-0 overflow-hidden p-0">
              <View className="gap-3 px-5 py-6">
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-[13px] text-muted-foreground">
                    Saldo seluruh dompet
                  </Text>
                  <Badge label="IDR" tone="outline" />
                </View>
                <Text
                  className="text-[40px] font-semibold leading-[46px] tracking-[-0.02em] text-card-foreground"
                  style={tabular}>
                  {formatIDR(snapshot.balance)}
                </Text>
              </View>
              <View className="flex-row border-t border-border">
                <View className="flex-1 gap-1 px-5 py-4">
                  <Text className="text-xs text-muted-foreground">Masuk bulan ini</Text>
                  <Text className="text-base font-semibold text-success" style={tabular}>
                    + {formatIDR(snapshot.monthIncome)}
                  </Text>
                </View>
                <View className="w-px bg-border" />
                <View className="flex-1 gap-1 px-5 py-4">
                  <Text className="text-xs text-muted-foreground">Keluar bulan ini</Text>
                  <Text className="text-base font-semibold text-destructive" style={tabular}>
                    − {formatIDR(snapshot.monthExpense)}
                  </Text>
                </View>
              </View>
            </Card>

            {/* Sections */}
            <WalletSection
              balances={snapshot.walletBalances}
              onChanged={handleFinanceChanged}
              onSelectWallet={setSelectedWalletId}
              selectedWalletId={defaultWalletId}
              wallets={snapshot.wallets}
            />

            <TransferSection
              defaultWalletId={defaultWalletId}
              onChanged={handleFinanceChanged}
              transfers={snapshot.transfers}
              wallets={snapshot.wallets}
            />

            <ReportSection
              categories={snapshot.categories}
              transactions={snapshot.transactions}
            />

            <BudgetSection
              categories={snapshot.categories}
              transactions={snapshot.transactions}
            />

            <SavingsGoalSection />

            <DebtSection />

            <RecurringSection
              categories={snapshot.categories}
              defaultWalletId={defaultWalletId}
              onTransactionCreated={handleRecurringTransactionCreated}
              wallets={snapshot.wallets}
            />

            <Button className="w-full h-12 mt-4" onPress={() => openCreateForm()}>
              <Text className="text-primary-foreground">Tambah transaksi</Text>
            </Button>

            {/* Transactions List */}
            <View className="gap-4">
              <SectionHeader
                right={<Badge label={snapshot.transactions.length + ' total'} tone="outline" />}
                title="Transaksi"
              />

              {visibleTransactions.length === 0 ? (
                <Card variant="subtle" className="px-4 py-6 text-center">
                  <Text className="text-sm leading-5 text-muted-foreground">
                    Belum ada transaksi. Tambahkan pemasukan atau pengeluaran pertama.
                  </Text>
                </Card>
              ) : (
                <>
                  {visibleTransactions.map((transaction) => {
                    const isIncome = transaction.type === 'income';
                    const categoryName = transaction.categoryId
                      ? categoryNames.get(transaction.categoryId) ?? 'Kategori'
                      : 'Tanpa kategori';
                    const signedAmount = (isIncome ? '+' : '−') + ' ' + formatIDR(transaction.amount);

                    return (
                      <Card variant="subtle" className="gap-3 px-4 py-3" key={transaction.id}>
                        <Pressable
                          accessibilityLabel={(isIncome ? 'Pemasukan' : 'Pengeluaran') + ' ' + formatIDR(transaction.amount) + ', ' + categoryName}
                          accessibilityRole="button"
                          className="flex-row items-center gap-3"
                          onPress={() => openEditForm(transaction)}>
                          <View className="h-10 w-10 items-center justify-center rounded-lg bg-secondary">
                            <Text className="text-sm font-semibold text-foreground">
                              {(transaction.description || categoryName).trim().charAt(0).toUpperCase() || '?'}
                            </Text>
                          </View>
                          <View className="flex-1 gap-0.5 min-w-0">
                            <Text className="text-sm font-semibold text-foreground" numberOfLines={1}>
                              {transaction.description || categoryName}
                            </Text>
                            <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                              {categoryName} · {formatFinanceDate(transaction.occurredAt)}
                            </Text>
                          </View>
                          <View className="items-end gap-1">
                            <Text
                              className={'text-sm font-semibold ' + (isIncome ? 'text-success' : 'text-foreground')}
                              style={tabular}>
                              {signedAmount}
                            </Text>
                            <Text className="text-[11px] text-muted-foreground">
                              {snapshot.wallets.find((wallet) => wallet.id === transaction.walletId)?.name ?? 'Dompet'}
                            </Text>
                          </View>
                        </Pressable>
                        <View className="flex-row justify-end gap-2">
                          <Button
                            accessibilityLabel="Edit transaksi"
                            disabled={deletingId === transaction.id}
                            onPress={() => openEditForm(transaction)}
                            size="sm"
                            variant="outline">
                            <Text className="text-foreground">Edit</Text>
                          </Button>
                          <Button
                            accessibilityLabel="Hapus transaksi"
                            disabled={deletingId === transaction.id}
                            onPress={() => confirmDelete(transaction)}
                            size="sm"
                            variant="ghost">
                            <Text className="text-foreground">
                              {deletingId === transaction.id ? 'Menghapus...' : 'Hapus'}
                            </Text>
                          </Button>
                        </View>
                      </Card>
                    );
                  })}
                  {snapshot.transactions.length > visibleCount ? (
                    <Button className="w-full" onPress={() => setVisibleCount((current) => current + 20)} variant="outline">
                      <Text className="text-foreground">Muat transaksi lainnya</Text>
                    </Button>
                  ) : null}
                </>
              )}
            </View>
          </>
        ) : null}
      </Screen>

      {isTransactionFormOpen && snapshot ? (
        <TransactionForm
          categories={snapshot.categories}
          defaultWalletId={defaultWalletId}
          initialType={routeTransactionType ?? initialTransactionType}
          key={editingTransaction?.id ?? routeTransactionType ?? 'new-transaction'}
          onClose={closeTransactionForm}
          onSave={saveTransaction}
          transaction={editingTransaction}
          wallets={snapshot.wallets}
        />
      ) : null}
    </>
  );
}