export type TransactionType = 'income' | 'expense';

export type FinanceWallet = {
  id: string;
  name: string;
  currency: 'IDR';
  openingBalance: number;
  isArchived: boolean;
};

export type FinanceCategory = {
  id: string;
  type: TransactionType;
  name: string;
};

export type FinanceTransaction = {
  id: string;
  walletId: string;
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  description: string | null;
  occurredAt: string;
};

export type FinanceSnapshot = {
  wallets: FinanceWallet[];
  walletBalances: Record<string, number>;
  transfers: FinanceTransfer[];
  categories: FinanceCategory[];
  transactions: FinanceTransaction[];
  balance: number;
  monthIncome: number;
  monthExpense: number;
};

export type TransactionDraft = {
  walletId: string;
  type: TransactionType;
  amount: number;
  categoryId: string | null;
  description: string | null;
  occurredAt: string;
};

export type FinanceWalletDraft = {
  name: string;
  openingBalance: number;
};

export type FinanceTransfer = {
  id: string;
  fromWalletId: string;
  toWalletId: string;
  amount: number;
  description: string | null;
  occurredAt: string;
};

export type FinanceTransferDraft = Omit<FinanceTransfer, 'id'>;

export type FinanceBudget = {
  id: string;
  categoryId: string | null;
  amount: number;
  periodStart: string;
  periodEnd: string;
  carryOver: boolean;
};

export type FinanceBudgetDraft = Omit<FinanceBudget, 'id'>;

export type FinanceBudgetUsage = FinanceBudget & {
  categoryName: string;
  spent: number;
  carryIn: number;
  effectiveLimit: number;
  remaining: number;
};

export type FinanceSavingsGoal = {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null;
};

export type FinanceSavingsGoalDraft = Omit<FinanceSavingsGoal, 'id'>;

export type FinanceRecurringFrequency = 'weekly' | 'monthly' | 'yearly';

export type FinanceRecurringSchedule = {
  id: string;
  walletId: string;
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  description: string | null;
  frequency: FinanceRecurringFrequency;
  startDate: string;
  endDate: string | null;
  nextOccurrence: string | null;
  isActive: boolean;
};

export type FinanceRecurringScheduleDraft = Omit<
  FinanceRecurringSchedule,
  'id' | 'nextOccurrence' | 'isActive'
>;

export type FinanceRecurringResolution = {
  occurrenceStatus: 'created' | 'skipped';
  transactionId: string | null;
  nextOccurrence: string | null;
  scheduleActive: boolean;
};

export type FinanceDebtDirection = 'payable' | 'receivable';

export type FinanceDebt = {
  id: string;
  direction: FinanceDebtDirection;
  counterparty: string;
  amount: number;
  dueDate: string | null;
  note: string | null;
  isSettled: boolean;
};

export type FinanceDebtDraft = Omit<FinanceDebt, 'id' | 'isSettled'>;
