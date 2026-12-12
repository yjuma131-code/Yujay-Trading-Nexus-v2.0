-- One-time Supabase Cron setup for server-side YUJAY agent analysis.
-- Before scheduling, create these two Vault secrets in the Supabase SQL editor:
--   select vault.create_secret('https://yujay-trading-nexus.onrender.com', 'nexus_worker_url');
--   select vault.create_secret('<same random secret stored as Render NEXUS_WORKER_SECRET>', 'nexus_worker_secret');
-- Never commit actual secret values to Git.
-- The schedule is idempotent by job name: scheduling the same name replaces it.

select cron.schedule(
  'yujay-nexus-agent-cycle',
  '* * * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'nexus_worker_url') || '/api/nexus/internal/agent-cycle',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-nexus-worker-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'nexus_worker_secret')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 15000
    );
  $job$
);
