# Feature Specification

## MVP boundary

The approved first release is intentionally smaller than the full product vision.

### Included in MVP

- Expo app foundation, core navigation, and monochrome dark-theme foundation.
- Bottom navigation presents icons only while retaining accessible names for screen readers.
- Supabase account isolation and Google Sign-In.
- A simple dashboard with current wallet balance, current-month income/expense, and next prayer.
- Finance basics: one wallet, income/expense categories, transaction create/list/edit/delete, balance and monthly totals.
- Prayer basics: daily prayer schedule using Adhan.js, manual location, and a selected calculation method.
- Basic profile/session controls needed to use the account safely.

### Deferred until after MVP

- Weather in the mobile app.
- Multiple wallets and transfers.
- Budgets, savings goals, debts, recurring transactions, advanced reports and analytics.
- Planner, journal, goals, habits and reminders.
- Gemini AI Assistant and AI-generated summaries/proposals.
- Prayer notifications and advanced prayer adjustments/Hijri presentation.

Do not implement deferred features as hidden dependencies of an MVP screen. The product vision below records the broader planned product and must be read with these MVP labels.

## General requirements for every feature

- Respect authenticated ownership and user preferences.
- Include loading, empty, error, and success states for asynchronous screens.
- Validate user input at the UI boundary and enforce invariants in the database/server.
- Prevent accidental duplicate submissions and preserve user input on recoverable errors.
- Provide accessible labels, focus/selection behavior, contrast, and touch targets.
- Add tests for core business rules and meaningful edge cases.

## A. Dashboard

### Scope

- **MVP:** greeting based on local time; one-wallet balance with currency context; current-month income and expense summaries; recent transactions; next prayer; quick action to add an income/expense.
- **Later:** spending chart, budgets near/over limit, AI daily/monthly summary, and task/note quick actions. A Planner preview of overdue/today tasks or the nearest upcoming tasks is implemented as a post-MVP follow-up.

### Acceptance criteria

- Each summary is derived from the signed-in user's data only.
- The Planner preview shows no more than three owner-scoped tasks and has loading, empty, retryable error, and success states.
- Transfers do not inflate income or expense once transfers are introduced after MVP.
- Empty states explain how to add the first record.
- A failed module does not make unrelated dashboard modules appear successful or blank without explanation.
- AI summary is clearly identified as AI-generated and can be unavailable independently.

## B. Finance

### Wallets

- **MVP:** one default wallet with a current balance and IDR currency.
- **Post-MVP (approved):** create, rename, and view multiple IDR wallets, each with a non-negative opening balance and its own derived balance.
- Archived wallets keep their history and balance, are excluded from new transaction/transfer choices, and remain included in the all-wallet total. At least one wallet must remain active.
- Empty wallets can be deleted only when their opening balance is zero and they have no transactions, transfers, or recurring schedules. Wallets with history are archived rather than deleted.

### Categories

- **MVP:** income and expense categories with sensible initial defaults.
- **Later:** category customization, optional subcategories, and system-category management.
- Prevent incompatible category/type combinations.

### Transactions

- **MVP:** create, list, view, edit and delete income and expense records for the default wallet.
- **Post-MVP (approved):** select an active wallet for income/expense records and record transfers between wallets.
- Store amount, type, wallet(s), optional category, description, occurred-at date/time, and audit timestamps as finalized in schema design.
- Confirm destructive deletion and show clear success/error feedback.
- Transfers are a separate record type and are not counted as income or expense, budgets, or reports.
- Transfer edits update source, destination, amount, date, and optional note atomically; deletion requires confirmation.
- Edits/deletes preserve correct balances and reports.
- IDR is the initial supported currency.

### Budgets

- **Post-MVP (approved):** define an IDR limit per expense category and an optional separate budget for uncategorized expenses, each with a manually selected inclusive start/end date.
- Show used, remaining, percentage, and an over-limit warning. Overspending remains allowed and does not block transactions.
- Periods for the same category cannot overlap. Each budget can opt into carrying positive unused funds only to an immediately consecutive next period; overspending never carries as debt.
- Income/refunds do not reduce budget usage. Transfers remain out of scope until introduced as a distinct transaction type.

