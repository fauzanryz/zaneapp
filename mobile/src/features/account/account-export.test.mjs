import test from 'node:test';
import assert from 'node:assert/strict';

import { buildAccountExport, exportFileName } from './account-export.ts';

test('builds an export document with all tables and no shared references', () => {
  const wallets = [{ id: 'w1' }];
  const doc = buildAccountExport({
    exportedAt: '2026-12-24T03:04:05.000Z',
    userId: 'u1',
    email: 'user@example.com',
    tables: { app_wallets: wallets, app_debts: [] },
  });

  assert.equal(doc.app, 'ZaneApp');
  assert.equal(doc.formatVersion, 1);
  assert.equal(doc.user.email, 'user@example.com');
  assert.deepEqual(doc.tables.app_wallets, wallets);
  assert.notEqual(doc.tables.app_wallets, wallets);
  assert.deepEqual(doc.tables.app_debts, []);
});

test('derives a dated export file name', () => {
  assert.equal(exportFileName('2026-12-24T03:04:05.000Z'), 'zaneapp-export-2026-12-24.json');
});
