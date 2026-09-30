-- Run this AFTER deploying the send-reminders function (see README, step "Push").
-- It calls the function every 5 minutes. Replace the two placeholders first.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret('https://<PROJECT_REF>.supabase.co/functions/v1/send-reminders', 'reminders_url');
select vault.create_secret('<SERVICE_ROLE_KEY>', 'reminders_key');

select cron.schedule(
  'mezasu-reminders',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_key')
    ),
    body := '{}'::jsonb
  );
  $$
);

-- Clean up sent reminders older than a week, once a day.
select cron.schedule('mezasu-reminders-cleanup', '17 3 * * *', $$ delete from public.reminders where fire_at < now() - interval '7 days' $$);
