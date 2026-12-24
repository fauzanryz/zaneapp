import type { TransactionType } from '@/features/finance/types';

export type AssistantTransactionProposal = {
  type: TransactionType;
  amount: number;
  description: string | null;
  occurredDate: string;
  categoryHint: string | null;
};

export type AssistantProposalStatus =
  | 'not_applicable'
  | 'pending'
  | 'confirmed'
  | 'declined';

export type AssistantMessage = {
  id: string;
  requestId: string;
  role: 'user' | 'assistant';
  content: string;
  proposal: AssistantTransactionProposal | null;
  proposalStatus: AssistantProposalStatus;
  transactionId: string | null;
  createdAt: string;
};

export type AssistantExchange = {
  userMessage: AssistantMessage;
  assistantMessage: AssistantMessage;
};
