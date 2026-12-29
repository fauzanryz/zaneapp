-- Schedule task reminder dispatch every minute via pg_cron + pg_net.
-- Required Vault secrets (SQL editor):
--   select vault.create_secret('<same value as edge secret TASK_REMINDER_CRON_SECRET>', 'TASK_REMINDER_CRON_SECRET');
-- Edge function secrets: TASK_REMINDER_CRON_SECRET, EXPO_ACCESS_TOKEN

create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;

do $$
declare
  v_secret text;
begin
  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where name = 'TASK_REMINDER_CRON_SECRET'
  limit 1;

  if v_secret is null or length(v_secret) = 0 then
    raise notice 'Vault secret TASK_REMINDER_CRON_SECRET belum ada; jadwal pengingat belum dibuat.';
    return;
  end if;

  if exists (select 1 from cron.job where jobname = 'task-reminder-dispatch') then
    perform cron.unschedule('task-reminder-dispatch');
  end if;

  perform cron.schedule(
    'task-reminder-dispatch',
    '* * * * *',
    format(
      $sql$
      select net.http_post(
        url := 'https://cgqtffmennahaddaijim.supabase.co/functions/v1/task-reminder-dispatch',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer %s'
        ),
        body := '{}'::jsonb,
        timeout_milliseconds := 10000
      );
      $sql$,
      v_secret
    )
  );
end;
$$;
