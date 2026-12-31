import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';

import {
  getUserIdFromClaims,
  isRecordValue,
  isValidDateKey,
  parseAssistantRequest,
  parseUnifiedModelResult,
} from '../_shared/ai-unified.ts';

const DISCLOSURE_VERSION = '2026-12-29';
const OPENROUTER_MODEL_FALLBACKS = [
  'z-ai/glm-5.3:free',
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3.5-super-vl:free',
];
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MAX_REQUEST_BODY_LENGTH = 8192;
const MAX_PROVIDER_RESPONSE_LENGTH = 64_000;
const REQUEST_TIMEOUT_MS = 20_000;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};

const responseSchema = {
  type: 'OBJECT',
  required: [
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
  ],
  properties: {
    intent: { type: 'STRING', enum: ['transaction', 'chat', 'task', 'event'] },
    reply: { type: 'STRING' },
    transactionType: { type: 'STRING', enum: ['income', 'expense', 'unknown'] },
    amount: { type: 'INTEGER' },
    description: { type: 'STRING' },
    occurredDate: { type: 'STRING' },
    categoryHint: { type: 'STRING' },
    taskTitle: { type: 'STRING' },
    taskDueDate: { type: 'STRING' },
    eventTitle: { type: 'STRING' },
    eventDate: { type: 'STRING' },
    eventStartTime: { type: 'STRING' },
  },
};

function jsonResponse(body: unknown, status = 200) {
  return Response.json(body, { status, headers: CORS_HEADERS });
}

function getJakartaDate() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  if (!year || !month || !day) {
    throw new Error('Current Jakarta date is unavailable.');
  }
  return `${year}-${month}-${day}`;
}

function toClientMessage(value: Record<string, unknown>) {
  return {
    id: value.id,
    requestId: value.request_id,
    role: value.role,
    content: value.content,
    proposal: value.proposal,
    proposalStatus: value.proposal_status,
    transactionId: value.transaction_id,
    createdAt: value.created_at,
  };
}

function extractModelText(value: unknown) {
  if (!isRecordValue(value) || !Array.isArray(value.choices)) {
    return null;
  }
  const choice = value.choices[0];
  if (!isRecordValue(choice) || !isRecordValue(choice.message)) {
    return null;
  }
  const content = choice.message.content;
  if (typeof content === 'string') {
    return content.trim().length > 0 ? content : null;
  }
  if (Array.isArray(content)) {
    const text = content
      .filter(isRecordValue)
      .map((part) => part.text)
      .filter((part): part is string => typeof part === 'string')
      .join('');
    return text.trim().length > 0 ? text : null;
  }
  return null;
}

function extractJsonObject(text: string) {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end > start) {
    cleaned = cleaned.slice(start, end + 1);
  }
  return cleaned;
}

function getProviderFinishReason(value: unknown) {
  if (!isRecordValue(value) || !Array.isArray(value.choices)) {
    return null;
  }
  const choice = value.choices[0];
  if (!isRecordValue(choice)) {
    return null;
  }
  return typeof choice.finish_reason === 'string' ? choice.finish_reason : null;
}

async function findSavedExchange(
  lookupMessage: (
    role: 'user' | 'assistant'
  ) => Promise<{ data: unknown; error: { code?: string } | null }>,
  prompt: string
) {
  const userResult = await lookupMessage('user');
  if (userResult.error) {
    return { error: true as const };
  }
  const userMessage = userResult.data;
  if (!userMessage) {
    return { exchange: null, error: false as const };
  }
  if (!isRecordValue(userMessage)) {
    return { error: true as const };
  }
  if (userMessage.content !== prompt) {
    return { conflict: true as const };
  }

  const assistantResult = await lookupMessage('assistant');
  if (assistantResult.error || !isRecordValue(assistantResult.data)) {
    return { error: true as const };
  }
  return {
    exchange: {
      userMessage: toClientMessage(userMessage),
      assistantMessage: toClientMessage(assistantResult.data),
    },
    error: false as const,
  };
}

const MAX_SNAPSHOT_TRANSACTIONS = 40;

