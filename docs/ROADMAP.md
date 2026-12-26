# Development Roadmap

## Delivery rules

- Build incrementally; one phase or vertical slice at a time.
- Confirm each phase's scope and acceptance criteria before implementation.
- Do not create the entire database before feature flows and invariants are reviewed.
- Run relevant checks and manually verify on target platforms.
- A phase is complete only when its Definition of Done is met, not merely when files exist.
- MVP work is Phase 0 through Phase 6. Phases 7 onward are post-MVP unless a release-blocking fix is required.

## Phase 0 - Project Foundation

**Scope**

- Audit and preserve the current Vite prototype.
- Resolve repository strategy (separate `mobile/`, monorepo, or another approved approach).
- Create Expo TypeScript app with strict config, Expo Router, theme tokens, base UI, lint/format/test setup.
- Check NativeWind and React Native Reusables compatibility with the chosen Expo SDK.
- Establish environment handling and `.env.example`.
- Verify Android startup; verify iOS when available.

**Done when**

- Expo app starts on Android emulator/device with no critical console errors.
- A simple route/navigation shell renders and theme foundation is in place.
- Type check, lint, and initial tests pass.
- No existing prototype work was deleted or overwritten without approval.
- Repository and dependency decisions are documented.

## Phase 1 - Backend Foundation

**Scope**

- Create Supabase project after region, privacy, and free-tier considerations are reviewed.
- Finalize the MVP schema and ownership model; write migrations.
- Configure local/test environments and Supabase client.
- Enable RLS and write owner-scoped tests.
- Add common error handling and server-side function conventions.

**Done when**

- A clean database can be created from migrations.
- Two-user RLS tests prove isolation.
- Client contains only public Supabase configuration.
- Unauthorized and invalid operations fail visibly and safely.

## Phase 2 - Authentication (MVP)

**Scope**

- Configure Google Sign-In with Supabase Auth for the MVP.
- Add session restore, login/logout, minimal profile, and protected routes.
- Choose secure session storage and define account deletion before public release.
- Verify Google OAuth redirect configuration on Android and iOS.

**Done when**

- Login, session restore, expired/revoked session, logout, and protected-route behavior work on target platforms.
- Logout clears protected cache.
- Provider secrets are not shipped in the client.
- User can access only their own profile/data.
- iOS sign-in provider requirements have been checked before App Store release.

## Phase 3 - Design System and App Shell (MVP)

**Scope**

- Build the MVP navigation and shell for Home, Finance, Prayer, and Profile.
- Keep Assistant and Planner out of the MVP navigation; add them when their phases are approved.
- Build reusable accessible UI, the monochrome dark theme, typography, icons, dialogs/sheets.
- Handle responsive/safe-area/keyboard behavior.

**Done when**

- MVP navigation matches the approved feature scope.
- Black background, dark-gray surfaces, and gray helper text are legible.
- Core components have loading/disabled/error/accessibility states.
- On-device review completed at small and standard screen sizes.

## Phase 4 - Finance Core (MVP)

**Scope**

- One default wallet with IDR.
- Initial income/expense categories.
- Income/expense create, list, view, edit, and delete.
- Balance and current-month income/expense summaries.
- Database constraints and atomic writes.

**Out of scope for this phase**

- Multiple wallets, transfers, budgets, savings, debts, recurring transactions, charts, and advanced reports.

**Done when**

- Create/edit/delete and retry cases preserve exact balance and totals.
- Negative/invalid amounts and incompatible category/type combinations are rejected.
- Cross-user access is denied.
- Financial calculations have focused automated tests.
- User can recover from network/write errors without losing form input.

## Phase 5 - Prayer Module (MVP)

**Scope**

- Adhan.js calculation for the daily prayer schedule.
- Manual location selection.
- User-selected calculation method.
- Display the daily schedule and next prayer on the dashboard.

**Deferred**

- Automatic device location, notifications, advanced adjustments, and expanded Hijri features.

**Done when**

- Calculation matches selected method and timezone test cases.
- Manual location works without device permission.
- Date rollover/timezone changes do not leave stale results.
- Results can be compared with a trusted local reference and method is visible.

## Phase 6 - MVP Dashboard Integration and Release Gate

**Scope**

- Integrate one-wallet balance and current-month income/expense.
- Integrate next prayer and daily schedule summary.
- Add recent transactions and quick action for income/expense.
- Perform MVP security, accessibility, Android, and available iOS checks.

**MVP Definition of Done**

