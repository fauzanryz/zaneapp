export const MAX_PROMPT_LENGTH = 1000;
export const MAX_IDR_AMOUNT = 999_999_999_999;

export type TransactionProposal = {
  type: 'income' | 'expense';
  amount: number;
  description: string | null;
  occurredDate: string;
  categoryHint: string | null;
};

export type PlannerTaskProposal = {
  kind: 'task';
  title: string;
  dueDate: string | null;
};

export type PlannerEventProposal = {
  kind: 'event';
  title: string;
  date: string;
  startTime: string | null;
};

export type AssistantProposal = TransactionProposal | PlannerTaskProposal | PlannerEventProposal;

export type AssistantModelResult =
  | { type: 'transaction'; reply: string; proposal: TransactionProposal | null }
  | { type: 'task'; reply: string; proposal: PlannerTaskProposal | null }
  | { type: 'event'; reply: string; proposal: PlannerEventProposal | null }
  | { type: 'chat'; reply: string; proposal: null };

export type ModelResponseMetadata = {
  candidateCount: number;
  promptBlockReason: string | null;
  finishReason: string | null;
};

export type AssistantRequest = {
  conversationId: string;
  requestId: string;
  prompt: string;
};

type ModelTransactionType = TransactionProposal['type'] | 'unknown';

type ModelResponse = {
  intent: 'transaction' | 'chat' | 'task' | 'event';
  reply: string;
  transactionType: ModelTransactionType;
  amount: number;
  description: string;
  occurredDate: string;
  categoryHint: string;
  taskTitle: string;
  taskDueDate: string;
  eventTitle: string;
  eventDate: string;
  eventStartTime: string;
};

function isValidTimeKey(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  );
}

export function isValidDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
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

export function parseAssistantRequest(value: unknown): AssistantRequest {
  if (!isRecord(value)) {
    throw new Error('Format permintaan tidak valid.');
  }
  const allowedFields = new Set([
    'conversationId',
    'requestId',
    'prompt',
    'disclosureVersion',
  ]);
  if (Object.keys(value).some((key) => !allowedFields.has(key))) {
    throw new Error('Permintaan berisi kolom yang tidak didukung.');
  }
  if (!isUuid(value.conversationId) || !isUuid(value.requestId)) {
    throw new Error('Identitas percakapan tidak valid.');
  }
  if (typeof value.prompt !== 'string') {
    throw new Error('Pesan harus berupa teks.');
  }
  const prompt = value.prompt.trim();
  if (prompt.length === 0 || prompt.length > MAX_PROMPT_LENGTH) {
    throw new Error('Pesan harus berisi 1 sampai 1000 karakter.');
  }
  return {
    conversationId: value.conversationId,
    requestId: value.requestId,
    prompt,
  };
}

