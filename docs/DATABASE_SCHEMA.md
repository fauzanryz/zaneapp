# Database Schema - Conceptual Design

## Status and migration gate

The Finance MVP, Prayer settings, Budget, Savings Goals, Recurring Transactions, Multiple Wallets/Transfers, and AI transaction assistant migrations are reported as applied to the hosted Supabase project. The Planner task migration is prepared in source but has not been applied to the hosted project. The project owner reports successful two-account RLS checks for Finance and Budget, plus successful Budget and Savings Goals feature checks. The Recurring Transactions runtime behavior remains owner-verified; multiple-wallet, AI, and Planner multi-account RLS checks are not yet independently verified. The owner also reports configuring the Gemini secret, deploying the AI transaction-draft function, and successfully testing income draft generation, confirmation, and appearance in Finance. Other domain inventory below remains conceptual.

The approved balance rule is an optional opening balance plus the transaction ledger; current balance is derived and is not cached. Transaction deletion is permanent after confirmation.

## Design principles

- PostgreSQL is the source of truth for synchronized user data.
- Every private row is owned by `auth.uid()` through a non-null `user_id` foreign key.
- Enable RLS on every private table and test both allowed owner access and denied cross-user access.
- Use `numeric`/decimal-compatible values for money, never binary floating point.
- Store currency explicitly; version one supports `IDR`.
- Store instants as `timestamptz`; store all-day dates as `date`. Define timezone semantics explicitly for each date-based feature.
- Use foreign keys and database constraints for essential invariants. Do not rely only on client validation.
- Use migrations for all schema changes. Seed only necessary reference data and make seeds repeatable.
- Avoid soft-delete by default. Choose retention/deletion behavior per entity before implementation.
- Use transactions/RPC for multi-row financial operations such as transfers.

## Proposed domain inventory

| Table | Purpose | Important relationships / design questions |
|---|---|---|
| `app_profiles` | App-facing user profile | One row per `auth.users`; define which profile fields are copied from Google and which are user-editable |
| `app_settings` | Theme, currency, timezone, privacy and notification preferences | One-to-one with user; define defaults and supported settings |
| `app_devices` | Device registration/preferences for notification delivery | User-owned; define token lifecycle, platform and stale-token cleanup |
| `app_wallets` | Cash/bank/e-wallet accounts and opening balance | User-owned; IDR; derived balance; archive history rather than deleting |
| `app_categories` | Income/expense categories and optional hierarchy | User-owned or seeded defaults; define system categories and parent restrictions |
| `app_transactions` | Income and expense records | User-owned; reference wallet/category; transfers are stored separately |
| `app_wallet_transfers` | One transfer between two wallets | User-owned; different same-owner wallets; atomically changes derived balances; excluded from reports |
| `app_budgets` | Period/category spending limits | User-owned; reference category; define period boundaries and rollover |
| `app_savings_goals` | Savings targets and progress | User-owned; current saved amount is entered manually and kept independent of transactions |
| `app_debts` | Debt/receivable tracking | User-owned; define direction, repayment events, and whether linked to transactions |
| `app_recurring_transactions` | Templates/schedules for recurring transactions | User-owned; local date-based schedules; explicit confirmation; due-occurrence idempotency |
| `app_recurring_occurrences` | Created or skipped occurrences from a recurring schedule | One unique row per schedule/date; created transaction may be deleted without reopening the occurrence |
| `app_ai_conversations` | One persisted AI conversation per user | User-owned; user can delete the conversation and cascading message history |
| `app_ai_messages` | User/assistant messages and structured proposals | Belongs to conversation; read-only to the client, created by the authenticated Edge Function |
| `app_ai_daily_usage` | Per-user AI quota accounting | Server-owned; atomic Jakarta-day request counter, inaccessible to clients |
| `app_tasks` | Planner v1 personal tasks | Owner-scoped; title/description, constrained status and priority, optional local date-only deadline; no event/reminder links in v1 |
| `app_events` | Calendar events | User-owned; date/time/timezone and all-day behavior |
| `app_reminders` | Reminder definitions and delivery state | User-owned; avoid treating a scheduled local notification as guaranteed delivery |
| `app_journals` | Private journal entries | User-owned; sensitive data classification and deletion/export behavior |
| `app_goals` | General non-financial goals | User-owned; define progress model |
| `app_habits` | Habit definitions | User-owned; schedule and archive behavior |
| `app_habit_logs` | Per-date habit completion | Reference habit; unique habit/date rule likely needed |
| `app_prayer_settings` | Location, calculation method, timezone and notification preferences | Usually one active setting per user; avoid persisting precise location history unless required |
| `app_prayer_adjustments` | Per-prayer minute adjustments | Reference prayer settings/user; define allowed range and prayer key enum |

