import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getModelResponseMetadata,
  getUserIdFromClaims,
  parseAssistantModelResult,
  parseAssistantRequest,
} from './ai-transaction-draft.ts';

const today = '2026-12-19';

test('reads the authenticated Supabase user ID from user claims', () => {
  assert.equal(getUserIdFromClaims({ id: 'user-id' }), 'user-id');
  assert.equal(getUserIdFromClaims({ sub: 'jwt-subject' }), null);
  assert.equal(getUserIdFromClaims(null), null);
});

test('extracts only non-content metadata from an unusable Gemini response', () => {
  assert.deepEqual(
    getModelResponseMetadata({
      promptFeedback: {
        blockReason: 'SAFETY',
        blockReasonMessage: 'Do not log this provider message.',
      },
      candidates: [
        {
          finishReason: 'SAFETY',
          content: { parts: [{ text: 'Do not log this generated content.' }] },
        },
      ],
    }),
    {
      candidateCount: 1,
      promptBlockReason: 'SAFETY',
      finishReason: 'SAFETY',
    }
  );
  assert.deepEqual(getModelResponseMetadata({ candidates: [{ finishReason: 'MAX_TOKENS' }] }), {
    candidateCount: 1,
    promptBlockReason: null,
    finishReason: 'MAX_TOKENS',
  });
});

test('normalizes a valid transaction draft and defaults a missing date', () => {
  const result = parseAssistantModelResult(
    {
      intent: 'transaction',
      reply: 'Ini draft pemasukanmu.',
      transactionType: 'income',
      amount: 100000,
      description: 'Uang diterima',
      occurredDate: '',
      categoryHint: 'Gaji',
    },
    today
  );

  assert.deepEqual(result, {
    reply: 'Ini draft pemasukanmu.',
    proposal: {
      type: 'income',
      amount: 100000,
      description: 'Uang diterima',
      occurredDate: today,
      categoryHint: 'Gaji',
    },
  });
});

test('keeps clarification and unrelated replies from becoming transaction proposals', () => {
  const clarification = parseAssistantModelResult(
    {
      intent: 'transaction',
      reply: 'Berapa jumlah transaksinya?',
      transactionType: 'unknown',
      amount: 0,
      description: '',
      occurredDate: '',
      categoryHint: '',
    },
    today
  );
  const unrelated = parseAssistantModelResult(
    {
      intent: 'other',
      reply: 'Saat ini aku hanya membantu membuat draft transaksi.',
      transactionType: 'unknown',
      amount: 0,
      description: '',
      occurredDate: '',
      categoryHint: '',
    },
    today
  );

  assert.equal(clarification.proposal, null);
  assert.equal(unrelated.proposal, null);
});

test('rejects invalid amounts, dates, and malformed request identities', () => {
  const validRequest = {
    conversationId: '5f4b51f3-c58c-4c3b-8b10-a228f429a841',
    requestId: '07787a14-bba1-4ce2-b77d-73fd395c51c8',
    prompt: 'Saya menerima uang Rp100.000',
    disclosureVersion: '2026-12-19',
  };
  assert.equal(parseAssistantRequest(validRequest).prompt, validRequest.prompt);
  assert.throws(
    () => parseAssistantRequest({ ...validRequest, consentVersion: '2026-12-19' }),
    /kolom yang tidak didukung/
  );

  assert.throws(
    () =>
      parseAssistantModelResult(
        {
          intent: 'transaction',
          reply: 'Draft.',
          transactionType: 'expense',
          amount: 100000.5,
          description: 'Kopi',
          occurredDate: today,
          categoryHint: 'Makanan',
        },
        today
      ),
    /validasi/
  );

  assert.throws(
    () =>
      parseAssistantModelResult(
        {
          intent: 'transaction',
          reply: 'Draft.',
          transactionType: 'expense',
          amount: 10000,
          description: 'Kopi',
          occurredDate: '2026-02-30',
          categoryHint: 'Makanan',
        },
        today
      ),
    /validasi/
  );

  assert.throws(
    () =>
      parseAssistantRequest({
        conversationId: 'not-a-uuid',
        requestId: 'not-a-uuid',
        prompt: 'Saya menerima uang Rp100.000',
      }),
    /Identitas/
  );
});