type FinanceSnapshot = {
  today: string;
  monthStart: string;
  monthIncome: number;
  monthExpense: number;
  categoryThisMonth: { name: string; type: string; total: number }[];
  monthlyTrend: { month: string; income: number; expense: number }[];
  recentTransactions: {
    date: string;
    type: string;
    amount: number;
    category: string | null;
    description: string | null;
  }[];
};

async function buildFinanceSnapshot(
  supabaseAdmin: {
    from: (table: string) => {
      select: (columns: string) => {
        eq: (column: string, value: string) => {
          order: (
            column: string,
            options: { ascending: boolean }
          ) => { limit: (count: number) => Promise<{ data: unknown; error: unknown }> };
        };
      };
    };
  },
  userId: string,
  today: string
): Promise<FinanceSnapshot> {
  const monthStart = `${today.slice(0, 8)}01`;
  const [transactionsResult, categoriesResult] = await Promise.all([
    supabaseAdmin
      .from('app_transactions')
      .select('type, amount, occurred_at, description, category_id')
      .eq('user_id', userId)
      .order('occurred_at', { ascending: false })
      .limit(400),
    supabaseAdmin
      .from('app_categories')
      .select('id, name')
      .eq('user_id', userId)
      .order('name', { ascending: true })
      .limit(200),
  ]);

  if (transactionsResult.error) {
    console.error('Finance snapshot transactions query failed', transactionsResult.error);
  }
  if (categoriesResult.error) {
    console.error('Finance snapshot categories query failed', categoriesResult.error);
  }
  const transactions = Array.isArray(transactionsResult.data)
    ? transactionsResult.data.filter(isRecordValue)
    : [];
  const categories = Array.isArray(categoriesResult.data)
    ? categoriesResult.data.filter(isRecordValue)
    : [];
  const categoryNames = new Map<string, string>();
  for (const row of categories) {
    if (typeof row.id === 'string' && typeof row.name === 'string') {
      categoryNames.set(row.id, row.name);
    }
  }

  let monthIncome = 0;
  let monthExpense = 0;
  const categoryTotals = new Map<string, { name: string; type: string; total: number }>();
  const monthTotals = new Map<string, { income: number; expense: number }>();
  const recentTransactions: FinanceSnapshot['recentTransactions'] = [];

  for (const row of transactions) {
    const type = row.type === 'income' || row.type === 'expense' ? row.type : null;
    const amount = typeof row.amount === 'number' ? row.amount : Number(row.amount);
    const occurredAt = typeof row.occurred_at === 'string' ? row.occurred_at : '';
    const dateKey = occurredAt.slice(0, 10);
    if (type === null || !Number.isFinite(amount) || !isValidDateKey(dateKey)) {
      continue;
    }
    const categoryName =
      typeof row.category_id === 'string' ? categoryNames.get(row.category_id) ?? null : null;

    if (dateKey >= monthStart && dateKey <= today) {
      if (type === 'income') {
        monthIncome += amount;
      } else {
        monthExpense += amount;
      }
      const key = `${type}:${categoryName ?? 'Tanpa kategori'}`;
      const existing = categoryTotals.get(key) ?? {
        name: categoryName ?? 'Tanpa kategori',
        type,
        total: 0,
      };
      existing.total += amount;
      categoryTotals.set(key, existing);
    }

    const monthKey = dateKey.slice(0, 7);
    const monthEntry = monthTotals.get(monthKey) ?? { income: 0, expense: 0 };
    if (type === 'income') {
      monthEntry.income += amount;
    } else {
      monthEntry.expense += amount;
    }
    monthTotals.set(monthKey, monthEntry);

    if (recentTransactions.length < MAX_SNAPSHOT_TRANSACTIONS) {
      recentTransactions.push({
        date: dateKey,
        type,
        amount,
        category: categoryName,
        description: typeof row.description === 'string' ? row.description.slice(0, 80) : null,
      });
    }
  }

  return {
    today,
    monthStart,
    monthIncome,
    monthExpense,
    categoryThisMonth: [...categoryTotals.values()].sort((left, right) => right.total - left.total),
    monthlyTrend: [...monthTotals.entries()]
      .sort((left, right) => (left[0] < right[0] ? -1 : 1))
      .slice(-6)
      .map(([month, totals]) => ({ month, ...totals })),
    recentTransactions,
  };
}