### Savings goals

- **Post-MVP (approved):** create a named IDR target with a positive target amount, manually maintained current saved amount, and optional target date.
- Show progress, remaining amount, completion, and overdue status. Editing progress never creates or changes a wallet balance or transaction.
- Deleting a goal removes only the goal record; no reminder or contribution automation is included.

### Recurring transactions

- **Post-MVP (approved):** create weekly, monthly, or yearly date-based schedules with an optional end date, using the device's local date.
- Each due occurrence stays pending until the user explicitly creates the transaction or skips it. Missed occurrences remain pending one at a time; no automatic transaction creation or push notifications.
- For monthly/yearly dates that do not exist (for example February 31), use that period's final calendar day. A database function records the transaction, marks the occurrence, and advances the schedule atomically to prevent duplicate creation on retries.
- Editing changes transaction details only; to change the cadence or dates, delete and recreate the schedule. Deleting a schedule never deletes transactions already created from it.

### Debts

- **Later:** track amount owed/receivable and repayments.
- Define repayment behavior and whether repayments create or link to transactions before implementation.

### Reports and analytics

- **Post-MVP (implemented first slice):** in the Finance screen, navigate between months, compare the selected month’s income/expense and category spending, and view a six-month income/expense trend. The wallet balance remains visible in the wallet summary above.
- Use the device-local date of each transaction for month boundaries. Reports use the existing owner-scoped transaction data and do not write financial records.
- Exclude transfers from income/expense totals.

## C. AI Assistant (post-MVP)

### Supported capabilities (planned)

1. Convert natural-language statements into transaction draft(s).
2. Answer financial questions using only authorized user data.
3. Analyze spending and suggest budgets.
4. Search/filter transactions using natural language.
5. Explain reports and produce daily/monthly summaries.
6. Help with calculations.
7. Propose planner tasks/events.

### Approved first slice

- The first slice supports at most one income/expense transaction draft per message.
- Only the current message typed by the user is sent to Gemini. Existing transactions, balances, categories, and other account data are not included in the model request.
- Store the user's messages and assistant replies in one owner-scoped conversation. Provide a control to permanently delete that conversation; confirmed Finance transactions are not deleted with chat history.
- Keep a visible inline disclosure on the Assistant screen that messages are sent to Gemini, Free Tier prompts/responses may be used by Google to improve products, and existing financial records are not sent. Pressing Send submits directly without a repeated confirmation dialog.
- Enforce a server-side limit of 10 requests per account per Asia/Jakarta calendar day. Requests dispatched to Gemini count even if the provider fails.
- A generated proposal remains a draft. The user can edit, confirm, or decline it. Confirmation uses a separate atomic, authenticated database operation; model output never writes financial data directly.
- The initial slice does not answer account-specific questions, inspect past transactions, provide financial advice, or handle planner proposals.

### Transaction proposal flow

1. User sends a prompt.
2. Server checks session, request size, quota, and allowed feature.
3. Gemini response is parsed against a strict schema.
4. App displays proposed records, amount, type, category, wallet, and date with uncertainty/missing fields called out.
5. User edits or explicitly confirms.
6. A separate authenticated write performs database validation and commits atomically.
7. User sees the saved result or a clear error.

AI must never create, edit, or delete records solely because a model response requested it.

### Reliability and quota

- Set per-user request/token limits and reasonable maximum payload sizes.
- Handle provider errors, rate limits, timeouts, malformed JSON, and unavailable free tier.
- Do not claim a request succeeded until server persistence succeeds.
- Validate model output server-side; treat it as untrusted.
- Show the user when AI is unavailable and keep normal manual workflows usable.

## D. Prayer / Ibadah

- **MVP:** calculate Fajr, Dhuhr, Asr, Maghrib, and Isha using Adhan.js on device; support manual location and a selected calculation method.
- **Later:** request device location only after explaining why; per-prayer adjustments, Hijri calendar, advanced method/madhab options, and notifications.
- Store selected coordinates/location at minimum precision needed; offer manual location.
- Configure calculation method, madhab where supported, minute adjustments, timezone and Hijri calendar.
- Show next prayer and countdown; recalculate on date, timezone, location, or setting changes.
- Notifications are opt-in and explain device/OS delivery constraints.
- Compare results with a trusted local schedule; show method/settings so differences are understandable.

