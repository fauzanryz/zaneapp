export const EXPORT_FORMAT_VERSION = 1;

export type AccountExportTables = Record<string, unknown[]>;

export type AccountExportDocument = {
  app: 'ZaneApp';
  formatVersion: number;
  exportedAt: string;
  user: { id: string; email: string };
  tables: AccountExportTables;
};

export function buildAccountExport(input: {
  exportedAt: string;
  userId: string;
  email: string;
  tables: AccountExportTables;
}): AccountExportDocument {
  const tables: AccountExportTables = {};
  for (const [name, rows] of Object.entries(input.tables)) {
    tables[name] = [...rows];
  }
  return {
    app: 'ZaneApp',
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: input.exportedAt,
    user: { id: input.userId, email: input.email },
    tables,
  };
}

export function exportFileName(exportedAt: string) {
  const datePart = exportedAt.slice(0, 10);
  return `zaneapp-export-${datePart}.json`;
}