The table list is a proposal from the master plan. It may be combined or split after domain review. Do not add tables solely to mirror screens.

## Initial Finance MVP schema

The first migration contains only:

- `app_wallets`: exactly one IDR wallet per user, with an optional non-negative opening balance.
- `app_categories`: default income categories (`Gaji`, `Usaha`, `Bonus`, `Hadiah`, `Lainnya`) and expense categories (`Makanan`, `Transportasi`, `Belanja`, `Tagihan`, `Kesehatan`, `Pendidikan`, `Hiburan`, `Lainnya`) seeded for existing users and when a new Supabase Auth user is created. Category customization is not part of the MVP.
- `app_transactions`: positive amounts, income or expense type, optional same-owner category, and an occurrence timestamp. Transfers are excluded.

The user's current wallet balance is calculated as opening balance plus income minus expenses. Transactions use permanent deletion, but the client must require confirmation. Every table has RLS enabled; authenticated users can access only rows whose `user_id` matches `auth.uid()`. Composite foreign keys prevent transactions from referencing another user's wallet or a category of the wrong transaction type. The Auth trigger creates defaults for new accounts, and an idempotent backfill creates them for accounts that existed before the migration.

The initial schema does not duplicate Google identity into an app profile table; Supabase Auth is the identity source. Prayer settings are stored as one current row per account with latitude/longitude rounded to three decimal places, a supported calculation method, and madhab. Prayer schedule times use the device timezone; precise location history is not retained.

The Multiple Wallets and Transfers migration removes the one-wallet-per-user constraint and adds owner-scoped transfers as one record with source, destination, amount, date, and optional description. Each wallet balance is calculated from its opening balance, income/expense transactions, and inbound/outbound transfers; the all-wallet total includes archived wallets. Wallet lifecycle RPCs prevent deleting wallets with any balance/history/schedule and prevent archiving the last active wallet or a wallet with an active recurring schedule. Transfer creation uses a client-generated UUID as an idempotency key; database constraints and triggers enforce same-owner, distinct, active wallets. The owner reports applying this migration; hosted behavior remains user-verified.

The Prayer settings migration adds `app_prayer_settings` with one row per authenticated user. It stores `latitude` and `longitude` as `numeric(6,3)`, restricts the calculation method and madhab to supported values, and enables owner-scoped RLS for select/insert/update/delete. The row is created only when the user saves a location; no coordinates are seeded on sign-up.

The Budget migration defines `app_budgets` with owner-scoped RLS, expense-category ownership/type validation, and inclusive date ranges. A GiST exclusion constraint prevents overlapping ranges for the same user/category, including the uncategorized bucket. Amounts are positive IDR values; carry-over is chosen per period and calculated from positive remaining funds in an immediately adjacent prior period.

The Savings Goals migration defines `app_savings_goals` with owner-scoped RLS, a required title, positive IDR target, non-negative manually maintained current amount, and optional target date. Goal progress does not affect the wallet ledger.

The Recurring Transactions migration defines owner-scoped schedule rows and occurrence history. A restricted, authenticated RPC locks the caller-owned schedule, atomically creates the user's transaction (only after an explicit action), records the occurrence, and advances the schedule. A unique schedule/date key makes retries idempotent. Date arithmetic preserves the original monthly/yearly anchor and clamps missing dates to the period's final day.

The AI transaction assistant migration adds one owner-scoped conversation per account, read-only client access to its messages, a private daily usage counter, and restricted RPCs. The Edge Function verifies the signed-in user and conversation, sends only the current user-entered prompt to Gemini, and stores the resulting exchange. A server-only quota RPC enforces 10 requests per Asia/Jakarta calendar day. A separate authenticated RPC atomically validates and inserts a user-confirmed transaction while marking its proposal confirmed; deleting chat history does not delete confirmed Finance transactions.

