import type { FinanceDebt } from '@/features/finance/types';

export type DebtSummary = {
  payableTotal: number;
  receivableTotal: number;
  unsettledCount: number;
  overdueCount: number;
};

export function isDebtOverdue(debt: FinanceDebt, today: string) {
  return !debt.isSettled && debt.dueDate !== null && debt.dueDate < today;
}

export function summarizeDebts(debts: FinanceDebt[], today: string): DebtSummary {
  return debts.reduce<DebtSummary>(
    (summary, debt) => {
      if (debt.isSettled) {
        return summary;
      }
      return {
        payableTotal:
          debt.direction === 'payable' ? summary.payableTotal + debt.amount : summary.payableTotal,
        receivableTotal:
          debt.direction === 'receivable'
            ? summary.receivableTotal + debt.amount
            : summary.receivableTotal,
        unsettledCount: summary.unsettledCount + 1,
        overdueCount: summary.overdueCount + (isDebtOverdue(debt, today) ? 1 : 0),
      };
    },
    { payableTotal: 0, receivableTotal: 0, unsettledCount: 0, overdueCount: 0 }
  );
}
