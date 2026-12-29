# Security and Privacy

## Security goals

- A user can access only their own private records.
- Credentials and provider secrets never ship in the app bundle.
- AI cannot perform unauthorized or unconfirmed writes.
- Financial operations preserve atomicity and integrity.
- Personal/financial data is minimized in transit, storage, analytics, and logs.

## Trust boundaries

```text
Untrusted: device input, client state, model output, external API response
Trusted only after validation: authenticated server session, database policies,
reviewed Edge Function logic, constraints/transactions in PostgreSQL
```

Never trust a client-supplied `user_id`, role, amount calculation, model decision, or ownership claim without server-side enforcement.

## Secrets and configuration

- Never commit, paste into chat, log, or embed provider AI API keys (e.g. OpenRouter), Supabase service-role keys, OAuth client secrets, signing credentials, or access tokens.
- The AI provider key (`OPENROUTER_API_KEY`) is stored as a Supabase Edge Function secret and accessed only server-side; model selection uses `OPENROUTER_MODEL`.
- Supabase service-role key is server-only and must not be used by the mobile app or a public Edge Function request without careful authorization.
- Supabase project URL and publishable/anon key may be bundled in the client only when RLS is enabled and tested.
- `.env.example` contains placeholders only; local env files and credentials are ignored by version control.
- Rotate a secret immediately if exposed; removing it from the latest file is not sufficient if it was committed.

## Authentication and sessions

- Use Supabase Auth; the mobile app uses browser-based Google OAuth, PKCE code exchange, Expo deep links, and secure platform session storage.
- Validate OAuth redirect URIs and production bundle identifiers before provider setup.
- Keep sessions in secure platform storage using a maintained, Expo-compatible approach.
- Handle token refresh, logout, revoked accounts, expired sessions, and protected-route redirects.
- Logout clears sensitive cached queries and local session state.
- Account deletion and reauthentication requirements are defined before release.

## PostgreSQL and RLS

- Enable RLS on every table containing user or private application data.
- Policies must scope each operation to `auth.uid() = user_id` or an equally strict relationship check.
- Deny access by default; grant only required operations.
- Protect related records against cross-user references (wallet/category/conversation/task IDs must belong to the same user).
- Budget category references must match both the owner and `expense` category type; exclusion constraints prevent overlapping owner/category periods.
- Savings goals must use owner-scoped RLS and database checks for title length, positive target amount, and non-negative current amount; manual progress must not alter wallet transactions.
- Recurring schedules are owner-scoped; the occurrence table is not directly granted to clients. Its `SECURITY DEFINER` RPC requires `auth.uid()`, locks and filters the caller's schedule, and creates the transaction plus occurrence record atomically to prevent cross-user access and duplicate retries.
- Wallets remain owner-scoped. Client grants cannot directly delete wallets or change archive state; lifecycle RPCs require `auth.uid()`, preserve at least one active wallet, and refuse deletion when a wallet has a balance, transactions, transfers, or schedules. Database triggers prevent new transactions, schedules, and transfers from using archived wallets.
- Transfers use a separate owner-scoped table with composite same-owner wallet foreign keys, distinct-wallet and positive-integer checks, and RLS for reads/edits/deletes. Creation is an authenticated, idempotent RPC; one transfer row represents both balance effects, so no partial two-row transfer is possible.
- Ensure views, RPCs, triggers, and Edge Functions do not bypass intended user isolation.
- Test with at least two distinct users: own-row CRUD succeeds; cross-user select/insert/update/delete fails.
- Test unauthenticated access and malformed IDs/foreign keys.
- Use database transactions/constraints for transfers, balance updates, and quota accounting.

## Gemini and AI safety

