export const IMPORT_FORMAT_VERSION = 1;

export type ImportedTables = Record<string, unknown[]>;

export function parseAccountExport(raw: string): ImportedTables {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error('Teks bukan JSON yang valid.');
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Dokumen ekspor tidak dikenali.');
  }
  const record = value as Record<string, unknown>;
  if (record.app !== 'ZaneApp') {
    throw new Error('File ini bukan ekspor ZaneApp.');
  }
  if (record.formatVersion !== IMPORT_FORMAT_VERSION) {
    throw new Error('Versi format ekspor tidak didukung.');
  }
  if (typeof record.tables !== 'object' || record.tables === null || Array.isArray(record.tables)) {
    throw new Error('Dokumen ekspor tidak memuat tabel data.');
  }
  const tables: ImportedTables = {};
  for (const [name, rows] of Object.entries(record.tables as Record<string, unknown>)) {
    if (!Array.isArray(rows)) {
      throw new Error(`Tabel ${name} pada ekspor tidak valid.`);
    }
    tables[name] = rows;
  }
  return tables;
}

export function rowsOf(tables: ImportedTables, table: string): Record<string, unknown>[] {
  const rows = tables[table] ?? [];
  return rows.filter(
    (row): row is Record<string, unknown> =>
      typeof row === 'object' && row !== null && !Array.isArray(row)
  );
}

export function matchByKey<T>(
  existing: { name: string; value: T }[],
  key: string,
  normalize = (input: string) => input.trim().toLowerCase()
) {
  const map = new Map<string, T>();
  for (const item of existing) {
    map.set(normalize(item.name), item.value);
  }
  return (name: string) => map.get(normalize(name)) ?? null;
}

export const SKIPPED_IMPORT_TABLES = [
  'app_budgets',
  'app_recurring_transactions',
  'app_recurring_occurrences',
  'app_ai_conversations',
  'app_ai_messages',
] as const;
