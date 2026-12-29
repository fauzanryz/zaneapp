import * as Crypto from 'expo-crypto';
import { FunctionsHttpError } from '@supabase/supabase-js';

import { getSupabaseClient } from '@/lib/supabase';
import { toLocalNoonIsoDate } from '@/features/finance/format';
import type {
  AssistantEventProposal,
  AssistantExchange,
  AssistantMessage,
  AssistantProposal,
  AssistantTaskProposal,
  AssistantTransactionProposal,
} from '@/features/assistant/types';
import { savePlannerEvent } from '@/features/planner/event-service';
import { savePlannerTask } from '@/features/planner/planner-service';
import type { TransactionDraft, TransactionType } from '@/features/finance/types';

export const AI_DISCLOSURE_VERSION = '2026-12-29';
export const AI_DAILY_LIMIT = 10;

const MAX_IDR_AMOUNT = 999_999_999_999;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readRequiredString(value: unknown, label: string) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Data ${label} dari Asisten AI tidak valid.`);
  }
  return value;
}

function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseProposal(value: unknown): AssistantProposal | null {
  if (value === null) {
    return null;
  }
  if (!isRecord(value)) {
    throw new Error('Draft transaksi dari Asisten AI tidak valid.');
  }

  if (value.kind === 'task') {
    const title = typeof value.title === 'string' ? value.title.trim() : '';
    const dueDate = value.dueDate === null || value.dueDate === undefined ? null : value.dueDate;
    if (
      title.length === 0 ||
      title.length > 80 ||
      (dueDate !== null && !isValidDateKey(dueDate))
    ) {
      throw new Error('Usulan tugas dari Asisten AI tidak lolos validasi.');
    }
    return { kind: 'task', title, dueDate };
  }

  if (value.kind === 'event') {
    const title = typeof value.title === 'string' ? value.title.trim() : '';
    const date = value.date;
    const startTime = value.startTime === null || value.startTime === undefined ? null : value.startTime;
    if (
      title.length === 0 ||
      title.length > 80 ||
      !isValidDateKey(date) ||
      (startTime !== null &&
        (typeof startTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)))
    ) {
      throw new Error('Usulan agenda dari Asisten AI tidak lolos validasi.');
    }
    return { kind: 'event', title, date, startTime };
  }

  const type = value.type;
  const amount = value.amount;
  const description = value.description;
  const occurredDate = value.occurredDate;
  const categoryHint = value.categoryHint;
  if (
    (type !== 'income' && type !== 'expense') ||
    typeof amount !== 'number' ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > MAX_IDR_AMOUNT ||
    (description !== null &&
      (typeof description !== 'string' || description.length > 500)) ||
    typeof occurredDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(occurredDate) ||
    (categoryHint !== null &&
      (typeof categoryHint !== 'string' || categoryHint.length > 60))
  ) {
    throw new Error('Draft transaksi dari Asisten AI tidak lolos validasi.');
  }

  const [year, month, day] = occurredDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error('Tanggal draft dari Asisten AI tidak valid.');
  }

  return { type, amount, description, occurredDate, categoryHint };
}

function parseMessage(value: unknown): AssistantMessage {
  if (!isRecord(value)) {
    throw new Error('Riwayat Asisten AI tidak valid.');
  }
  const role = value.role;
  const proposalStatus = value.proposal_status ?? value.proposalStatus;
  const transactionId = value.transaction_id ?? value.transactionId;
  const createdAt = value.created_at ?? value.createdAt;

  if (
    (role !== 'user' && role !== 'assistant') ||
    typeof value.content !== 'string' ||
    value.content.length > 1000 ||
    (proposalStatus !== 'not_applicable' &&
      proposalStatus !== 'pending' &&
      proposalStatus !== 'confirmed' &&
      proposalStatus !== 'declined') ||
    (transactionId !== null && typeof transactionId !== 'string') ||
    typeof createdAt !== 'string' ||
    !Number.isFinite(Date.parse(createdAt))
  ) {
    throw new Error('Riwayat Asisten AI tidak lolos validasi.');
  }

  return {
    id: readRequiredString(value.id, 'id pesan'),
    requestId: readRequiredString(value.request_id ?? value.requestId, 'id permintaan'),
    role,
    content: readRequiredString(value.content, 'isi pesan'),
    proposal: parseProposal(value.proposal),
    proposalStatus,
    transactionId,
    createdAt,
  };
}

function parseUnifiedExchange(value: unknown): AssistantExchange {
  if (!isRecord(value)) {
    throw new Error('Jawaban Asisten AI tidak valid.');
  }
  const userMessage = parseMessage(value.userMessage);
  const assistantMessage = parseMessage(value.assistantMessage);
  if (
    userMessage.role !== 'user' ||
    assistantMessage.role !== 'assistant' ||
    userMessage.requestId !== assistantMessage.requestId
  ) {
    throw new Error('Urutan pesan Asisten AI tidak valid.');
  }
  return { userMessage, assistantMessage };
}

function parseMessageLenient(value: unknown): AssistantMessage | null {
  if (!isRecord(value)) {
    return null;
  }
  const role = value.role;
  const content = value.content;
  if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') {
    return null;
  }
  const proposalStatus = value.proposal_status ?? value.proposalStatus;
  const transactionId = value.transaction_id ?? value.transactionId;
  const createdAt = value.created_at ?? value.createdAt;
  let proposal: AssistantProposal | null = null;
  try {
    proposal = parseProposal(value.proposal);
  } catch {
    proposal = null;
  }
  return {
    id: typeof value.id === 'string' ? value.id : `${role}-${String(createdAt ?? Date.now())}`,
    requestId:
      typeof (value.request_id ?? value.requestId) === 'string'
        ? String(value.request_id ?? value.requestId)
        : 'unknown',
    role,
    content: content.slice(0, 4000),
    proposal,
    proposalStatus:
      proposalStatus === 'pending' ||
      proposalStatus === 'confirmed' ||
      proposalStatus === 'declined'
        ? proposalStatus
        : 'not_applicable',
    transactionId: typeof transactionId === 'string' ? transactionId : null,
    createdAt:
      typeof createdAt === 'string' && Number.isFinite(Date.parse(createdAt))
        ? createdAt
        : new Date().toISOString(),
  };
}

async function getFunctionError(error: unknown) {
  if (error instanceof FunctionsHttpError && error.context instanceof Response) {
    try {
      const body: unknown = await error.context.clone().json();
      if (isRecord(body) && typeof body.error === 'string') {
        return new Error(body.error);
      }
    } catch {
      return new Error('Asisten AI gagal memproses pesan. Coba lagi nanti.');
    }
  }
  return error instanceof Error
    ? error
    : new Error('Asisten AI gagal memproses pesan. Coba lagi nanti.');
}

export async function loadOrCreateAssistantConversation() {
  const supabase = getSupabaseClient();
  const { data: existing, error: loadError } = await supabase
    .from('app_ai_conversations')
    .select('id')
    .maybeSingle();

  if (loadError) {
    throw loadError;
  }
  if (existing) {
    return existing.id;
  }

  const { data, error: createError } = await supabase
    .from('app_ai_conversations')
    .insert({})
    .select('id')
    .single();

  if (!createError) {
    return data.id;
  }
  if (createError.code !== '23505') {
    throw createError;
  }

  const { data: concurrent, error: retryError } = await supabase
    .from('app_ai_conversations')
    .select('id')
    .maybeSingle();
  if (retryError) {
    throw retryError;
  }
  if (!concurrent) {
    throw new Error('Percakapan Asisten AI gagal dibuat. Coba muat ulang.');
  }
  return concurrent.id;
}

export async function loadAssistantMessages(conversationId: string) {
  const { data, error } = await getSupabaseClient()
    .from('app_ai_messages')
    .select(
      'id, request_id, role, content, proposal, proposal_status, transaction_id, created_at'
    )
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true });

  if (error) {
    throw error;
  }
  const messages: AssistantMessage[] = [];
  for (const row of data) {
    try {
      messages.push(parseMessage(row));
    } catch (parseError) {
      // Tampilkan pesan yang tersimpan walau metadata usulan tidak valid.
      console.warn('Pesan Asisten AI dilewati:', parseError);
      const fallback = parseMessageLenient(row);
      if (fallback) {
        messages.push(fallback);
      }
    }
  }
  return messages;
}

export async function sendAssistantMessage(
  conversationId: string,
  prompt: string
): Promise<AssistantExchange> {
  const { data, error } = await getSupabaseClient().functions.invoke<unknown>(
    'ai-unified',
    {
      body: {
        conversationId,
        requestId: Crypto.randomUUID(),
        prompt,
        disclosureVersion: AI_DISCLOSURE_VERSION,
      },
      timeout: 30_000,
    }
  );
  if (error) {
    throw await getFunctionError(error);
  }
  return parseUnifiedExchange(data);
}

export async function confirmAssistantTransaction(
  messageId: string,
  draft: TransactionDraft
) {
  const { data, error } = await getSupabaseClient().rpc(
    'confirm_ai_transaction_proposal',
    {
      p_message_id: messageId,
      p_wallet_id: draft.walletId,
      p_type: draft.type,
      p_amount: draft.amount,
      p_category_id: draft.categoryId,
      p_description: draft.description,
      p_occurred_at: draft.occurredAt,
    }
  );

  if (error) {
    throw error;
  }
  if (typeof data !== 'string' || data.length === 0) {
    throw new Error('Konfirmasi transaksi AI tidak diterima oleh server.');
  }
  return data;
}

export async function declineAssistantProposal(messageId: string) {
  const { data, error } = await getSupabaseClient().rpc(
    'decline_ai_transaction_proposal',
    { p_message_id: messageId }
  );

  if (error) {
    throw error;
  }
  if (data !== true) {
    throw new Error('Usulan transaksi AI gagal ditolak.');
  }
}

export async function deleteAssistantConversation(conversationId: string) {
  const { data, error } = await getSupabaseClient()
    .from('app_ai_conversations')
    .delete()
    .eq('id', conversationId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Riwayat Asisten AI tidak ditemukan atau gagal dihapus.');
  }
}

export function getProposalCategoryId(
  proposal: AssistantTransactionProposal,
  categories: { id: string; type: TransactionType; name: string }[]
) {
  const hint = proposal.categoryHint?.toLocaleLowerCase('id-ID');
  if (!hint) {
    return null;
  }
  return (
    categories.find(
      (category) =>
        category.type === proposal.type &&
        category.name.toLocaleLowerCase('id-ID') === hint
    )?.id ?? null
  );
}

export function toAssistantDraft(
  proposal: AssistantTransactionProposal,
  walletId: string,
  categoryId: string | null
): TransactionDraft {
  const occurredAt = toLocalNoonIsoDate(proposal.occurredDate);
  if (!occurredAt) {
    throw new Error('Tanggal draft Asisten AI tidak valid.');
  }
  return {
    walletId,
    type: proposal.type,
    amount: proposal.amount,
    categoryId,
    description: proposal.description,
    occurredAt,
  };
}


export async function loadAiDailyUsage(): Promise<number> {
  const { data, error } = await getSupabaseClient().rpc('get_ai_usage_today');
  if (error) {
    throw error;
  }
  if (typeof data !== 'number' || !Number.isInteger(data) || data < 0 || data > AI_DAILY_LIMIT) {
    throw new Error('Data pemakaian Asisten AI tidak valid.');
  }
  return data;
}

async function confirmPlannerProposal(messageId: string) {
  const { data, error } = await getSupabaseClient().rpc('confirm_ai_planner_proposal', {
    p_message_id: messageId,
  });
  if (error) {
    throw error;
  }
  if (data !== true) {
    throw new Error('Usulan planner tidak ditemukan atau sudah diproses.');
  }
}

export async function confirmAssistantTaskProposal(
  messageId: string,
  proposal: AssistantTaskProposal
) {
  await savePlannerTask({
    title: proposal.title,
    description: null,
    status: 'todo',
    priority: 'medium',
    dueDate: proposal.dueDate,
    reminderAt: null,
    reminderTime: null,
    reminderTimezone: null,
  });
  await confirmPlannerProposal(messageId);
}

export async function confirmAssistantEventProposal(
  messageId: string,
  proposal: AssistantEventProposal
) {
  await savePlannerEvent({
    title: proposal.title,
    note: null,
    eventDate: proposal.date,
    startTime: proposal.startTime,
    endTime: null,
    recurrence: 'none',
    recurrenceUntil: null,
    reminderMinutesBefore: null,
  });
  await confirmPlannerProposal(messageId);
}
