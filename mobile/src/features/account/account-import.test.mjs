import test from 'node:test';
import assert from 'node:assert/strict';

import { matchByKey, parseAccountExport, rowsOf } from './account-import.ts';

test('parses a ZaneApp export and rejects foreign or malformed documents', () => {
  const tables = parseAccountExport(
    JSON.stringify({
      app: 'ZaneApp',
      formatVersion: 1,
      tables: { app_wallets: [{ name: 'Dompet utama' }], app_debts: [] },
    })
  );
  assert.equal(rowsOf(tables, 'app_wallets').length, 1);

  assert.throws(() => parseAccountExport('not json'), /bukan JSON/);
  assert.throws(
    () => parseAccountExport(JSON.stringify({ app: 'Other', formatVersion: 1, tables: {} })),
    /bukan ekspor ZaneApp/
  );
  assert.throws(
    () => parseAccountExport(JSON.stringify({ app: 'ZaneApp', formatVersion: 2, tables: {} })),
    /Versi format/
  );
  assert.throws(
    () => parseAccountExport(JSON.stringify({ app: 'ZaneApp', formatVersion: 1, tables: { x: 1 } })),
    /tidak valid/
  );
});

test('matches imported names to existing ids case-insensitively', () => {
  const find = matchByKey([{ name: 'Dompet Utama', value: 'id-1' }], 'name');
  assert.equal(find('  dompet utama '), 'id-1');
  assert.equal(find('Lain'), null);
});
