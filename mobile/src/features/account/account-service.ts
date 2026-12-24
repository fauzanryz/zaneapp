import { buildAccountExport, type AccountExportDocument } from '@/features/account/account-export';
import { getSupabaseClient } from '@/lib/supabase';

const EXPORT_TABLES = [
  'app_wallets',
  'app_categories',
  'app_transactions',
  'app_wallet_transfers',
  'app_budgets',
  'app_savings_goals',
  'app_debts',
  'app_recurring_transactions',
  'app_recurring_occurrences',
  'app_prayer_settings',
  'app_tasks',
  'app_events',
  'app_notes',
  'app_habits',
  'app_habit_logs',
  'app_ai_conversations',
  'app_ai_messages',
] as const;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Permintaan gagal diproses. Coba lagi.';
}

export async function exportAccountData(): Promise<AccountExportDocument> {
  const supabase = getSupabaseClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    throw new Error('Sesi tidak ditemukan. Masuk ulang lalu coba lagi.');
  }

  const user = userData.user;
  const results = await Promise.all(
    EXPORT_TABLES.map((table) => supabase.from(table).select('*'))
  );

  const tables: Record<string, unknown[]> = {};
  for (const [index, table] of EXPORT_TABLES.entries()) {
    const result = results[index];
    if (result.error) {
      throw new Error(`Data ${table} gagal diekspor: ${result.error.message}`);
    }
    tables[table] = Array.isArray(result.data) ? result.data : [];
  }

  return buildAccountExport({
    exportedAt: new Date().toISOString(),
    userId: user.id,
    email: user.email ?? '',
    tables,
  });
}

export async function deleteAccount(confirmEmail: string) {
  const trimmed = confirmEmail.trim();
  if (trimmed.length === 0) {
    throw new Error('Ketik email akunmu untuk konfirmasi.');
  }

  const { data, error } = await getSupabaseClient().functions.invoke('delete-account', {
    body: { confirmEmail: trimmed },
  });

  if (error) {
    const contextBody =
      typeof error === 'object' && error !== null && 'context' in error
        ? (error as { context?: unknown }).context
        : undefined;
    if (contextBody instanceof Response) {
      try {
        const payload = (await contextBody.json()) as { error?: unknown };
        if (typeof payload.error === 'string' && payload.error.length > 0) {
          throw new Error(payload.error);
        }
      } catch (parseError) {
        if (parseError instanceof Error && !(parseError instanceof SyntaxError)) {
          throw parseError;
        }
      }
    }
    throw new Error(getErrorMessage(error));
  }

  const payloadError =
    typeof data === 'object' && data !== null && 'error' in data
      ? (data as { error?: unknown }).error
      : undefined;
  if (typeof payloadError === 'string' && payloadError.length > 0) {
    throw new Error(payloadError);
  }
  if (typeof data !== 'object' || data === null || (data as { deleted?: unknown }).deleted !== true) {
    throw new Error('Server tidak mengonfirmasi penghapusan akun.');
  }
}
