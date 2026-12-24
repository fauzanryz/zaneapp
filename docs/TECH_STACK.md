# Technology Stack

## Status

Stack choices below follow `plan/PLAN.MD`. They are architectural preferences, not permission to install every package before compatibility checks. Select package versions that are compatible with the Expo SDK chosen at Phase 0 and record exact versions in the lockfile.

## Planned stack

| Concern | Planned choice | Notes |
|---|---|---|
| Mobile framework | React Native | Native Android/iOS interface |
| Runtime/tooling | Expo managed workflow | Prefer Expo-supported modules; avoid native prebuild/custom native code unless required |
| Language | TypeScript | Strict mode; validate runtime data |
| Navigation | Expo Router | File-based routing |
| UI primitives | React Native Reusables | Base components, custom visual design |
| Styling | NativeWind | Confirm NativeWind/Expo SDK compatibility before setup |
| Backend | Supabase | Hosted Auth, PostgreSQL, Edge Functions |
| Database | PostgreSQL via Supabase | Schema changes via migrations |
| Authentication | Supabase Auth + Google OAuth | Google sign-in is the planned primary method; configure only after redirect scheme is known |
| Server state | TanStack Query | Queries, mutations, caching, retry/invalidation policy |
| Client state | Zustand | Small cross-screen client state; avoid duplicating server cache |
| Forms | React Hook Form + Zod | Shared input schemas where useful |
| Charts | Victory Native | Verify Expo/native dependency compatibility and bundle impact |
| Prayer calculation | Adhan.js | Local calculation, location and method configurable |
| Notifications | Expo Notifications | Permission-aware; platform delivery limitations documented |
| Icons | Lucide React Native | Consistent icon set |
| AI | Gemini API via Supabase Edge Function | Secret is server-side; never call Gemini with a bundled client secret |
| Testing | Expo-compatible unit/component/integration tools | Select and document at foundation; test business rules and RLS |

## Architecture boundaries

- **UI/routes:** `app/` and reusable presentation components.
- **Features/domain:** feature-owned screens, hooks, schemas, and domain rules.
- **Services:** Supabase and external API access behind typed service functions.
- **Server state:** TanStack Query; no duplicate copies in Zustand without a concrete reason.
- **Forms:** React Hook Form plus Zod; server/database still enforce invariants.
- **Secrets:** server-side Edge Function environment only.
- **Database:** versioned SQL migrations committed to source control.

## Dependency policy

1. Check the Expo SDK compatibility matrix and package maintenance status before adding native packages.
2. Prefer Expo SDK-supported APIs over custom native modules.
3. Add only dependencies needed by the active phase.
4. Keep package lockfiles and do not manually edit generated lock data.
5. Record a short rationale for replacing any locked technology.
6. Avoid abandoned, unmaintained, or paid-service-only dependencies unless explicitly approved.
7. After dependency changes, run the Expo dependency compatibility check and platform build appropriate to the phase.

## Environment configuration

Client configuration may include only non-privileged values such as Supabase project URL and publishable/anon key. These values are public and must be protected by Auth and RLS. Gemini keys, Supabase service-role keys, OAuth client secrets, and administrative credentials must remain server-side.

Use an untracked local environment file for development and a secret manager for hosted Edge Functions/build environments. Provide a checked-in `.env.example` with names and placeholders only, never actual credentials.

The mobile app now has a lazy Supabase client factory. Native sessions use Expo SecureStore; web uses the Supabase client's browser storage. The client remains unused until real project URL and publishable-key values are configured locally.

## Current web prototype

The current root app uses React + Vite. It is not an Expo app. The approved repository strategy is to preserve that app at the root and create the Expo application in `mobile/`. Do not replace the root application or introduce monorepo tooling unless a later decision explicitly approves it. See `OPEN_DECISIONS.md`.
