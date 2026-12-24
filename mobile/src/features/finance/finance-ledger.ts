import type {
  FinanceTransfer,
  FinanceTransaction,
  FinanceWallet,
} from '@/features/finance/types';

export function calculateFinanceBalances(
  wallets: FinanceWallet[],
  transactions: FinanceTransaction[],
  transfers: FinanceTransfer[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const wallet of wallets) {
    balances[wallet.id] = wallet.openingBalance;
  }

  function hasWallet(walletId: string) {
    return Object.prototype.hasOwnProperty.call(balances, walletId);
  }

  for (const transaction of transactions) {
    if (!hasWallet(transaction.walletId)) {
      throw new Error('Transaksi merujuk ke dompet yang tidak tersedia.');
    }
    balances[transaction.walletId] +=
      transaction.type === 'income' ? transaction.amount : -transaction.amount;
  }

  for (const transfer of transfers) {
    if (
      !hasWallet(transfer.fromWalletId) ||
      !hasWallet(transfer.toWalletId) ||
      transfer.fromWalletId === transfer.toWalletId
    ) {
      throw new Error('Transfer merujuk ke dompet yang tidak valid.');
    }
    balances[transfer.fromWalletId] -= transfer.amount;
    balances[transfer.toWalletId] += transfer.amount;
  }

  return balances;
}

export function sumFinanceBalances(balances: Record<string, number>) {
  return Object.values(balances).reduce((total, balance) => total + balance, 0);
}
