-- Comando do agendador. NÃO é migração. Executá-lo solicita um envio real.
-- Consulte GUIA_NOTIFICACOES.md antes de configurar o Cron.
with configuracao as materialized (
  select
    floor(extract(epoch from statement_timestamp()))::bigint::text as instante,
    (select decrypted_secret from vault.decrypted_secrets where name = 'frontier_push_cron_secret') as segredo,
    (select decrypted_secret from vault.decrypted_secrets where name = 'frontier_project_url') as origem,
    (select decrypted_secret from vault.decrypted_secrets where name = 'frontier_gateway_jwt') as jwt
)
select net.http_post(
  url := origem || '/functions/v1/frontier-push',
  headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer ' || jwt,
    'x-frontier-timestamp', instante,
    'x-frontier-signature', encode(extensions.hmac(
      convert_to('frontier-push:v1:POST:' || instante, 'UTF8'),
      decode(segredo, 'hex'), 'sha256'
    ), 'hex')
  ),
  body := '{}'::jsonb,
  timeout_milliseconds := 30000
)
from configuracao
where segredo ~ '^[0-9a-f]{64}$'
  and origem ~ '^https://[a-z0-9-]+[.]supabase[.]co$'
  and nullif(btrim(jwt), '') is not null;
