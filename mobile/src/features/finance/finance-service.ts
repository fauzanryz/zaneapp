import { getSupabaseClient } from '@/lib/supabase';
import { calculateFinanceBalances, sumFinanceBalances } from '@/features/finance/finance-ledger';
import type {
  FinanceCategory,
  FinanceSnapshot,
  FinanceTransfer,
  FinanceTransferDraft,
  FinanceTransaction,
  FinanceWallet,
  FinanceWalletDraft,
  TransactionDraft,
  TransactionType,
} from '@/features/finance/types';

const TRANSACTION_PAGE_SIZE = 500;
const MAX_IDR_AMOUNT = 999_999_999_999;

export type FinanceOptions = Pick<FinanceSnapshot, 'wallets' | 'categories'>;

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Data ${label} dari Supabase tidak valid.`);
  }
  return value as Record<string, unknown>;
}

function readString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Kolom ${label} dari Supabase tidak valid.`);
  }
  return value;
}

function readNullableString(value: unknown, label: string): string | null {
  if (value === null) {
    return null;
  }
  return readString(value, label);
}

function readMoney(value: unknown, label: string): number {
  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > MAX_IDR_AMOUNT) {
    throw new Error(`Nilai ${label} dari Supabase tidak valid.`);
  }
  return amount;
}

function readTransactionType(value: unknown): TransactionType {
  if (value !== 'income' && value !== 'expense') {
    throw new Error('Jenis transaksi dari Supabase tidak valid.');
  }
  return value;
}

function parseWallet(value: unknown): FinanceWallet {
  const row = asRecord(value, 'dompet');
  const currency = readString(row.currency, 'currency');
  const isArchived = row.is_archived;
  if (currency !== 'IDR') {
    throw new Error(`Mata uang ${currency} belum didukung.`);
  }
  if (typeof isArchived !== 'boolean') {
    throw new Error('Status arsip dompet dari Supabase tidak valid.');
  }
  return {
    id: readString(row.id, 'id'),
    name: readString(row.name, 'name'),
    currency,
    openingBalance: readMoney(row.opening_balance, 'saldo awal'),
    isArchived,
  };
}

function parseCategories(value: unknown): FinanceCategory[] {
  if (!Array.isArray(value)) {
    throw new Error('Daftar kategori dari Supabase tidak valid.');
  }
  return value.map((item) => {
    const row = asRecord(item, 'kategori');
    return {
      id: readString(row.id, 'id'),
      type: readTransactionType(row.type),
      name: readString(row.name, 'name'),
    };
  });
}

function parseTransactions(value: unknown): FinanceTransaction[] {
  if (!Array.isArray(value)) {
    throw new Error('Daftar transaksi dari Supabase tidak valid.');
  }
  return value.map((item) => {
    const row = asRecord(item, 'transaksi');
    const amount = readMoney(row.amount, 'jumlah transaksi');
    const occurredAt = readString(row.occurred_at, 'occurred_at');
    if (!Number.isFinite(Date.parse(occurredAt)) || amount <= 0) {
      throw new Error('Jumlah atau waktu transaksi dari Supabase tidak valid.');
    }
    return {
      id: readString(row.id, 'id'),
      walletId: readString(row.wallet_id, 'wallet_id'),
      categoryId: readNullableString(row.category_id, 'category_id'),
      type: readTransactionType(row.type),
      amount,
      description: readNullableString(row.description, 'description'),
      occurredAt,
    };
  });
}

function parseTransfers(value: unknown): FinanceTransfer[] {
  if (!Array.isArray(value)) {
    throw new Error('Daftar transfer dari Supabase tidak valid.');
  }
  return value.map((item) => {
    const row = asRecord(item, 'transfer');
    const amount = readMoney(row.amount, 'jumlah transfer');
    const occurredAt = readString(row.occurred_at, 'occurred_at');
    if (!Number.isSafeInteger(amount) || amount <= 0 || !Number.isFinite(Date.parse(occurredAt))) {
      throw new Error('Jumlah atau waktu transfer dari Supabase tidak valid.');
    }
    return {
      id: readString(row.id, 'id'),
      fromWalletId: readString(row.from_wallet_id, 'from_wallet_id'),
      toWalletId: readString(row.to_wallet_id, 'to_wallet_id'),
      amount,
      description: readNullableString(row.description, 'description'),
      occurredAt,
    };
  });
}

