import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from '@/components/ui/icon';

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
import { HeroCard } from '@/components/ui/hero-card';
import { TextField } from '@/components/ui/text-field';
import { EmptyState } from '@/components/ui/empty-state';
import { IconButton } from '@/components/ui/icon-button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { Screen } from '@/components/screen';
import { useAuth } from '@/contexts/use-auth';
import { subscribeUserRealtime } from '@/lib/realtime';
import {
  deleteFinanceTransaction,
  loadFinanceSnapshot,
  saveFinanceTransaction,
} from '@/features/finance/finance-service';
import { formatFinanceDate, formatIDR, formatIDRCompact } from '@/features/finance/format';
import type {
  FinanceSnapshot,
  FinanceTransaction,
  TransactionDraft,
  TransactionType,
} from '@/features/finance/types';

import { Text } from '@/components/ui/text';
import { Skeleton } from '@/components/ui/skeleton';
function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Data keuangan gagal dimuat. Coba lagi.';
}

const tabular = { fontVariant: ['tabular-nums'] } as const;

export default function FinanceScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user.id;
  const { addType } = useLocalSearchParams<{ addType?: string }>();
  const [snapshot, setSnapshot] = useState<FinanceSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [visibleCount, setVisibleCount] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingTransaction, setEditingTransaction] = useState<FinanceTransaction>();
  const [selectedWalletId, setSelectedWalletId] = useState('');
  const [initialTransactionType, setInitialTransactionType] = useState<TransactionType>('expense');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const routeTransactionType =
    addType === 'income' || addType === 'expense' ? addType : undefined;
  const routeTransferOpen = addType === 'transfer';
  const [activeTab, setActiveTab] = useState<'transactions' | 'wallets' | 'budgets' | 'debts' | 'reports'>('transactions');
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

  useEffect(() => {
    if (!userId) {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = subscribeUserRealtime(userId, () => {
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => setReloadKey((current) => current + 1), 800);
    });
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
      unsubscribe();
    };
  }, [userId]);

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

  const allTransactions = useMemo(() => snapshot?.transactions ?? [], [snapshot?.transactions]);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredTransactions = useMemo(() => {
    if (!normalizedQuery) {
      return allTransactions;
    }
    return allTransactions.filter((transaction) => {
      const category = transaction.categoryId
        ? categoryNames.get(transaction.categoryId) ?? ''
        : '';
      const wallet = snapshot?.wallets.find((item) => item.id === transaction.walletId)?.name ?? '';
      return [transaction.description ?? '', category, wallet, String(transaction.amount)].some(
        (value) => value.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [allTransactions, categoryNames, normalizedQuery, snapshot?.wallets]);
  const visibleTransactions = filteredTransactions.slice(0, visibleCount);
  const defaultWalletId =
    snapshot?.wallets.find((wallet) => wallet.id === selectedWalletId && !wallet.isArchived)?.id ??
    snapshot?.wallets.find((wallet) => !wallet.isArchived)?.id ??
    '';

  return (
    <>
      <Screen title="Keuangan" contentClassName="gap-8">
        {notice ? <Notice message={notice} /> : null}

        {isLoading ? (
          <View className="gap-4">
            <HeroCard>
              <View className="gap-2 px-5 pb-4 pt-5">
                <Skeleton dark width="38%" height={12} />
                <Skeleton dark width="55%" height={34} />
              </View>
              <View className="flex-row border-t border-white/15">
                <View className="flex-1 gap-1.5 px-5 py-3">
                  <Skeleton dark width="70%" height={10} />
                  <Skeleton dark width="85%" height={14} />
                </View>
                <View className="w-px bg-white/15" />
                <View className="flex-1 gap-1.5 px-5 py-3">
                  <Skeleton dark width="70%" height={10} />
                  <Skeleton dark width="85%" height={14} />
                </View>
              </View>
            </HeroCard>
            <View className="flex-row gap-1 rounded-xl bg-secondary p-1">
              {[0, 1, 2].map((tab) => (
                <View className="h-9 flex-1" key={tab} />
              ))}
            </View>
            <View className="gap-3">
              {[0, 1, 2].map((row) => (
                <View className="flex-row items-center gap-3" key={row}>
                  <Skeleton width={38} height={38} />
                  <View className="flex-1 gap-1.5">
                    <Skeleton width={row === 0 ? '60%' : row === 1 ? '45%' : '52%'} />
                    <Skeleton width="32%" height={10} />
                  </View>
                </View>
              ))}
            </View>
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
            <HeroCard>
              <View className="gap-1 px-5 pb-4 pt-5">
                <Text className="text-[13px] font-medium text-[#B8C7D9]">Saldo seluruh dompet</Text>
                <Text
                  className="text-[34px] font-semibold leading-10 tracking-[-0.03em] text-white"
                  style={tabular}>
                  {formatIDRCompact(snapshot.balance)}
                </Text>
              </View>
              <View className="flex-row border-t border-white/15">
                <View className="flex-1 gap-0.5 px-5 py-3">
                  <Text className="text-[13px] text-[#9FB4CB]">Masuk bulan ini</Text>
                  <Text className="text-sm font-semibold text-[#E5F2F8]" style={tabular}>
                    + {formatIDR(snapshot.monthIncome)}
                  </Text>
                </View>
                <View className="w-px bg-white/15" />
                <View className="flex-1 gap-0.5 px-5 py-3">
                  <Text className="text-[13px] text-[#9FB4CB]">Keluar bulan ini</Text>
                  <Text className="text-sm font-semibold text-[#F3D0D6]" style={tabular}>
                    − {formatIDR(snapshot.monthExpense)}
                  </Text>
                </View>
              </View>
            </HeroCard>

            {/* Section tabs */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2">
              {(
                [
                  { key: 'transactions', label: 'Transaksi' },
                  { key: 'wallets', label: 'Dompet' },
                  { key: 'budgets', label: 'Anggaran' },
                  { key: 'debts', label: 'Utang' },
                  { key: 'reports', label: 'Laporan' },
                ] as const
              ).map((tab) => {
                const isActive =
                  (routeTransferOpen ? 'wallets' : activeTab) === tab.key;
                return (
                  <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isActive }}
                    className={`h-10 items-center justify-center rounded-full border px-4 active:scale-[0.97] ${
                      isActive ? 'border-brand bg-brand' : 'border-border/80 bg-card'
                    }`}
                    key={tab.key}
                    onPress={() => {
                      if (addType) {
                        router.setParams({ addType: undefined });
                      }
                      setActiveTab(tab.key);
                    }}>
                    <Text
                      className={`text-[13px] ${
                        isActive ? 'font-semibold text-primary-foreground' : 'font-medium text-foreground'
                      }`}>
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {(routeTransferOpen ? 'wallets' : routeTransactionType ? 'transactions' : activeTab) === 'wallets' ? (
              <>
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
                  onFormOpened={() => router.setParams({ addType: undefined })}
                  openFormOnMount={routeTransferOpen}
                  transfers={snapshot.transfers}
                  wallets={snapshot.wallets}
                />
              </>
            ) : null}

            {(routeTransferOpen ? 'wallets' : routeTransactionType ? 'transactions' : activeTab) === 'budgets' ? (
              <>
                <BudgetSection
                  categories={snapshot.categories}
                  transactions={snapshot.transactions}
                />

                <SavingsGoalSection />

                <RecurringSection
                  categories={snapshot.categories}
                  defaultWalletId={defaultWalletId}
                  onTransactionCreated={handleRecurringTransactionCreated}
                  wallets={snapshot.wallets}
                />
              </>
            ) : null}

            {(routeTransferOpen ? 'wallets' : routeTransactionType ? 'transactions' : activeTab) === 'debts' ? (
              <DebtSection />
            ) : null}

            {(routeTransferOpen ? 'wallets' : routeTransactionType ? 'transactions' : activeTab) === 'reports' ? (
              <ReportSection
                categories={snapshot.categories}
                transactions={snapshot.transactions}
              />
            ) : null}

            {(routeTransferOpen ? 'wallets' : routeTransactionType ? 'transactions' : activeTab) === 'transactions' ? (
              <>
                <Button className="h-12 w-full" onPress={() => openCreateForm()}>
                  <Text className="text-primary-foreground">Tambah transaksi</Text>
                </Button>

            {/* Transactions List */}
            <View className="gap-4">
              <SectionHeader
                right={
                  <Badge
                    label={(normalizedQuery ? filteredTransactions.length : snapshot.transactions.length) + ' total'}
                    tone="outline"
                  />
                }
                title="Transaksi"
              />

              {allTransactions.length > 0 ? (
                <TextField
                  accessibilityLabel="Cari transaksi"
                  autoCorrect={false}
                  onChangeText={setSearchQuery}
                  placeholder="Cari catatan, kategori, atau dompet"
                  value={searchQuery}
                />
              ) : null}

              {visibleTransactions.length === 0 ? (
                <EmptyState
                  align="center"
                  description={
                    normalizedQuery
                      ? 'Coba kata kunci lain.'
                      : 'Tambahkan pemasukan atau pengeluaran pertama lewat tombol +.'
                  }
                  icon={{ ios: 'list.bullet', android: 'receipt_long', web: 'receipt_long' }}
                  title={normalizedQuery ? 'Tidak ada yang cocok' : 'Belum ada transaksi'}
                />
              ) : (
                <>
                  <Card className="gap-0 overflow-hidden px-0 py-0">
                    {visibleTransactions.map((transaction, index) => {
                      const isIncome = transaction.type === 'income';
                      const categoryName = transaction.categoryId
                        ? categoryNames.get(transaction.categoryId) ?? 'Kategori'
                        : 'Tanpa kategori';
                      const signedAmount = (isIncome ? '+' : '−') + ' ' + formatIDR(transaction.amount);

                      return (
                        <View
                          className={`flex-row items-center gap-2 pr-2 ${index > 0 ? 'border-t border-border' : ''}`}
                          key={transaction.id}>
                          <Pressable
                            accessibilityLabel={(isIncome ? 'Pemasukan' : 'Pengeluaran') + ' ' + formatIDR(transaction.amount) + ', ' + categoryName}
                            accessibilityRole="button"
                            className="min-h-14 flex-1 flex-row items-center gap-3 py-2 pl-4 active:scale-[0.97] active:opacity-75"
                            onPress={() => openEditForm(transaction)}>
                            <View className="h-9 w-9 items-center justify-center rounded-full bg-secondary">
                              <SymbolView
                                name={
                                  isIncome
                                    ? { ios: 'arrow.down.left', android: 'south_west', web: 'south_west' }
                                    : { ios: 'arrow.up.right', android: 'north_east', web: 'north_east' }
                                }
                                size={16}
                                tintColor={isIncome ? '#1F2933' : '#8E2434'}
                              />
                            </View>
                            <View className="min-w-0 flex-1 gap-0.5">
                              <Text className="text-[15px] font-medium text-foreground" numberOfLines={1}>
                                {transaction.description || categoryName}
                              </Text>
                              <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                                {categoryName} · {formatFinanceDate(transaction.occurredAt)} ·{' '}
                                {snapshot.wallets.find((wallet) => wallet.id === transaction.walletId)?.name ?? 'Dompet'}
                              </Text>
                            </View>
                            <Text
                              className="text-[15px] font-semibold text-foreground"
                              style={tabular}>
                              {signedAmount}
                            </Text>
                          </Pressable>
                          <IconButton
                            disabled={deletingId === transaction.id}
                            label="Hapus transaksi"
                            name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                            onPress={() => confirmDelete(transaction)}
                            tone="destructive"
                          />
                        </View>
                      );
                    })}
                    {filteredTransactions.length > visibleCount ? (
                      <Pressable
                        accessibilityRole="button"
                        className="h-12 items-center justify-center border-t border-border active:bg-secondary"
                        onPress={() => setVisibleCount((current) => current + 20)}>
                        <Text className="text-[13px] font-medium text-brand">Muat transaksi lainnya</Text>
                      </Pressable>
                    ) : null}
                  </Card>
                </>
              )}
            </View>
              </>
            ) : null}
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