The Planner v1 migration adds owner-scoped `app_tasks` rows with a date-only `due_date`, constrained status/priority values, bounded title/description lengths, and an `updated_at` trigger. Authenticated CRUD is restricted by per-operation RLS policies. A two-user database RLS test is included but has not been run in this environment. The migration is not applied to production by this change.

The approved task-reminder follow-up adds nullable `reminder_at`, `reminder_time`, and `reminder_timezone` fields to `app_tasks`; the database requires them together, validates the timezone, and clears them when a task becomes complete. `app_push_tokens` stores Expo tokens with no client table access; authenticated registration/removal RPCs bind operations to `auth.uid()`. `app_task_reminder_claims` and service-role-only RPCs lease due reminders to prevent overlapping cron runs; successful dispatch advances the next occurrence by one local calendar day in the stored timezone. The dispatcher sends only generic text, not task content. The new migration and Edge Function are source-only until reviewed and deployed.

## Relationship outline

```text
auth.users
  ├── app_profiles (1:1)
  ├── app_settings (1:1)
  ├── app_wallets (1:N)
  ├── app_categories (1:N)
  ├── app_transactions (1:N)
  ├── app_wallet_transfers (1:N)
  ├── app_budgets (1:N)
  ├── app_savings_goals (1:N)
  ├── app_debts (1:N)
  ├── app_recurring_transactions (1:N)
  │     └── app_recurring_occurrences (1:N)
  ├── app_ai_conversations (1:1) ── app_ai_messages (1:N)
  ├── app_tasks / app_events / app_reminders (1:N)
  ├── app_journals / app_goals / app_habits (1:N)
  └── app_prayer_settings (1:1 or 1:N history; decision required)
```

Example transaction references: a transaction belongs to one user and at least one wallet; expense/income may reference a category; transfer has explicit source and destination wallets or a paired-transfer model. The exact model must be selected before migrations and must prevent cross-user references.

## Financial invariants to settle and enforce

1. Amount is positive; transaction direction/type determines its effect.
2. Income increases a wallet balance; expense decreases it.
3. A transfer changes two wallet balances but is excluded from income/expense totals.
4. Source and destination wallets differ and belong to the same user.
5. Editing/deleting a transaction reverses the old effect and applies/removes the new effect atomically.
6. Wallet balance source must be chosen: derive from immutable/retained ledger, or store opening balance plus transactions. If a cached balance is stored, reconcile it and update atomically.
7. Currency conversion is out of scope until explicitly designed; do not sum unlike currencies.
8. Rounding and decimal precision must be explicit for each currency.
9. Duplicate submissions/retries must not create duplicate financial effects; define idempotency strategy for writes.
10. AI-proposed transactions are drafts until confirmed by an authenticated user.
11. A transfer is one same-owner, same-currency row between different wallets; its amount is subtracted from the source balance and added to the destination balance without changing income/expense totals.

## Common metadata (provisional)

Consider `id`, `user_id`, `created_at`, and `updated_at` on user-owned entities, but decide per table. Use UUIDs unless a reviewed requirement suggests otherwise. Never trust a client-supplied `user_id`; derive or validate ownership against the authenticated session/database policy.

## Index and uniqueness candidates

Review these during schema design:

- `(user_id, occurred_at)` / `(user_id, transaction_date)` for transaction lists.
- `(user_id, status, due_at)` for task/reminder views.
- `(user_id, period_start, category_id)` for budgets, with a matching unique rule if budgets cannot overlap.
- `(user_id, habit_id, log_date)` unique for daily habit completion.
- `(user_id, conversation_id, created_at)` for AI chat history.
- Foreign-key columns used for joins and RLS filters.

Do not add indexes without query plans or a clear query pattern.

## Migration review checklist

- Schema and enum changes are reversible where practical.
- Foreign keys specify intentional `ON DELETE` behavior.
- Private table has RLS enabled and owner-scoped policies for each operation.
- Policies prevent reading or referencing another user's data.
- Sensitive fields are not exposed through broad views/functions.
- RPC/Edge Function writes are authorized and atomic.
- Migration is tested on a clean local/test database and documented.