async function loadAllTransactions(): Promise<FinanceTransaction[]> {
  const supabase = getSupabaseClient();
  const transactions: FinanceTransaction[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from('app_transactions')
      .select('id, wallet_id, category_id, type, amount, description, occurred_at')
      .order('occurred_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + TRANSACTION_PAGE_SIZE - 1);

    if (error) {
      throw error;
    }

    const page = parseTransactions(data);
    transactions.push(...page);
    if (page.length < TRANSACTION_PAGE_SIZE) {
      return transactions;
    }
    offset += TRANSACTION_PAGE_SIZE;
  }
}

async function loadAllTransfers(): Promise<FinanceTransfer[]> {
  const supabase = getSupabaseClient();
  const transfers: FinanceTransfer[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from('app_wallet_transfers')
      .select('id, from_wallet_id, to_wallet_id, amount, description, occurred_at')
      .order('occurred_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + TRANSACTION_PAGE_SIZE - 1);

    if (error) {
      throw error;
    }

    const page = parseTransfers(data);
    transfers.push(...page);
    if (page.length < TRANSACTION_PAGE_SIZE) {
      return transfers;
    }
    offset += TRANSACTION_PAGE_SIZE;
  }
}

export async function loadFinanceSnapshot(): Promise<FinanceSnapshot> {
  const supabase = getSupabaseClient();
  const [walletResult, categoriesResult, transactions, transfers] = await Promise.all([
    supabase
      .from('app_wallets')
      .select('id, name, currency, opening_balance, is_archived')
      .order('created_at', { ascending: true }),
    supabase.from('app_categories').select('id, type, name').order('name'),
    loadAllTransactions(),
    loadAllTransfers(),
  ]);

  if (walletResult.error) {
    throw walletResult.error;
  }
  if (categoriesResult.error) {
    throw categoriesResult.error;
  }

  if (!Array.isArray(walletResult.data) || walletResult.data.length === 0) {
    throw new Error('Belum ada dompet. Muat ulang aplikasi atau hubungi dukungan.');
  }
  const wallets = walletResult.data.map(parseWallet);
  const categories = parseCategories(categoriesResult.data);
  const walletBalances = calculateFinanceBalances(wallets, transactions, transfers);
  const now = new Date();
  let monthIncome = 0;
  let monthExpense = 0;

  for (const transaction of transactions) {
    const occurredAt = new Date(transaction.occurredAt);
    const isCurrentMonth =
      occurredAt.getFullYear() === now.getFullYear() &&
      occurredAt.getMonth() === now.getMonth();

    if (transaction.type === 'income') {
      if (isCurrentMonth) {
        monthIncome += transaction.amount;
      }
    } else {
      if (isCurrentMonth) {
        monthExpense += transaction.amount;
      }
    }
  }

  const balance = sumFinanceBalances(walletBalances);
  return { wallets, walletBalances, transfers, categories, transactions, balance, monthIncome, monthExpense };
}

export async function loadFinanceOptions(): Promise<FinanceOptions> {
  const supabase = getSupabaseClient();
  const [walletResult, categoriesResult] = await Promise.all([
    supabase
      .from('app_wallets')
      .select('id, name, currency, opening_balance, is_archived')
      .order('created_at', { ascending: true }),
    supabase.from('app_categories').select('id, type, name').order('name'),
  ]);

  if (walletResult.error) {
    throw walletResult.error;
  }
  if (categoriesResult.error) {
    throw categoriesResult.error;
  }
  if (!Array.isArray(walletResult.data) || walletResult.data.length === 0) {
    throw new Error('Belum ada dompet. Muat ulang aplikasi atau hubungi dukungan.');
  }

  return {
    wallets: walletResult.data.map(parseWallet),
    categories: parseCategories(categoriesResult.data),
  };
}

function validateDraft(draft: TransactionDraft) {
  if (
    !Number.isSafeInteger(draft.amount) ||
    draft.amount <= 0 ||
    draft.amount > MAX_IDR_AMOUNT
  ) {
    throw new Error('Jumlah harus berupa bilangan bulat IDR yang lebih dari nol.');
  }
  if (draft.type !== 'income' && draft.type !== 'expense') {
    throw new Error('Jenis transaksi tidak valid.');
  }
  if (draft.description && draft.description.length > 500) {
    throw new Error('Catatan transaksi maksimal 500 karakter.');
  }
  if (!Number.isFinite(Date.parse(draft.occurredAt))) {
    throw new Error('Tanggal transaksi tidak valid.');
  }
}

export async function saveFinanceTransaction(
  draft: TransactionDraft,
  transactionId?: string
) {
  validateDraft(draft);
  const supabase = getSupabaseClient();
  const values = {
    wallet_id: draft.walletId,
    category_id: draft.categoryId,
    type: draft.type,
    amount: draft.amount,
    description: draft.description,
    occurred_at: draft.occurredAt,
  };

  if (transactionId) {
    const { data, error } = await supabase
      .from('app_transactions')
      .update(values)
      .eq('id', transactionId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      throw new Error('Transaksi tidak ditemukan atau tidak dapat diperbarui.');
    }
    return;
  }

  const { error } = await supabase.from('app_transactions').insert(values);
  if (error) {
    throw error;
  }
}

export async function saveFinanceWallet(
  draft: FinanceWalletDraft,
  walletId?: string
) {
  const name = draft.name.trim();
  if (name.length === 0 || name.length > 80) {
    throw new Error('Nama dompet harus berisi 1 sampai 80 karakter.');
  }
  if (
    !Number.isSafeInteger(draft.openingBalance) ||
    draft.openingBalance < 0 ||
    draft.openingBalance > MAX_IDR_AMOUNT
  ) {
    throw new Error('Saldo awal harus berupa bilangan bulat IDR yang tidak negatif.');
  }

  const supabase = getSupabaseClient();
  if (walletId) {
    const { data, error } = await supabase
      .from('app_wallets')
      .update({ name, opening_balance: draft.openingBalance })
      .eq('id', walletId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      throw new Error('Dompet tidak ditemukan atau tidak dapat diperbarui.');
    }
    return;
  }

  const { data, error } = await supabase
    .from('app_wallets')
    .insert({ name, opening_balance: draft.openingBalance })
    .select('id')
    .single();

  if (error) {
    throw error;
  }
  if (!data?.id) {
    throw new Error('Dompet gagal dibuat. Coba muat ulang data.');
  }
}

export async function setFinanceWalletArchived(walletId: string, isArchived: boolean) {
  const { data, error } = await getSupabaseClient().rpc('set_wallet_archived', {
    p_wallet_id: walletId,
    p_is_archived: isArchived,
  });

  if (error) {
    throw error;
  }
  if (data !== true) {
    throw new Error('Status arsip dompet tidak berhasil diperbarui.');
  }
}

export async function deleteEmptyFinanceWallet(walletId: string) {
  const { data, error } = await getSupabaseClient().rpc('delete_empty_wallet', {
    p_wallet_id: walletId,
  });

  if (error) {
    throw error;
  }
  if (data !== true) {
    throw new Error('Dompet tidak kosong atau tidak dapat dihapus.');
  }
}

function validateTransferDraft(draft: FinanceTransferDraft) {
  if (!draft.fromWalletId || !draft.toWalletId || draft.fromWalletId === draft.toWalletId) {
    throw new Error('Pilih dua dompet yang berbeda untuk transfer.');
  }
  if (
    !Number.isSafeInteger(draft.amount) ||
    draft.amount <= 0 ||
    draft.amount > MAX_IDR_AMOUNT
  ) {
    throw new Error('Jumlah transfer harus berupa bilangan bulat IDR yang lebih dari nol.');
  }
  if (draft.description !== null && draft.description.length > 500) {
    throw new Error('Catatan transfer maksimal 500 karakter.');
  }
  if (!Number.isFinite(Date.parse(draft.occurredAt))) {
    throw new Error('Tanggal transfer tidak valid.');
  }
}

export async function saveFinanceTransfer(
  draft: FinanceTransferDraft,
  transferId: string,
  isEditing = false
) {
  validateTransferDraft(draft);
  const values = {
    from_wallet_id: draft.fromWalletId,
    to_wallet_id: draft.toWalletId,
    amount: draft.amount,
    description: draft.description?.trim() || null,
    occurred_at: draft.occurredAt,
  };
  const supabase = getSupabaseClient();

  if (isEditing) {
    const { data, error } = await supabase
      .from('app_wallet_transfers')
      .update(values)
      .eq('id', transferId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      throw new Error('Transfer tidak ditemukan atau tidak dapat diperbarui.');
    }
    return;
  }

  const { data, error } = await supabase.rpc('create_wallet_transfer', {
    p_transfer_id: transferId,
    p_from_wallet_id: draft.fromWalletId,
    p_to_wallet_id: draft.toWalletId,
    p_amount: draft.amount,
    p_description: values.description,
    p_occurred_at: draft.occurredAt,
  });

  if (error) {
    throw error;
  }
  if (data !== transferId) {
    throw new Error('Transfer tidak berhasil dikonfirmasi oleh server.');
  }
}

export async function deleteFinanceTransfer(transferId: string) {
  const { data, error } = await getSupabaseClient()
    .from('app_wallet_transfers')
    .delete()
    .eq('id', transferId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Transfer tidak ditemukan atau tidak dapat dihapus.');
  }
}

export async function deleteFinanceTransaction(transaction: FinanceTransaction) {
  const { data, error } = await getSupabaseClient()
    .from('app_transactions')
    .delete()
    .eq('id', transaction.id)
    .eq('wallet_id', transaction.walletId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Transaksi tidak ditemukan atau tidak dapat dihapus.');
  }
}