export function parseUnifiedModelResult(value: unknown, today: string): AssistantModelResult {
  if (!isRecord(value)) {
    throw new Error('Format jawaban AI tidak valid.');
  }
  const allowedFields = new Set([
    'intent',
    'reply',
    'transactionType',
    'amount',
    'description',
    'occurredDate',
    'categoryHint',
    'taskTitle',
    'taskDueDate',
    'eventTitle',
    'eventDate',
    'eventStartTime',
  ]);
  if (Object.keys(value).some((key) => !allowedFields.has(key))) {
    throw new Error('Jawaban AI berisi kolom yang tidak didukung.');
  }

  const intent = value.intent;
  const reply = typeof value.reply === 'string' ? value.reply.trim() : '';
  const transactionType = value.transactionType;
  const amount = value.amount;
  const description = value.description;
  const occurredDate = value.occurredDate;
  const categoryHint = value.categoryHint;
  const taskTitle = typeof value.taskTitle === 'string' ? value.taskTitle.trim() : '';
  const taskDueDate = typeof value.taskDueDate === 'string' ? value.taskDueDate.trim() : '';
  const eventTitle = typeof value.eventTitle === 'string' ? value.eventTitle.trim() : '';
  const eventDate = typeof value.eventDate === 'string' ? value.eventDate.trim() : '';
  const eventStartTime = typeof value.eventStartTime === 'string' ? value.eventStartTime.trim() : '';

  if (
    (intent !== 'transaction' && intent !== 'chat' && intent !== 'task' && intent !== 'event') ||
    reply.length === 0 ||
    reply.length > 1000 ||
    (transactionType !== 'income' &&
      transactionType !== 'expense' &&
      transactionType !== 'unknown') ||
    typeof amount !== 'number' ||
    !Number.isSafeInteger(amount) ||
    amount < 0 ||
    amount > MAX_IDR_AMOUNT ||
    typeof description !== 'string' ||
    description.length > 500 ||
    typeof occurredDate !== 'string' ||
    (occurredDate !== '' && !isValidDateKey(occurredDate)) ||
    typeof categoryHint !== 'string' ||
    categoryHint.length > 60 ||
    taskTitle.length > 80 ||
    (taskDueDate !== '' && !isValidDateKey(taskDueDate)) ||
    eventTitle.length > 80 ||
    (eventDate !== '' && !isValidDateKey(eventDate)) ||
    (eventStartTime !== '' && !isValidTimeKey(eventStartTime)) ||
    !isValidDateKey(today)
  ) {
    throw new Error('Jawaban AI tidak lolos validasi.');
  }

  const parsed: ModelResponse = {
    intent,
    reply,
    transactionType,
    amount,
    description,
    occurredDate,
    categoryHint,
  };

  if (parsed.intent === 'chat') {
    return { type: 'chat', reply: parsed.reply, proposal: null };
  }

  if (parsed.intent === 'task') {
    if (taskTitle.length === 0) {
      return { type: 'task', reply: parsed.reply, proposal: null };
    }
    return {
      type: 'task',
      reply: parsed.reply,
      proposal: { kind: 'task', title: taskTitle, dueDate: taskDueDate || null },
    };
  }

  if (parsed.intent === 'event') {
    if (eventTitle.length === 0 || eventDate === '') {
      return { type: 'event', reply: parsed.reply, proposal: null };
    }
    return {
      type: 'event',
      reply: parsed.reply,
      proposal: {
        kind: 'event',
        title: eventTitle,
        date: eventDate,
        startTime: eventStartTime || null,
      },
    };
  }

  // intent === 'transaction'
  if (parsed.transactionType === 'unknown' || parsed.amount === 0) {
    return { type: 'transaction', reply: parsed.reply, proposal: null };
  }

  return {
    type: 'transaction',
    reply: parsed.reply,
    proposal: {
      type: parsed.transactionType,
      amount: parsed.amount,
      description: parsed.description.trim() || null,
      occurredDate: parsed.occurredDate || today,
      categoryHint: parsed.categoryHint.trim() || null,
    },
  };
}

export function isRecordValue(value: unknown): value is Record<string, unknown> {
  return isRecord(value);
}

export function getModelResponseMetadata(value: unknown): ModelResponseMetadata {
  if (!isRecord(value)) {
    return { candidateCount: 0, promptBlockReason: null, finishReason: null };
  }

  const promptFeedback = isRecord(value.promptFeedback) ? value.promptFeedback : null;
  const candidates = Array.isArray(value.candidates) ? value.candidates : [];
  const firstCandidate = isRecord(candidates[0]) ? candidates[0] : null;
  const promptBlockReason = promptFeedback?.blockReason;
  const finishReason = firstCandidate?.finishReason;

  return {
    candidateCount: candidates.length,
    promptBlockReason:
      typeof promptBlockReason === 'string' ? promptBlockReason.slice(0, 40) : null,
    finishReason: typeof finishReason === 'string' ? finishReason.slice(0, 40) : null,
  };
}

export function getUserIdFromClaims(value: unknown) {
  if (!isRecord(value)) {
    return null;
  }
  const userId = value.id;
  return typeof userId === 'string' && userId.length > 0 ? userId : null;
}