- A user can sign in with Google and sees only their own data.
- A user can record, edit, and delete income/expense entries in one wallet and totals remain correct.
- A user can set a manual location and view the daily prayer schedule using the selected calculation method.
- The dashboard communicates loading, empty, success, and error states correctly.
- No MVP-critical security or data-integrity issue remains open.
- Weather, AI, Planner, multiple wallets/transfers, and advanced finance are not required for this gate.

## Phase 7 - Finance Advanced (post-MVP)

**Scope**

- Multiple wallets and transfers.
- Budgets, savings goals, debts, recurring transactions, reports, analytics/charts.

**Budget slice status**

- Budget UI, client calculations, and migration are implemented; the owner reports that the migration was applied to Supabase.
- The owner reports successful checks for overlapping-period rejection, uncategorized expenses, inclusive boundaries, positive-only carry-over, over-limit warnings, and owner isolation. These results have not been independently verified here.

**Savings goals slice status**

- Manual progress tracking has been approved; goal edits are independent of wallet transactions.
- Goal UI, client service, and migration are implemented; the owner reports that the migration was applied to Supabase.
- The owner reports that Savings Goals works and the checks passed; these results have not been independently verified here.

**Reports slice status**

- A read-only Finance report is implemented in code with month navigation, expense-by-category breakdown, and a six-month income/expense trend.
- No migration is required. Lint, TypeScript, Android/web bundle validation, and report-calculation smoke test pass; the owner reports that browser checks passed. Runtime results are user-reported, not independently verified here.

**Recurring transactions slice status**

- Weekly/monthly/yearly schedules, explicit per-occurrence confirmation, pending missed occurrences, last-day clamping, and idempotent transaction creation are implemented in code.
- Lint, TypeScript, and Android/web bundle exports pass; the owner applied the migration and the remote migration list confirms it is recorded. Runtime feature behavior and owner browser/RLS checks remain.

**Multiple wallets and transfers slice status**

- Added multiple IDR wallets, per-wallet derived balances, archive/delete safeguards, wallet selection for transactions and recurring schedules, and separately stored transfers excluded from reports and budgets.
- Transfer creation is idempotent; editing and deleting affect one transfer row and recalculate both wallet balances.
- The owner reports applying the migration to the hosted project. Lint, TypeScript, focused ledger tests, and Android/web exports pass; authenticated database/RLS and feature runtime checks remain unverified.

**Debts and receivables slice status**

- Manual debt notes (payable/receivable) with optional due date, note, and settled flag are implemented in code with a summary of unsettled totals and overdue count.
- No wallet, transaction, budget, or report is touched by settling. The migration is source-only until applied to the hosted project; RLS and runtime checks remain.

**Done when**

- Transfers atomically change two wallets and are excluded from income/expense.
- Each financial concept has agreed behavior and edge-case tests; retain user-reported status separately from independently run database/RLS tests.
- Date boundaries/timezones and recurring duplicate protection are correct.
- Reports reconcile with core transaction data.

## Phase 8 - Planner (post-MVP)

**Scope**

- **Initial task slice implemented in source:** Home-only entry point, owner-scoped task CRUD, status/priority, optional local date-only deadline, and active/completed filters. Its migration has not been applied to the hosted project; two-account hosted RLS and device runtime checks remain pending.
- **AI usage display implemented in source:** Profil reads today's AI request count via `get_ai_usage_today()` against the 10/day quota; migration is source-only until applied.
- **Account export and deletion implemented in source:** JSON export over owner-scoped tables from Profil, and an authenticated `delete-account` Edge Function that deletes the auth user after email confirmation (cascading all content tables). Function deployment and QA of the flow remain.
- **Data import implemented in source:** paste an export JSON in Profil to append its content (wallets, categories, transactions, transfers, savings goals, debts, notes, tasks, events, habits and logs, prayer settings) with relations remapped; budgets/recurring/AI history are skipped.
- **AI planner proposals implemented in source:** task/event drafts with explicit Simpan confirmation and an authenticated confirm RPC; redeploy `ai-unified` and apply the migration.
- **AI finance Q&A implemented in source:** server-built finance snapshot lets the Assistant answer questions about the user's spending, transactions, and reports; disclosure updated. Redeploy `ai-unified`. Planner proposals (task/event drafts) and import remain.
- **Notification preferences, display timezone, notification center implemented in source:** Profil notification card with permission status and event-reminder switch, optional display timezone in prayer settings, and a Pusat notifikasi screen aggregating prayer/event/task reminders; migration is source-only until applied.
- **Prayer adjustments/Hijri/device location implemented in source:** per-prayer minute adjustments, tabular Hijri estimate on Ibadah, and opt-in device location via expo-location (needs a new native dev build); migration is source-only until applied.
- **Prayer notifications slice implemented in source:** opt-in local daily notifications for the five prayers, generic content, permission request, and resync on settings change; device runtime check on Android/iOS remains.
- **Habits extended in source:** weekly frequency (Monday–Sunday) and multi-count daily/weekly targets with per-date counts and period-based streaks; migration is source-only until applied.
- **Habits slice implemented in source:** owner-scoped daily habits with per-day logs, streak calculation, and a Kebiasaan section on the Planner screen. Migration is source-only until applied to the hosted project.
- **Notes slice implemented in source:** owner-scoped notes with optional title, body, and local date, grouped by date on the Planner screen. Migration is source-only until applied to the hosted project.
- **Event recurrence and reminders implemented in source:** weekly/monthly/yearly repeat with end date and last-day clamping plus opt-in local reminders for the next occurrence; migration is source-only until applied.
- **Calendar events slice implemented in source:** owner-scoped events with title, optional note, local date, optional start/end time, and all-day handling; listed in Planner under Agenda with upcoming/past split. The migration is source-only until applied to the hosted project; no reminders or recurrence.
- **Task reminder follow-up implemented in source:** selected date/time, daily server-push reminders until completion, generic notification content, and owner-scoped device-token registration. Its migration, Supabase secrets/cron, EAS credentials, native development build, and live push behavior remain to be configured and verified.
- Calendar events, notes, journal, goals, and habits remain deferred.