- Invoke Gemini only through a trusted Edge Function.
- Authenticate every request and authorize every data lookup against the caller.
- Apply request-size, timeout, rate, daily/monthly usage, and token/output limits.
- Validate structured model output against a strict schema; reject malformed or unexpected fields.
- Treat prompts and model responses as untrusted. Do not execute code, SQL, arbitrary tool calls, or instructions from output.
- For unusable Gemini responses, log only bounded response metadata such as candidate count and provider block/finish reason. For transport failures, log only failure type, error class, and elapsed time; never log prompt, response content, or API keys.
- An AI proposal is a draft. Persist only after the user reviews and explicitly confirms.
- A confirmed write must go through normal database validation, RLS, and atomic business logic.
- Use minimum necessary user data in prompts. Do not include credentials or unrelated private history.
- Approved initial AI flow: only the current user-entered prompt is sent to Gemini; chat is stored in one owner-scoped conversation with a delete control; the Assistant screen keeps a visible Free Tier data-use disclosure, and pressing Send submits directly without a repeated confirmation dialog. The server enforces 10 requests per account per Asia/Jakarta day and never sends existing financial records to the model.
- AI transaction confirmation is a separate authenticated database function that validates the edited draft and atomically inserts the transaction while marking the proposal confirmed. A retry cannot create a duplicate transaction from the same proposal.
- Handle provider outage, rate limit, malformed output, and quota exhaustion without blocking manual workflows.
- The AI migration has been statically reviewed for owner-scoped RLS, service-role-only quota/exchange RPCs, atomic Jakarta-day quota updates, and chat deletion cascading only to messages. These checks do not replace hosted two-account RLS, quota-boundary, or confirmed-transaction-retention tests.

## Privacy and data lifecycle

- Document why each personal/financial field is collected and which feature needs it.
- Request location permission only when needed; provide manual location and explain use.
- Avoid retaining precise location history unless a feature explicitly requires it.
- Prayer settings store one current coordinate per account rounded to three decimal places; RLS must prevent cross-account access.
- Planner tasks are private owner-scoped records. Enforce ownership for select/insert/update/delete with RLS and keep date-only deadlines timezone-neutral.
- Planner reminder timestamps and IANA timezone are validated server-side; marking a task complete clears its reminder. Expo push tokens are registered/removed through authenticated RPCs bound to `auth.uid()`, hidden from client reads, removed on logout, and deleted with the user account.
- The scheduled reminder Edge Function is not exposed as a user endpoint: it validates a dedicated server-side cron secret, uses the service role only on the server, and sends Expo only a push token plus generic text. Tell users that their device token is shared with Expo for delivery. Never include a task title, description, ID, or other private task data in the Expo request. Store the cron secret in Supabase Vault and Edge Function secrets, never in the app or migration.
- `pg_net` may temporarily retain decrypted request headers in its queue. Use a dedicated dispatcher secret rather than a service-role key, restrict database access, and rotate the dispatcher secret if exposed.
- Push delivery is best-effort. The scheduler retries transient failures after a lease delay, but a provider acceptance followed by a network/database failure can still result in a duplicate; do not claim exactly-once delivery.
- Define export, account deletion, backup, AI conversation retention, and notification token cleanup behavior.
- Do not add third-party analytics/telemetry without explicit approval and privacy review.
- Avoid sensitive details in crash reports, logs, and support diagnostics.

## External APIs and notifications

- Validate API responses at runtime and handle network/rate-limit errors.
- Do not assume free APIs guarantee uptime, unlimited requests, or a permanent free tier.
- Local notifications require permission and can be delayed/blocked by OS power settings; UI must not promise delivery.
- Remote task reminders require notification permission, EAS push credentials, and server scheduling; Expo Push Service/FCM/APNs provide no delivery guarantee.
- Never expose secrets to external APIs from a public client.

## Security verification gates

Before backend/auth phase completion:

- RLS test matrix covers owner, other user, and anonymous user for each table.
- No service-role key or provider secret is present in client bundle/source history.
- Session restore/logout/expired token flows are tested.
- Supabase Edge Functions validate auth, input, quota and response schema.
- Financial writes and AI quota updates are atomic and idempotent where required.
- Account deletion/export paths are reviewed for all data classes.
- Dependencies and platform permissions are reviewed for necessity.
