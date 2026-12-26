import type { TransactionType } from '@/features/finance/types';

export type AssistantTransactionProposal = {
  type: TransactionType;
  amount: number;
  description: string | null;
  occurredDate: string;
  categoryHint: string | null;
};

export type AssistantTaskProposal = {
  kind: 'task';
  title: string;
  dueDate: string | null;
};

export type AssistantEventProposal = {
  kind: 'event';
  title: string;
  date: string;
  startTime: string | null;
};

export type AssistantProposal =
  | AssistantTransactionProposal
  | AssistantTaskProposal
  | AssistantEventProposal;

export function isPlannerProposal(
  proposal: AssistantProposal
): proposal is AssistantTaskProposal | AssistantEventProposal {
  return 'kind' in proposal;
}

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
  proposal: AssistantProposal | null;
  proposalStatus: AssistantProposalStatus;
  transactionId: string | null;
  createdAt: string;
};

export type AssistantExchange = {
  userMessage: AssistantMessage;
  assistantMessage: AssistantMessage;
};