### Acceptance criteria

- Missing location permission does not block manual setup.
- Daylight saving/timezone/date changes do not leave stale countdowns.
- Notification permission denial is handled without blocking prayer schedules.
- Calculation settings persist per user/device as decided.

## E. Planner (post-MVP)

- Calendar and daily agenda.
- Tasks with title, optional description, status, priority, due date/time.
- Events with start/end, timezone and all-day support.
- Reminders with permission-aware local notification scheduling.
- Notes, private journal, goals, habits and habit logs.
- Search/filter and empty states.
- AI can propose tasks/events only; user confirms before persistence.

### Approved task slice (Planner v1)

- Open Planner from Home only; do not add a bottom-navigation tab.
- Support task title, optional description, status (Belum dikerjakan/Sedang dikerjakan/Selesai), priority (Rendah/Sedang/Tinggi), and an optional deadline stored as a date-only value interpreted using the device's local calendar date.
- Support creating, viewing, editing, deleting with confirmation, status changes, and Semua/Aktif/Selesai filters.
- Do not add calendar events, reminders, notifications, recurrence, or AI task proposals in this slice.

### Acceptance criteria

#### Planner v1

- Every task is scoped to its authenticated owner by database RLS.
- Date-only deadlines display without timezone shifts.
- The screen has loading, empty, error/retry, and success states.

#### Approved task reminder follow-up (D-18)

- A user may set a first reminder date and time for each task. The reminder repeats daily at the same local clock time in the device's IANA timezone captured when configured.
- A reminder stops when its task is marked complete or when the user removes the reminder. Reopening a completed task does not restore a cleared reminder.
- Push content is generic and must not contain a task title, description, task ID, or other private task data. Expo receives only the push token and generic notification text; tell the user that the device token is sent to Expo for delivery.
- Register a device only after the user opts into a reminder and grants notification permission. Remove that device's token on logout; authenticated server-side RPCs bind registration/removal to the caller, while clients cannot read the token table.
- Use a server-side scheduled Edge Function so reminders do not depend on the app being open. Expo/OS delivery is best-effort and can be delayed, denied, or unavailable; never present it as guaranteed.
- Remote push requires EAS project configuration and a native Android/iOS development or production build. Web is not supported for this slice.

#### Future calendar, events, and reminders

- Date/time display follows the user's chosen timezone.
- All-day events are not shifted by timezone conversion.
- Completed/cancelled/overdue states are distinct.
- Reminder delivery state is not represented as a guarantee of notification delivery.

## F. Profile and Settings

- **MVP:** Google identity, session/logout controls, monochrome dark-theme foundation, IDR, manual prayer location and calculation method.
- **Later:** expanded timezone, location, prayer adjustments, notification preferences, AI usage, privacy, export and account deletion controls.
- Notification preferences and platform permission status.
- AI usage/limits.
- Privacy, export, logout, and account deletion.

### Acceptance criteria

- Logout clears protected cached data from the active session.
- Account deletion requires re-authentication/confirmation as appropriate and communicates what is deleted.
- Export format and deletion retention rules are defined before these features ship.

## Cross-module integration

- Home shows only summaries; source-of-truth remains feature data.
- AI Finance/Planner reads are user-scoped; AI writes use explicit confirmation and standard feature validation.
- Prayer schedule may appear in Planner/Dashboard without creating duplicate prayer records.
- Notification center is a view over defined reminders/events, not an independent source of truth unless designed.

## Not included until approved

- Weather from Open-Meteo is excluded from the mobile MVP by project-owner decision; it may be reconsidered for a later version.
- Bank integrations, payments, social/sharing, multi-user household finance, recurring financial automation, and AI autonomous actions.
- The approved MVP boundary is tracked in `OPEN_DECISIONS.md`.
