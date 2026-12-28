# Frontier 1.5.4

Central pessoal em HTML, CSS e JavaScript. O Frontier reúne projetos, estudos, veículos, livros, finanças, dívidas, agenda, notas, animais, hábitos e notificações. Pode ser instalado como PWA.

## Antes de publicar

Ao editar um pagamento em Finanças ou no histórico da dívida, o novo valor substitui o anterior. O limite é o saldo registrado da dívida menos os outros pagamentos já realizados. Se o valor ultrapassar esse limite, o formulário informa o máximo permitido e mantém o lançamento original. Confira o [roteiro de testes](TESTES.md) com dados fictícios antes de usar dados reais.

## Teste local pelo VS Code

1. Abra uma cópia de trabalho da pasta que contém `index.html`.
2. Para usar a demonstração, somente nessa cópia, deixe vazias as propriedades `SUPABASE_URL` e `SUPABASE_ANON_KEY` de `js/config.js`. Não publique essa alteração.
3. Abra `index.html` com o Live Server e confirme a indicação **Modo demonstração local** antes de criar uma conta fictícia.
4. Use dados fictícios e uma senha descartável. A demonstração guarda os dados e a senha no navegador, sem sincronização com a nuvem.

## Instalação com Supabase

Preserve o `js/config.js` da instalação em uso. O cliente espera a URL em `SUPABASE_URL` e a chave pública do projeto em `SUPABASE_ANON_KEY`. Mantenha as credenciais privadas fora do site e do GitHub.

| Situação | Arquivo a conferir no SQL Editor |
| --- | --- |
| Projeto novo e vazio | [Esquema completo](supabase/schema.sql), que já inclui hábitos, notificações e dívidas |
| Instalação anterior à 1.3 com as tabelas básicas e a função `set_updated_at` | [Migração 1.3](supabase/migration_1_3.sql) para hábitos e notificações |
| Instalação existente sem a tabela `debts` | [Migração de dívidas](supabase/migration_1_4_debts.sql) |

Em uma instalação existente, confira as tabelas e políticas de acesso, faça backup e aplique somente as migrações pendentes, em ordem. A versão 1.5 usa o campo `payload` das movimentações. Publicar os arquivos do site não executa os scripts SQL.

## GitHub Pages e PWA

Sirva a pasta que contém `index.html` por HTTPS. O HTML e o [Service Worker](service-worker.js) devem apontar para os mesmos arquivos e versões. Confira a versão em **Configurações** após atualizar. Para instalar, use o botão de instalação ou a opção do navegador para adicionar à tela inicial.

O envio de notificações com o aplicativo fechado é opcional. Consulte o [guia de notificações](GUIA_NOTIFICACOES.md) e verifique a autorização do agendador antes de ativar a função.

Consulte também o [histórico de versões](CHANGELOG.md).