**Done when**

- Task CRUD, filters, and date-only semantics are tested on supported platforms.
- Owner/other-user RLS behavior is verified against a database.
- Reminder permission and best-effort delivery limitations are communicated.
- AI proposals remain uncommitted until user confirmation.

## Phase 9 - AI Assistant (post-MVP)

**Scope**

- Gemini through Supabase Edge Functions.
- Chat, structured responses, transaction/task proposals, analysis, usage limits.

**Initial transaction-draft slice status**

- Added an authenticated Gemini Edge Function that receives only the current prompt, validates structured output, and applies a 10-request daily per-account quota.
- Added owner-scoped persisted chat history with deletion and an atomic user-confirmed transaction RPC. The UI keeps the Gemini Free Tier data-use disclosure visible and sends directly when Send is pressed, without a repeated confirmation dialog.
- The owner reports applying the migration, configuring the Gemini secret, and deploying the latest Edge Function. Income/expense drafts, clarification for ambiguous input, confirmation in Finance, and deletion of chat history without deleting confirmed transactions are owner-verified. Static review found owner-scoped RLS, server-only quota/exchange RPCs, atomic per-user Jakarta-day quota accounting, and message-only deletion cascade; hosted two-account AI RLS and quota-boundary tests remain unverified.

**Done when**

- Secret is server-side only.
- Auth, authorization, quotas, request validation, model output validation, and provider errors are tested.
- AI never persists a proposed change without explicit user confirmation.
- Manual workflows remain usable when AI is unavailable.

## Phase 10 - Cross-Module Integration (post-MVP)

**Scope**

- Integrate advanced dashboard modules.
- AI with Finance/Planner safe read and confirmed-write flows.
- Prayer with Planner.
- Notification center.

**Implemented slice**

- Home shows up to three overdue/due-today tasks, or the nearest upcoming tasks when none are due; it loads from owner-scoped Planner data and links to Planner.
- Shared screen headers, cards, and buttons now have clearer surface hierarchy while retaining the approved monochrome direction.

**Done when**

- Cross-feature summaries reconcile to source modules.
- Failures are isolated and presented accurately.
- No duplicate sources of truth are introduced.

## Phase 11 - Extended QA and Production Readiness

**Scope**

- Unit, integration, RLS/security, Android, iOS, optional web tests.
- Performance, accessibility, privacy, export/deletion review.
- Production builds and release checklist.

**Done when**

- Critical flows pass on supported devices.
- No unresolved critical/high security issues.
- Build/release configuration contains no committed secrets.
- Free-tier constraints, support/retention, and store distribution costs are understood.

## Immediate next action

The Finance core, dashboard integration, Prayer MVP, AI transaction-draft slice, and Planner task/reminder code are implemented. Planner and reminder SQL migrations are source-only; review and apply them in order, then configure EAS push credentials, Supabase function secrets/Vault, and verify two-account RLS and Android behavior. The project owner reports hosted web smoke checks for Finance, Prayer, login/logout, and Finance two-user RLS; hosted AI multi-account/quota tests and Planner database/device/push checks remain pending. Prayer defaults use Kemenag Indonesia via Adhan.js's Singapore preset and Syafi'i madhab; compare it with a trusted local schedule before release. Do not start a local database or install Docker unless requested.
