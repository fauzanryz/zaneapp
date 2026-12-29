# Documentation Changelog

## 2026-12-29 - AI provider moved to OpenRouter

- Edge function `ai-unified` now calls OpenRouter chat completions (`OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, default `openai/gpt-4o-mini`) with JSON-object output instead of Gemini; user-facing copy and disclosure no longer mention Gemini.
- Disclosure text updated; the client disclosure version stays `2026-12-29` and the edge function now checks the same constant.
- Added `TextField` (focus border) and `DateField` (calendar modal) form components; date inputs across finance/planner forms switched from typed YYYY-MM-DD to the calendar picker, and option chips reshaped to rounded tiles.

## 2026-12-29 - UI design system, typography and tab bar polish

- Amended D-26: light theme with white cards on a soft neutral page (`#f5f6f8`), thin borders, subtle elevation and one blue accent (`#1a56db`) for active/selected states (tab bar line, chips, links, progress); destructive stays dark red.
- Adopted Inter (400/500/600/700) via `@expo-google-fonts/inter` with a weight-mapped `Text` component, and shared components: `AppBar`, `ListCard`/`ListRow`, `IconButton`, `Skeleton`, `Button` press-scale animation.
- Reworked every screen to list-row layouts with skeletons, pull-to-refresh on Home, sticky save footers on modal forms, compact IDR formatting (`formatIDRCompact`), and new app icon/adaptive icon/splash assets.
- Bottom navigation (D-16) refined: icons only (sparkles for Assistant, clipboard list for Planner), square pressed/active surface with no radius, blue 4px line only on the active tab, no bottom padding; active state read from the tab icon's `activeOpacity` because `aria-selected` is not forwarded to custom `tabBarButton`.
- AI disclosure version bumped to `2026-12-29` when the Assistant disclosure was collapsed into an expandable info row.

## 2026-12-24 - Import from ZaneApp export

- Recorded D-32: append-only import from the JSON export with name/type matching for wallets and categories, id remapping for relations, skipped budgets/recurring/AI chat, and prayer-settings replacement.
- Added `account-import.ts` (document parser + key matching) with tests, `account-import-service.ts` (per-table import with summary counts, skipped list and error list), and an Impor data modal in Profil ("Impor data (JSON)") that reports what was inserted.

## 2026-12-24 - AI task and event proposals

- Recorded D-31: model may return task or event drafts (`kind: task|event`) alongside transaction drafts; confirmation saves through the normal planner services and then marks the message confirmed via `confirm_ai_planner_proposal`.
- Extended `_shared/ai-unified.ts` schema/parser (intents task/event, taskTitle/taskDueDate/eventTitle/eventDate/eventStartTime) and the edge function prompt/schema.
- Added migration `20261223090000_confirm_ai_planner_proposal.sql` (source-only until applied), client proposal union parsing, `confirmAssistantTaskProposal`/`confirmAssistantEventProposal`, and Assistant cards with Simpan tugas / Simpan agenda / Tolak.

## 2026-12-24 - AI answers about the user's own finance data

- Updated D-07 and added D-30: the Assistant may answer questions about the caller's records using a server-built snapshot (month totals, category totals, 6-month trend, up to 40 recent transactions); disclosure text and version bumped to 2026-12-24.
- `ai-unified` now builds `buildFinanceSnapshot` with the service role scoped to the authenticated user and appends it to the system instruction; the model is told to answer only from it and to say when data is missing. No schema change; Edge Function redeploy required.
- Assistant screen disclosure explains that the finance snapshot is sent; planner task/event proposals remain out of scope.

## 2026-12-24 - Notification preferences, display timezone, notification center

- Recorded D-29: OS permission view + device settings link, on-device switch for event reminders, optional display timezone stored with prayer settings, and a read-only notification center screen.
- Added migration `20261223080000_prayer_timezone.sql` (source-only until applied) with `app_prayer_settings.time_zone`; prayer settings now carry `timeZone` and `calculatePrayerSchedule` resolves today's date and formats times in that zone.
- Added notification device helpers (`notification-device.native.ts` + web stub), `notification-preferences.ts`, a Notifikasi card on Profil, and the `notifications.tsx` route linked from Home; event reminder sync now honors the global switch.

## 2026-12-24 - Prayer adjustments, Hijri date, device location

- Recorded D-28: per-prayer minute adjustments (-60..60), tabular Hijri estimate, and opt-in foreground device location with 3-decimal rounding.
- Added migration `20261223070000_prayer_adjustments.sql` (source-only until applied) with five adjust columns and a range constraint; prayer settings now carry `adjustments` and the schedule applies them.
- Added `hijri.ts` (Kuwaiti-algorithm conversion + Indonesian month names) with tests, shown on the Ibadah card as an estimate.
- Installed `expo-location` and added `prayer-location-device.native.ts` + web stub; the settings form gets a "Pakai lokasi saat ini" button and per-prayer −/+ steppers.

## 2026-12-24 - Weekly habits and multi-count targets

- Extended D-22: habits now carry `frequency` (`daily`/`weekly`, Monday–Sunday weeks) and `target_per_period` (1–20); habit logs store a `count` per date (1–20), still unique per habit and date.
- Added migration `20261223060000_habit_rules.sql` (source-only until applied), rewrote `habit-domain.ts` around period keys, period counts, and period-based streaks with tests, updated the habit service (`setHabitCount`), form (period pills, target stepper), and section (+1/−1 buttons, period progress, day/week streaks).

## 2026-12-24 - Recurring events and event reminders

- Recorded D-27: weekly/monthly/yearly recurrence with optional end date and last-day clamping, computed occurrences (no duplicate rows), plus local device reminders for the next occurrence.
- Added migration `20261223050000_event_recurrence_reminders.sql` (source-only until applied), `event-domain.ts` recurrence/occurrence/reminder helpers with tests, `event-reminder-device.native.ts` + web stub, and updated the event form (recurrence pills, until date, reminder pills) and Agenda list (next occurrence date, recurrence and reminder badges).

## 2026-12-24 - Monochrome theme, banking-style tab bar, weather

- Recorded D-02 reversal: weather is now included. Added D-25 (Open-Meteo, rounded prayer coordinates, error/retry) and D-26 (single monochrome theme, no dark/light toggle).
- Replaced the warm palette with one monochrome palette (white background, black primary, grey `#f2f2f2` surfaces, hairline borders); removed theme persistence and the Profil "Tampilan" section.
- Rebuilt the bottom navigation in a banking-app style: white bar, hairline top border, pill highlight behind the active icon, black active tint and grey inactive tint.
- Added `weather-domain.ts` (WMO code labels + tests), `weather-service.ts` (Open-Meteo fetch with timeout and strict parsing) and a Cuaca card on Home that follows the prayer location.

## 2026-12-24 - Planner sub-tabs

- Grouped the Planner screen into four tabs (Tugas, Agenda, Catatan, Kebiasaan) with a segmented control so only the active section mounts and the page stays short.
- No schema or behavior change; each section keeps its own loading, empty, error, and success states.

## 2026-12-24 - AI usage on Profil

- Recorded D-24: Profil shows today's Assistant usage (`X / 10`) through a `security definer` function `get_ai_usage_today()` scoped by `auth.uid()` and the Asia/Jakarta day; the quota table stays closed to clients.
- Added migration `20261223040000_ai_usage_today.sql` (source-only until applied), the matching `database.ts` function type, `loadAiDailyUsage()` in the assistant service, and an "Asisten AI" card on Profil with loading and error states.

## 2026-12-24 - Account export and deletion

- Recorded D-11: single-JSON export of all owner-scoped content tables, and account deletion via an authenticated Edge Function with typed email confirmation; content tables cascade from `auth.users`, Google account untouched.
- Added `account-export.ts` (document builder + file name) with tests, `account-service.ts` (export query per table, `delete-account` function invoke), a Profil "Data & akun" card with export (web download, native share sheet) and a destructive delete modal, plus the `delete-account` Edge Function and updated `supabase/config.jsonc` function entries.

## 2026-12-24 - Local prayer-time notifications

- Recorded D-23: opt-in local notifications for the five prayers, generic text with only the prayer name, no server call, Android/iOS only, best-effort delivery.
- Added `prayer-notification-domain.ts` with slot building and tests, platform device module (`prayer-notification-device.native.ts` using expo-notifications daily triggers and SecureStore flag, web stub), and a Pengingat salat control on the Ibadah screen that requests permission and re-syncs when settings change.

## 2026-12-24 - Habits (kebiasaan harian)

- Recorded D-22: daily one-per-day habits, one log per habit per local date, streak counted from consecutive days with yesterday keeping an open streak alive.
- Added `app_habits` and `app_habit_logs` migration (source-only until applied) with owner-scoped RLS and a habit-ownership check on log inserts, `habit-domain.ts` with streak/shift rules and tests, `habit-service.ts`, and a Kebiasaan section on the Planner screen.

## 2026-12-24 - Notes (catatan pribadi)

- Recorded D-21: owner-scoped notes with optional title, required body (1–2000 chars), and device-local date, grouped by date and newest first.
- Added `app_notes` migration (source-only until applied), `note-domain.ts` with sort/group rules and tests, `note-service.ts`, and a Catatan section on the Planner screen.
- Notes stay separate from tasks, events, and finance; no reminders or AI summaries.

## 2026-12-24 - Calendar events (agenda)

- Recorded D-20: owner-scoped events with title, optional note, device-local date, and optional start/end time; empty time means all-day; events stay separate from tasks.
- Added `app_events` migration (source-only until applied), `event-domain.ts` with sort/split/time-range rules and tests, `event-service.ts`, and an Agenda section on the Planner screen.
- Past events remain stored and are listed under "Sudah lewat"; no reminders, recurrence, or AI proposals.

## 2026-12-24 - Debts and receivables (manual notes)

- Added `app_debts` migration with owner-scoped RLS, direction (payable/receivable), counterparty, positive IDR amount, optional due date and note, and a settled flag with consistent settled timestamp.
- Added Finance section to create, edit, settle/reopen, and delete debt notes, plus a summary of unsettled payable/receivable totals and overdue count.
- Debt notes are manual and never change wallet balances, transactions, budgets, or reports. Migration is source-only until applied to the hosted project.

## 2026-12-23 - Assistant disclosure restore and unslop UI pass

- Restored the visible Gemini disclosure and the delete-conversation control on the Assistant screen (they were dropped in the earlier UI rewrite); deleting history leaves confirmed transactions intact.
- Removed the obsolete `ai-transaction-draft` Edge Function from the repository and the leftover `assistant.tsx.bak`.
- Added a warm neutral ramp, amber accent, success token, ledger-style header rule, real icons for quick actions, and removed uppercase tracked labels across screens.

## 2026-12-22 - Planner daily task reminders

- Recorded the approved follow-up: per-task date/time, daily repeat until completion, and generic push content without task details.
- Documented server-side scheduling, timezone capture, best-effort delivery, EAS/native setup, and token privacy.
- Added the source migration and dispatcher implementation; production migration, secrets, EAS credentials, and device delivery are not configured here.

## 2026-12-21 - Home Planner preview and visual hierarchy

- Added a Home preview for up to three overdue/due-today tasks, falling back to the nearest upcoming tasks; loading, empty, retry, and error states are independent from Finance and Prayer.
- Improved shared screen headers, card borders/elevation, and button sizing/radii while retaining the approved monochrome design.

## 2026-12-21 - Planner task v1 code slice

- Added owner-scoped task creation, editing, status/priorities, date-only deadlines, active/completed filters, and delete confirmation; Home is the only entry point.
- Added the Planner schema migration and client/domain tests. The migration is not applied to the hosted Supabase project; database RLS and device runtime checks remain pending.
- Recorded that calendar events, reminders, recurrence, and AI task proposals remain deferred.

## 2026-12-21 - Navigation and screen polish

- Hid visible bottom-tab text while keeping descriptive accessibility labels and improving active-tab contrast.
- Refined shared screen headers and vertical spacing for easier scanning.
- The owner reports successful AI income/expense draft, ambiguous-message, and chat-history deletion checks; preserve confirmed Finance transactions when clearing chat history.
- Statically reviewed AI RLS, quota, and deletion/transaction boundaries; hosted two-account isolation and quota-boundary checks remain outstanding.

## 2026-12-19 - AI transaction draft first slice

- Added an authenticated Gemini Edge Function that turns one user-entered prompt into a strictly validated income/expense draft; it does not receive existing account data or write transactions.
- Added owner-scoped persistent chat history with a delete control, a visible Free Tier data-use notice, and a 10-request daily per-account quota.
- Transaction confirmation is atomic and authenticated; the user reviews/edits the draft before it is saved. The owner reports applying the migration, configuring the Gemini secret, and deploying the Edge Function to production.
- Updated the Assistant to send directly when Send is pressed while keeping the Gemini Free Tier disclosure visible on screen, per owner preference.
- Added privacy-safe diagnostics for empty Gemini responses and outbound connection timeouts/errors. Gemini Helium now uses minimal thinking and a 1,024-token cap to avoid `MAX_TOKENS` truncation; the owner reports redeploying this fix and verifying income draft generation, confirmation, and Finance display.

## 2026-12-19 - Multiple wallets and transfers code slice

- Added multiple IDR wallets with individual derived balances, archival for wallets with history, and guarded deletion for empty wallets.
- Added single-record transfers with idempotent creation; transfers move value between wallets without affecting income, expenses, budgets, or reports.
- Added wallet choice to transaction and recurring forms, plus transfer and wallet management UI. Lint, TypeScript, focused ledger tests, and Android/web exports pass; the owner reports applying the migration, while authenticated database/RLS and feature runtime checks remain unverified.

## 2026-12-19 - Recurring transactions code slice

- Added weekly, monthly, and yearly schedules with optional end dates, explicit create/skip confirmation for each due occurrence, and pending missed occurrences handled one at a time.
- Added last-day clamping for unavailable monthly/yearly dates and an atomic, idempotent Supabase RPC for transaction creation and schedule advancement.
- Lint, TypeScript, and Android/web bundle exports pass; the owner applied the migration and the remote migration list confirms it is recorded. Database behavior and authenticated multi-account runtime checks remain.

## 2026-12-19 - Budget management code slice

- Added per-category and uncategorized budgets with manual inclusive date ranges, non-overlap enforcement, optional positive-only carry-over, and over-limit warnings.
- Added owner-scoped Budget migration and typed Supabase access; the owner reports applying the migration to the hosted project.
- Refund income does not offset budget spending; lint, TypeScript, and Android/web bundle exports pass. The owner reports that Budget feature and account-isolation checks passed; these runtime results have not been independently verified here.

## 2026-12-18 - Savings goals code slice

- Added manually tracked savings goals with target amount, current saved amount, optional target date, progress, completion/overdue status, and CRUD.
- Added owner-scoped `app_savings_goals` migration; the owner reports applying it to the hosted project. No goal action changes wallet balances or transactions.
- Lint, TypeScript, and Android/web bundle exports pass. The owner reports that the migration and feature checks succeeded; these runtime results have not been independently verified here.

## 2026-12-18 - Reports and analytics code slice

- Added month navigation, income/expense totals, expense category breakdown, and a six-month trend in the Finance screen using the existing owner-scoped transaction data.
- Reports are read-only and use device-local transaction dates; no database migration or chart dependency was added.
- Lint, TypeScript, Android/web bundle exports, and a report-calculation smoke test pass. The owner reports successful browser checks; these runtime results have not been independently verified here.

## 2026-12-18 - ZaneApp naming and Supabase Google Auth flow

- Added Google OAuth sign-in using Supabase Auth, PKCE code exchange, and Expo deep links.
- Added persisted session restoration, protected app tabs, profile identity, and logout.
- Documented Google Cloud/Supabase provider setup without placing provider secrets in the mobile app.
- Provider setup and Android/iOS device verification are still pending.
- Renamed the product and app-facing branding to ZaneApp, including the Expo slug, package name, and OAuth deep-link scheme.
- Updated the documented Supabase native redirect URL to `zaneapp://`; the hosted project's redirect allowlist must be updated before native sign-in is tested.

## 2026-12-18 - Finance MVP code slice

- Added typed Supabase table definitions, owner-scoped Finance queries, IDR balance/month summaries, and paginated transaction loading.
- Added transaction create/edit/delete UI with category/type checks, date and amount validation, and confirmed permanent deletion.
- Made the Finance migration seed defaults for both existing accounts and future sign-ups; database execution and RLS behavior remain unverified.

## 2026-12-19 - Dashboard Finance integration

- Connected the dashboard to the signed-in user's Finance snapshot, showing wallet balance, current-month totals, and the three latest transactions.
- Added time-based greeting, links to the transaction list, and quick actions that open the income or expense form directly.
- Refreshes dashboard data when the tab regains focus and displays load/error/empty states; prayer summary remains a placeholder pending decision D-06.
- Lint and TypeScript checks pass; no database, OAuth, or device runtime testing was performed.

## 2026-12-19 - Prayer schedule MVP code slice

- Added Adhan.js-based daily prayer calculations using its Singapore preset for Indonesia, with Syafi'i default, supported alternate methods, and Hanafi option.
- Added manual coordinate settings, rounded to three decimal places and stored per account through a new owner-scoped Supabase table/migration.
- Connected the Ibadah screen and dashboard to today's five prayer times, next prayer, countdown, and device-timezone display.
- The new migration has not been applied or runtime-tested; compare the Indonesia preset with a trusted local schedule before release.

## 2026-12-18 - Finance schema decisions and draft

- Recorded the approved opening-balance ledger model and confirmed permanent transaction deletion after confirmation.
- Drafted the minimal Finance MVP migration with one IDR wallet, per-user default categories, income/expense transactions, and owner-scoped RLS.
- Completed a static review of migration constraints, ownership foreign keys, trigger functions, grants, and RLS policies; runtime database and two-user RLS tests remain pending.
- Added the Supabase CLI as a root development dependency and initialized local config; Docker Desktop is still needed to run the local database.
- Added a placeholder-only Supabase environment example, a lazy client factory with native secure session storage, and ignored local environment files.
- The migration has not been applied or tested against a database; hosted project setup remains pending.

## 2026-12-18 - Monochrome dark theme

- Applied the project owner's preference for a black app interface and gray helper text.
- Made the dark theme independent of the device appearance setting and updated the native splash background.
- Updated the design system, MVP specification, and roadmap to match the selected palette.

## 2026-12-18 - Mobile app shell foundation

- Added the four approved MVP tabs: Beranda, Keuangan, Ibadah, and Profil, with explicit placeholder states for features not connected yet.
- Configured NativeWind v4 and React Native Reusables base components, with initial semantic light/dark tokens.
- Verified lint, TypeScript, Expo Doctor, the Reusables doctor, Android/web exports, and web navigation/SSR rendering.
- Recorded remaining Phase 0 work: environment/test setup and Android device/emulator startup.

## 2026-12-18 - Repository strategy approved

- Recorded the decision to preserve the React + Vite prototype at the repository root and create the Expo application under `mobile/`.
- Created the initial Expo SDK 58 + Expo Router + TypeScript scaffold in `mobile/` and kept the root Vite prototype untouched.
- Removed only the nested Git metadata generated by the scaffold so the app remains part of the planned root repository.
- Verified lint, TypeScript, Expo Doctor, and Android bundle export. Recorded three moderate transitive dependency advisories for later review; no forced downgrade was applied.
- Updated the Phase 0 next action to finish the MVP app shell and verify UI-library compatibility.

## 2026-12-18 - MVP scope approved

- Recorded Google Sign-In as the required primary sign-in method for the MVP.
- Defined the MVP as Expo foundation, Supabase user isolation, a simple dashboard, one wallet with income/expense CRUD and summaries, and prayer times with manual location and a selected calculation method.
- Deferred weather, multi-wallet transfers, advanced finance, Planner, AI, and prayer notifications.
- Restructured the roadmap to separate MVP delivery from post-MVP modules.

## 2026-12-18 - Mobile scope decision

- Recorded the project owner's decision to exclude weather from the mobile MVP and initial mobile scope; it can be reconsidered later.

## 2026-12-18 - Initial documentation pack

- Added coding-agent instructions at repository root.
- Added blueprint, technology stack, conceptual database design, feature specifications, design system, security guidance, roadmap, and open-decision register.
- Clarified that the current React + Vite prototype is separate from the planned React Native + Expo mobile target until a non-destructive migration strategy is approved.
- Tracked repository layout, financial invariants, and other remaining implementation gates as open decisions.
