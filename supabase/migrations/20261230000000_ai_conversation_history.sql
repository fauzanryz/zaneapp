-- Riwayat percakapan Asisten AI: satu pengguna boleh punya banyak percakapan.
alter table public.app_ai_conversations
  drop constraint if exists app_ai_conversations_one_per_user_key;

create index if not exists app_ai_conversations_user_updated_at_idx
  on public.app_ai_conversations (user_id, updated_at desc);
