# Rencana: Unified AI Assistant (Transaction Drafter + General Chat)

## Tujuan
Satu endpoint AI yang handle:
1. **Transaction drafting** (existing) — extract structured draft dari pesan user
2. **General chat** (baru) — jawab pertanyaan bebas (cuaca, tips, penjelasan, dll)

---

## Arsitektur

### 1. Edge Function Baru: `ai-unified` (atau rename `ai-transaction-draft` → `ai-unified`)

**Request body:**
```ts
{
  conversationId: string,
  requestId: string,
  prompt: string,
  disclosureVersion: string,
  mode?: 'auto' | 'transaction' | 'chat'  // default 'auto'
}
```

**Response (union type):**
```ts
// Transaction mode
{
  type: 'transaction',
  exchange: { userMessage, assistantMessage }, // existing format
  proposal: TransactionProposal | null
}

// Chat mode
{
  type: 'chat',
  exchange: { userMessage, assistantMessage }, // same message shape, proposal=null
  // no proposal fields
}
```

### 2. Intent Detection (Server-side, di edge function)

**Strategi A — LLM-based (recommended):**
- Single call ke Gemini dengan system prompt yang minta intent classification + response
- Output schema union:
  ```json
  {
    "intent": "transaction" | "chat",
    "reply": "string",
    // transaction fields (optional when intent=chat)
    "transactionType": "income" | "expense" | "unknown",
    "amount": "number",
    "description": "string",
    "occurredDate": "string",
    "categoryHint": "string"
  }
  ```

**Strategi B — Two-pass (lebih akurat, 2x cost):**
1. Pass 1: Classify intent (cheap model, tiny prompt)
2. Pass 2: Generate response dengan prompt khusus per intent

### 3. System Prompt (Unified)

```
Kamu adalah ZaneApp Assistant — asisten pribadi yang bisa:
1. Membantu mencatat transaksi keuangan (pemasukan/pengeluaran)
2. Menjawab pertanyaan umum, memberi informasi, bercakap santai

ATURAN:
- Jika user ingin catat uang masuk/keluar → mode TRANSAKSI: balas JSON schema transaksi
- Jika user nanya hal lain (cuaca, tips, penjelasan, curhat, dll) → mode CHAT: balas teks bebas
- JANGAN mengarang data keuangan user. Hanya gunakan info dari pesan ini.
- Tanggal hari ini (WIB): {today}
- Balas dalam Bahasa Indonesia.
```

### 4. Validasi Response (Server)

```ts
function parseUnifiedResponse(value, today) {
  const intent = value.intent; // 'transaction' | 'chat'
  const reply = value.reply?.trim();
  
  if (intent === 'transaction') {
    // validasi existing transaction fields
    // return { type: 'transaction', reply, proposal: {...} }
  } else {
    // chat mode: hanya butuh reply
    if (!reply) throw Error('Chat reply kosong');
    return { type: 'chat', reply, proposal: null };
  }
}
```

### 5. Database (Tidak perlu migrasi besar)

- `app_ai_messages` sudah punya `proposal` (nullable), `proposal_status`
- Chat mode: simpan `proposal = null`, `proposal_status = 'not_applicable'`
- `app_ai_conversations` unchanged
- RPC `save_ai_exchange` handle proposal nullable

### 6. Kuota (RPC `consume_ai_daily_request`)

- Satu bucket untuk kedua mode (simple)
- Atau split: `ai_transaction_quota` + `ai_chat_quota` (butuh migration)

---

## Perubahan Client (`assistant-service.ts`, `assistant.tsx`)

### `sendAssistantMessage` → `sendUnifiedMessage`
- Tambah parameter `mode?: 'auto' | 'transaction' | 'chat'`
- Parse response union type
- Return `AssistantExchange` yang proposal bisa null untuk chat

### UI `assistant.tsx`
- Hapus badge "Gemini" / disclaimer transaksi-only
- Tambah indikator mode (opsional): chip "Transaksi" / "Chat" di bubble assistant
- Input placeholder: "Contoh: Catat beli nasi 25rb / Cuaca hari ini Bagaimana?"

---

## Effort Estimate

| Task | Estimate |
|------|----------|
| Edge function `ai-unified` (new file, deploy) | 2-3 jam |
| Update `parseAssistantModelResult` → `parseUnifiedResponse` | 30 menit |
| Update `assistant-service.ts` (request/response types) | 1 jam |
| Update `assistant.tsx` (UI, mode handling) | 1-2 jam |
| Test & deploy Supabase function | 30 menit |
| **Total** | **~5-7 jam** |

---

## Catatan Penting

1. **Cost**: Chat mode pakai token lebih banyak (free text vs structured JSON). Monitor Gemini usage.
2. **Privacy**: Chat mode juga kirim ke Gemini. Disclaimer perlu update.
3. **Backward compat**: Existing conversations masih jalan (proposal nullable).
4. **Model**: Bisa pakai `gemini-flash` untuk chat (lebih cepat/murah), `gemini-helium` untuk transaksi (lebih akurat structured output).

---

## Next Step

Kalau setuju, saya:
1. Buat `supabase/functions/ai-unified/index.ts` + shared types
2. Deploy ke Supabase
3. Update client service + UI
4. Test end-to-end

Lanjutkan?