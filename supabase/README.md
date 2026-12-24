# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

## Validate migrations locally

The Supabase CLI is available from the repository root as a development dependency. Start Docker Desktop, then run these commands from the repository root:

```powershell
npx supabase start
npx supabase db reset
```

`db reset` recreates the **local** database and applies the migrations in `supabase/migrations`. It does not apply them to the hosted project; do not run `supabase link` for this local validation step. Stop the local services with:

```powershell
npx supabase stop
```

## Configure task reminder push

The task-reminder migration schedules the Edge Function once per minute. It does not activate requests until the matching URL and dedicated cron secret exist in Supabase Vault.

1. Create an EAS project for `mobile/`, add its project ID to `mobile/app.json` under `expo.extra.eas.projectId`, configure Android/iOS push credentials, and build a native development app. Remote push is not available in Android Expo Go for this SDK.
2. Set `EXPO_ACCESS_TOKEN` and a newly generated, high-entropy `TASK_REMINDER_CRON_SECRET` as Edge Function secrets. Do not put either value in source control or chat.
3. In the Supabase SQL Editor, store the project URL, publishable key, and the same cron secret in Vault using the names expected by the migration:

   ```sql
   select vault.create_secret('https://<project-ref>.supabase.co', 'task_reminder_project_url');
   select vault.create_secret('<project-publishable-key>', 'task_reminder_publishable_key');
   select vault.create_secret('<same-cron-secret>', 'task_reminder_cron_secret');
   ```

4. Deploy `task-reminder-dispatch`, then apply the Planner task migration before the task-reminder migration. The database job will begin invoking it after both Vault values are present.

Push delivery is best-effort. The payload contains only generic text and the Expo push token; task titles and descriptions stay in Supabase.

[Supabase](https://supabase.com) is an open source Postgres development platform.