const authenticatedHandler = withSupabase(
  { auth: 'user' },
  async (request, context) => {
    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Metode permintaan tidak didukung.' }, 405);
    }

    const rawBody = await request.text();
    if (rawBody.length > MAX_REQUEST_BODY_LENGTH) {
      return jsonResponse({ error: 'Permintaan terlalu besar.' }, 413);
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: 'Format pesan tidak valid.' }, 400);
    }

    let input;
    try {
      input = parseAssistantRequest(body);
    } catch (error) {
      return jsonResponse(
        { error: error instanceof Error ? error.message : 'Pesan tidak valid.' },
        400
      );
    }

    if (!isRecordValue(body) || body.disclosureVersion !== DISCLOSURE_VERSION) {
      return jsonResponse(
        { error: 'Pemberitahuan penggunaan AI sudah diperbarui. Muat ulang aplikasi.' },
        403
      );
    }

    const userId = getUserIdFromClaims(context.userClaims);
    if (!userId) {
      return jsonResponse({ error: 'Sesi login tidak valid. Silakan masuk kembali.' }, 401);
    }

    const { data: conversation, error: conversationError } = await context.supabaseAdmin
      .from('app_ai_conversations')
      .select('id')
      .eq('id', input.conversationId)
      .eq('user_id', userId)
      .maybeSingle();

    if (conversationError) {
      console.error('AI conversation authorization query failed', conversationError.code);
      return jsonResponse({ error: 'Percakapan tidak dapat diperiksa. Coba lagi.' }, 500);
    }
    if (!conversation) {
      return jsonResponse({ error: 'Percakapan tidak ditemukan.' }, 404);
    }

    const apiKey = Deno.env.get('OPENROUTER_API_KEY')?.trim();
    if (!apiKey) {
      return jsonResponse(
        { error: 'Asisten AI belum dikonfigurasi oleh pengelola aplikasi.' },
        503
      );
    }

    const lookupMessage = (role: 'user' | 'assistant') =>
      context.supabaseAdmin
        .from('app_ai_messages')
        .select(
          'id, request_id, role, content, proposal, proposal_status, transaction_id, created_at'
        )
        .eq('conversation_id', input.conversationId)
        .eq('request_id', input.requestId)
        .eq('role', role)
        .maybeSingle();
    const existing = await findSavedExchange(lookupMessage, input.prompt);
    if ('error' in existing && existing.error) {
      return jsonResponse({ error: 'Riwayat pesan tidak dapat dimuat. Coba lagi.' }, 500);
    }
    if ('conflict' in existing && existing.conflict) {
      return jsonResponse({ error: 'ID permintaan sudah digunakan untuk pesan lain.' }, 409);
    }
    if ('exchange' in existing && existing.exchange) {
      return jsonResponse(existing.exchange);
    }

    const configuredModels = (Deno.env.get('OPENROUTER_MODEL') ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)
      .slice(0, 3);
    const models = Array.from(new Set([...configuredModels, ...OPENROUTER_MODEL_FALLBACKS])).slice(0, 4);
    if (models.some((model) => !/^[a-zA-Z0-9._:/-]+$/.test(model))) {
      return jsonResponse({ error: 'Model AI belum dikonfigurasi dengan benar.' }, 503);
    }

    const { data: requestCount, error: quotaError } =
      await context.supabaseAdmin.rpc('consume_ai_daily_request', {
        p_user_id: userId,
      });
    if (quotaError) {
      console.error('AI daily quota check failed', quotaError.code);
      return jsonResponse({ error: 'Kuota AI tidak dapat diperiksa. Coba lagi nanti.' }, 500);
    }
    if (typeof requestCount !== 'number' || requestCount === 0) {
      return jsonResponse(
        { error: 'Batas 10 pesan AI hari ini sudah tercapai. Coba lagi besok.' },
        429
      );
    }

    const today = getJakartaDate();
    let snapshotText = '';
    try {
      const snapshot = await buildFinanceSnapshot(
        context.supabaseAdmin as unknown as Parameters<typeof buildFinanceSnapshot>[0],
        userId,
        today
      );
      snapshotText = ` DATA_PENGGUNA (JSON, milik pengguna yang sedang bertanya): ${JSON.stringify(snapshot)}`;
      console.log('Finance snapshot', {
        transactions: snapshot.recentTransactions.length,
        monthIncome: snapshot.monthIncome,
        monthExpense: snapshot.monthExpense,
      });
    } catch (snapshotError) {
      console.error(
        'Finance snapshot failed',
        snapshotError instanceof Error ? snapshotError.name : 'UnknownError'
      );
    }

    const systemInstruction = [
      'Kamu adalah ZaneApp Assistant — asisten pribadi yang bisa:',
      '1. Membantu mencatat transaksi keuangan (pemasukan/pengeluaran)',
      '2. Menjawab pertanyaan umum, memberi informasi, bercakap santai',
      '',
      'ATURAN:',
      '- Jika user ingin catat uang masuk/keluar → mode TRANSAKSI: balas JSON schema transaksi',
      '- Jika user nanya hal lain (cuaca, tips, penjelasan, curhat, dll) → mode CHAT: balas teks bebas',
      '- Jika pengguna minta dibuatkan tugas (planner) → mode TASK: isi taskTitle dan taskDueDate (YYYY-MM-DD atau string kosong).',
      '- Jika pengguna minta dibuatkan acara/agenda → mode EVENT: isi eventTitle, eventDate (YYYY-MM-DD), eventStartTime (HH:MM atau string kosong).',
      '- Tugas dan acara hanya usulan draft; pengguna tetap mengonfirmasi sebelum disimpan.',
      '- Pertanyaan tentang data keuangan, analisa pengeluaran, pencarian transaksi, atau ringkasan laporan dijawab HANYA dari DATA_PENGGUNA di bawah. Jangan mengarang angka atau transaksi.',
      '- Jika DATA_PENGGUNA kosong atau tidak memuat jawabannya, katakan datanya belum tercatat di aplikasi.',
      '- Saat menyebut angka, pakai format rupiah Indonesia yang ringkas.',
      `Tanggal hari ini di zona waktu Asia/Jakarta adalah ${today}. Gunakan tanggal ini jika pengguna tidak menyebut tanggal, dan tafsirkan tanggal relatif terhadap tanggal tersebut.`,
      'Isi occurredDate dengan tanggal kalender YYYY-MM-DD yang valid.',
      'Balas dalam Bahasa Indonesia secara singkat.',
      'Balas HANYA satu objek JSON valid tanpa markdown/teks lain dengan key: intent ("transaction"|"chat"|"task"|"event"), reply (string jawaban), transactionType ("income"|"expense"|"unknown"), amount (integer rupiah, 0 jika tidak ada), description (string atau ""), occurredDate ("YYYY-MM-DD" atau ""), categoryHint (string atau ""), taskTitle (string atau ""), taskDueDate ("YYYY-MM-DD" atau ""), eventTitle (string atau ""), eventDate ("YYYY-MM-DD" atau ""), eventStartTime ("HH:MM" atau "").',
      snapshotText,
    ].join(' ');

    let successBody: unknown = null;
    let sawRateLimit = false;
    let sawTimeout = false;
    let sawFiltered = false;
    let sawTruncated = false;

    for (const model of models) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      const requestStartedAt = Date.now();
      let providerResponse: Response;
      try {
        providerResponse = await fetch(OPENROUTER_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'X-Title': 'ZaneApp',
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: input.prompt },
            ],
            response_format: { type: 'json_object' },
            max_tokens: 2048,
            temperature: 0.2,
          }),
          signal: controller.signal,
        });
      } catch (error) {
        sawTimeout = controller.signal.aborted;
        console.warn('AI provider fetch failed', {
          model,
          failureType: sawTimeout ? 'timeout' : 'network',
          errorName: error instanceof Error ? error.name : 'UnknownError',
          elapsedMs: Date.now() - requestStartedAt,
        });
        continue;
      } finally {
        clearTimeout(timeout);
      }

      if (providerResponse.status === 429) {
        sawRateLimit = true;
        continue;
      }
      if (!providerResponse.ok) {
        const failureText = await providerResponse.text().catch(() => '');
        console.error(
          'AI provider request failed',
          providerResponse.status,
          model,
          failureText.slice(0, 200)
        );
        continue;
      }

      const providerText = await providerResponse.text();
      if (providerText.length > MAX_PROVIDER_RESPONSE_LENGTH) {
        continue;
      }

      let providerBody: unknown;
      try {
        providerBody = JSON.parse(providerText);
      } catch {
        continue;
      }

      const modelText = extractModelText(providerBody);
      if (!modelText) {
        const finishReason = getProviderFinishReason(providerBody);
        console.warn('AI provider returned no usable text', { model, finishReason });
        if (finishReason === 'content_filter') {
          sawFiltered = true;
        } else if (finishReason === 'length') {
          sawTruncated = true;
        }
        continue;
      }

      successBody = providerBody;
      break;
    }

    if (!successBody) {
      if (sawFiltered) {
        return jsonResponse(
          { error: 'Layanan AI tidak dapat memproses pesan ini. Coba ubah kalimatnya.' },
          422
        );
      }
      if (sawRateLimit) {
        return jsonResponse(
          {
            error:
              'Model AI gratis sedang dibatasi penyedia. Coba lagi beberapa saat atau besok.',
          },
          503
        );
      }
      if (sawTimeout) {
        return jsonResponse(
          { error: 'Layanan AI belum merespons dalam 20 detik. Coba lagi nanti.' },
          503
        );
      }
      if (sawTruncated) {
        return jsonResponse(
          { error: 'Jawaban AI terpotong sebelum selesai. Coba lagi.' },
          502
        );
      }
      return jsonResponse(
        { error: 'Layanan AI gagal memproses pesan. Coba lagi nanti.' },
        502
      );
    }

    const rawText = extractModelText(successBody);
    const cleanedText = rawText ? extractJsonObject(rawText) : '';
    if (!cleanedText) {
      return jsonResponse({ error: 'Jawaban AI tidak dapat dibaca. Coba lagi.' }, 502);
    }

    let assistantResult;
    try {
      assistantResult = parseUnifiedModelResult(JSON.parse(cleanedText), today);
    } catch {
      return jsonResponse(
        { error: 'Jawaban AI tidak lolos validasi. Coba kirim pesan yang lebih jelas.' },
        502
      );
    }

    const { data: savedExchange, error: saveError } =
      await context.supabaseAdmin.rpc('save_ai_exchange', {
        p_user_id: userId,
        p_conversation_id: input.conversationId,
        p_request_id: input.requestId,
        p_user_content: input.prompt,
        p_assistant_content: assistantResult.reply,
        p_proposal: assistantResult.proposal,
      });
    if (saveError) {
      console.error('AI conversation persistence failed', saveError.code);
      return jsonResponse({ error: 'Riwayat pesan gagal disimpan. Coba lagi.' }, 500);
    }

    const savedRow = Array.isArray(savedExchange) ? savedExchange[0] : null;
    if (!isRecordValue(savedRow)) {
      return jsonResponse({ error: 'Riwayat pesan gagal dikonfirmasi server.' }, 500);
    }

    const proposalStatus = savedRow.proposal_status;
    const createdAt = savedRow.created_at;
    if (
      typeof savedRow.user_message_id !== 'string' ||
      typeof savedRow.assistant_message_id !== 'string' ||
      typeof createdAt !== 'string' ||
      typeof proposalStatus !== 'string'
    ) {
      return jsonResponse({ error: 'Hasil penyimpanan pesan tidak valid.' }, 500);
    }

    const saved = await findSavedExchange(lookupMessage, input.prompt);
    if (!('exchange' in saved) || !saved.exchange || saved.error) {
      return jsonResponse({ error: 'Riwayat pesan gagal dibaca setelah disimpan.' }, 500);
    }
    return jsonResponse(saved.exchange);
  }
);

export default {
  fetch: async (request: Request) => {
    if (request.method === 'OPTIONS') {
      return new Response('ok', { headers: CORS_HEADERS });
    }

    let response: Response;
    try {
      response = await authenticatedHandler(request);
    } catch {
      response = jsonResponse(
        { error: 'Terjadi kesalahan saat memproses pesan AI. Coba lagi nanti.' },
        500
      );
    }

    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(CORS_HEADERS)) {
      headers.set(name, value);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};