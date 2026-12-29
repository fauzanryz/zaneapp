import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateFinanceBalances,
  sumFinanceBalances,
} from './finance-ledger.ts';

test('transfers move value between wallets without changing the total', () => {
  const balances = calculateFinanceBalances(
    [
      { id: 'cash', openingBalance: 100, isArchived: false },
      { id: 'bank', openingBalance: 40, isArchived: false },
    ],
    [
      { walletId: 'cash', type: 'income', amount: 20 },
      { walletId: 'bank', type: 'expense', amount: 10 },
    ],
    [
      {
        fromWalletId: 'cash',
        toWalletId: 'bank',
        amount: 30,
      },
    ]
  );

  assert.deepEqual(balances, { cash: 90, bank: 60 });
  assert.equal(sumFinanceBalances(balances), 150);
});

test('transfers retain historical balances for archived wallets', () => {
  const balances = calculateFinanceBalances(
    [
      { id: 'old-bank', openingBalance: 5, isArchived: true },
      { id: 'cash', openingBalance: 0, isArchived: false },
    ],
    [],
    []
  );

  assert.deepEqual(balances, { 'old-bank': 5, cash: 0 });
});

test('rejects ledger entries that reference an unknown or identical wallet', () => {
  assert.throws(
    () =>
      calculateFinanceBalances(
        [{ id: 'cash', openingBalance: 0 }],
        [{ walletId: 'missing', type: 'expense', amount: 1 }],
        []
      ),
    /Transaksi merujuk ke dompet yang tidak tersedia/
  );
  assert.throws(
    () =>
      calculateFinanceBalances(
        [{ id: 'cash', openingBalance: 0 }],
        [],
        [{ fromWalletId: 'cash', toWalletId: 'cash', amount: 1 }]
      ),
    /Transfer merujuk ke dompet yang tidak valid/
  );
});

test('compact rupiah keeps small amounts exact and abbreviates millions', async () => {
  const { formatIDRCompact } = await import('./format.ts');
  assert.equal(formatIDRCompact(950_000), 'Rp\u00a0950.000');
  assert.equal(formatIDRCompact(1_000_000), 'Rp 1 jt');
  assert.equal(formatIDRCompact(12_450_000), 'Rp 12,4 jt');
  assert.equal(formatIDRCompact(1_200_000_000), 'Rp 1,2 M');
  assert.equal(formatIDRCompact(-2_500_000), '−Rp 2,5 jt');
});
