# Frontier — Notificações no celular (opcional)

A Central de Notificações interna funciona assim que as novas tabelas do Supabase forem criadas. O **Web Push** é opcional e só é necessário se você quiser receber notificações com o Frontier fechado.

## 1. Atualizar o banco

Confira a [instalação do banco](README.md#instalação-com-supabase). Em instalações antigas sem as tabelas de notificações, consulte [a migração 1.3](supabase/migration_1_3.sql).

O script é preparado para criar as novas tabelas sem apagar as antigas. As novidades são `habits`, `habit_logs`, `notifications`, `push_subscriptions` e `push_delivery_log`.

## 2. Gerar um par VAPID

Você precisa de uma chave pública e uma privada próprias para Web Push. Uma forma é usar Node.js e o pacote `web-push` no terminal:

```bash
npx web-push generate-vapid-keys
```

Guarde:

- **Public Key**: pode ficar no frontend.
- **Private Key**: nunca coloque no GitHub ou no `config.js`.

## 3. Colocar a chave pública no Frontier

No `js/config.js`, mantenha seus dados do Supabase e preencha somente a chave pública:

```js
window.FRONTIER_CONFIG = {
  SUPABASE_URL: "https://SEU-PROJETO.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_...",
  VAPID_PUBLIC_KEY: "SUA_CHAVE_PUBLICA_VAPID"
};
```

## 4. Proteger a função de envio

A [Edge Function frontier-push](supabase/functions/frontier-push/index.ts) exige uma assinatura do agendador antes de abrir o cliente administrativo do Supabase ou consultar assinaturas. Login no Frontier, chave pública e autorização comum do gateway são insuficientes para disparar o envio.

A instalação do site pelo GitHub Pages é independente da implantação da função. **Valide em um projeto de teste antes de autorizar a ativação em produção.** Mantenha o agendador pausado durante a configuração.

## 5. Preparar os segredos

Gere uma chave aleatória exclusiva para este agendador e diferente em cada ambiente. Em um terminal privado, `openssl rand -hex 32` gera os 64 caracteres hexadecimais minúsculos esperados. Guarde o valor nos dois locais abaixo sem espaços ou quebras de linha. Mantenha a chave fora do navegador, do Git, do texto do agendamento, do histórico SQL e dos logs.

| Local | Nome | Valor |
| --- | --- | --- |
| Secrets das Edge Functions | `FRONTIER_PUSH_CRON_SECRET` | Chave aleatória do agendador |
| Vault do Supabase | `frontier_push_cron_secret` | A mesma chave |
| Vault do Supabase | `frontier_project_url` | URL HTTPS do próprio projeto no formato `https://SEU-PROJETO.supabase.co`, sem a barra final |
| Vault do Supabase | `frontier_gateway_jwt` | JWT de baixo privilégio aceito pelo gateway, por exemplo o JWT legado `anon` quando disponível |

Restrinja a leitura do Vault e dos segredos ao ambiente administrativo autorizado. Proteja também a edição do agendamento e do destino. Mantenha a verificação de JWT do gateway. Se o projeto não oferecer um JWT compatível, mantenha o envio pausado até definir a autenticação do gateway. Uma chave `sb_publishable_...` não é um JWT. Nunca use a chave de serviço como credencial do agendador.

Configure também `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` (por exemplo, `mailto:seu-email@exemplo.com`) nos Secrets da função. As credenciais administrativas do Supabase ficam apenas no servidor.

## 6. Configurar e validar o agendador

1. Confira se o projeto de teste dispõe de Cron, Vault, `pg_net` e `pgcrypto`. O [comando do Cron](supabase/cron/frontier-push.sql) usa `extensions.hmac`. Confira o esquema de instalação de `pgcrypto` e ajuste apenas esse prefixo se necessário.
2. Implante a função protegida no ambiente de teste. Use o SQL como comando de uma tarefa diária. **Executar esse SQL solicita um envio.** Ele fica fora das migrações. Use apenas assinaturas e destinos de teste.
3. Confira o resultado HTTP no ambiente de teste. O identificador devolvido por `net.http_post` confirma o enfileiramento da requisição. Verifique a resposta da função antes de considerar a tarefa bem-sucedida. Mantenha apenas uma tarefa ativa e evite execuções paralelas.
4. Para a ativação no ambiente real, obtenha aprovação específica, pause a tarefa antiga, configure os segredos próprios desse ambiente, implante a função atualizada e substitua o comando antigo. Só então reative o Cron. Para interromper os envios, pause o Cron e remova a chave da função. Para trocar a chave, pause o Cron e atualize os dois locais antes de retomar.

O Cron envia um `POST` com `x-frontier-timestamp` em segundos Unix e `x-frontier-signature` em hexadecimal minúsculo. A assinatura é o HMAC-SHA-256 da sequência UTF-8 `frontier-push:v1:POST:<segundos>` com os 32 bytes da chave. O segredo não trafega no pedido. O corpo e a URL não fornecem credenciais à função nem escolhem destinatários.

| Resposta da função | Significado |
| --- | --- |
| 405 | Método diferente de POST |
| 401 | Assinatura ausente, incorreta, emitida há mais de 120 segundos ou adiantada mais de 30 segundos |
| 503 | Configuração indisponível, inclusive quando a chave do agendador falta ou tem formato inválido |
| 500 | Falha interna sem detalhes de banco na resposta |
| 200 | Chamada aceita. O campo `sent` indica quantos envios foram feitos e pode ser zero |

Uma assinatura capturada permanece reutilizável até expirar. Use HTTPS, mantenha os relógios sincronizados e não registre os cabeçalhos. O controle diário evita repetir entregas já registradas em chamadas sucessivas. Ele não torna execuções simultâneas uma operação única.

Para testar localmente sem chamar serviços reais, use `npm run test:push` e, com Docker, `npm run test:banco`. O primeiro simula os envios e o segundo confere o comando SQL com o envio HTTP substituído por uma função local.

## 7. Ativar no celular

Depois de publicar a nova versão e instalar o Frontier como PWA:

1. Entre no Frontier.
2. Abra **Configurações**.
3. Em **Notificações**, toque em **Ativar notificações no celular**.
4. Autorize a permissão do navegador.

A assinatura do aparelho será guardada no Supabase para sua própria conta.

## Sem Web Push

Se você preferir não configurar essa parte agora, não há problema: a **Central de Notificações interna**, a tela **Hoje**, os hábitos e a revisão mensal continuam funcionando normalmente.
