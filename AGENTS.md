# Instructions for Coding Agents

## Project context

The product vision and implementation guidance for the planned Personal Life Assistant are in `docs/`. Read `docs/README.md` first, then the relevant documents before changing code.

The repository currently contains a small React + Vite web prototype. The planned product is a React Native + Expo mobile application. Treat the existing web app as a reference/prototype until the repository migration strategy is explicitly approved.

## Non-negotiable workflow

1. Inspect the repository and current changes before editing.
2. Read the relevant specifications and report conflicts or missing decisions before making consequential assumptions.
3. Implement one bounded feature or roadmap phase at a time. Do not attempt to build the full product from one prompt.
4. Preserve unrelated work. Never remove or rewrite the existing prototype as part of Expo scaffolding unless the user has explicitly approved that migration.
5. Before adding dependencies, check compatibility with the chosen Expo SDK and current React Native version.
6. Run the smallest relevant checks (type check, lint, tests, and/or platform build) and report the exact results.
7. Summarize changed files, behavior, checks, and any remaining decisions.

## Engineering standards

- Use strict TypeScript and meaningful domain types. Avoid `any`; validate data at runtime boundaries.
- Keep presentation, domain rules, and network/database access separated.
- Prefer small components and feature-oriented modules. Reuse shared UI only when it has a clear repeated use.
- Follow `docs/TECH_STACK.md` and `docs/DESIGN_SYSTEM.md`. Do not silently substitute core technologies.
- Every user-facing async flow needs loading, empty, error, and success states where applicable.
- Surface actionable errors. Do not hide failures behind empty data or success-shaped defaults.
- Validate all form input on the client and enforce security/business invariants on the server/database too.
- Add focused tests for new or changed behavior, especially financial calculations, transfers, AI parsing, access policies, and date/time logic.
- Do not add comments that merely repeat the code.

## Data, privacy, and security

- Never put Gemini keys, Supabase service-role keys, OAuth client secrets, or other privileged credentials in mobile/web client code, source control, screenshots, logs, or chat.
- The Supabase publishable/anon key may be used in a client only with Auth and correctly enforced Row Level Security (RLS). It is not a substitute for RLS.
- All private records must be scoped to the authenticated user and protected by RLS. Test policies using at least two users.
- Database changes must be delivered as reviewed SQL migrations. Do not apply unreviewed schema changes directly in production.
- Invoke Gemini from a trusted server-side boundary (planned Supabase Edge Function). Validate requests, responses, quotas, and authorization there.
- AI output is untrusted input. It may propose actions but must never persist transactions, tasks, or other consequential changes without explicit user confirmation.
- Do not send private user data to AI or third-party APIs unless the feature needs it, the user has been informed, and the data flow is documented.
- Do not log secrets, full prompts containing sensitive information, authentication tokens, or unnecessary personal/financial data.
- Follow `docs/SECURITY.md` before implementing authentication, database access, AI, export, or deletion.

## Product and scope

- The product is personal-first and multi-user-ready; it is not a social/community app.
- The approved feature scope is in `docs/FEATURE_SPECIFICATION.md`. Items listed as open in `docs/OPEN_DECISIONS.md` must remain configurable or deferred; do not silently decide them.
- Free tiers are a cost target, not a guarantee of permanent free service, unlimited usage, or production suitability. Communicate quotas and failure states.
- Avoid adding unrelated features, paid dependencies, tracking, or external services without approval.

## Definition of done

A task is complete only when:

- The requested behavior is implemented within the agreed scope.
- Relevant checks pass, or failures/limitations are reported explicitly.
- Security and privacy implications are reviewed for any data/auth/API changes.
- Directly related documentation is updated.
- The final report states what changed, how it was verified, and what remains.
