# Frontier 1.5.4

Central pessoal em HTML, CSS e JavaScript. O Frontier reúne projetos, estudos, veículos, livros, finanças, dívidas, agenda, notas, animais, hábitos e notificações. Pode ser instalado como PWA.

A Visão Geral e Finanças usam [Lora](css/fonts/Lora-OFL.txt) nos títulos e [Work Sans](css/fonts/WorkSans-OFL.txt) em textos e valores. Os arquivos WOFF2 em `css/fonts/` preservam os glifos e as tabelas das fontes TTF originais de `.agents/skills/canvas-design/canvas-fonts/`. As duas famílias usam a licença SIL Open Font License 1.1. O navegador as carrega pela própria instalação, inclusive no modo offline após o primeiro carregamento.

## Como retomar o projeto

A versão 1.5.4 está em desenvolvimento na branch `frontier-1.5.4-limpeza`. Para conferir o que está publicado e qual decisão está pendente, leia o [estado do projeto](docs/PROJECT_STATUS.md).

| Preciso de ajuda para | Onde consultar |
| --- | --- |
| Trabalhar com o Codex nesta branch | [Instruções do repositório](AGENTS.md) |
| Consultar as 13 Skills de desenvolvimento e combiná-las | [Seleção pelo Codex](AGENTS.md#skills-do-projeto) e [verificação dos pacotes](TESTES.md#skills-do-codex) |
| Entender saldos, pagamentos e reservas | [Regras de negócio](docs/BUSINESS_RULES.md) |
| Conferir mudanças anteriores | [Histórico de alterações](CHANGELOG.md) |
| Verificar uma entrega | [Roteiro manual](TESTES.md) e [suíte automatizada](TESTES.md#testes-automatizados) |
| Acompanhar as próximas etapas | [Issue #1](https://github.com/locayarlei-hub/frontier-v2/issues/1) |

**Atenção ao testar.** A branch de desenvolvimento e a versão publicada usam o mesmo projeto Supabase. Os testes automatizados usam dados fictícios e substituem a configuração em memória. Para testar manualmente, siga o [procedimento de demonstração](#teste-local-pelo-vs-code).

## Antes de publicar

O [guia de publicação e recuperação](docs/PUBLICACAO.md) explica o que o GitHub Actions verifica, como exigir os testes na `main` e como recuperar uma versão estável. O merge na `main` aciona o GitHub Pages e depende de autorização do responsável.

Em **Finanças**, o app verifica o saldo da dívida ao criar, editar ou confirmar uma saída vinculada. Na edição, o novo valor substitui o anterior. Uma saída prevista só reduz o saldo quando você a confirma. Se o valor previsto ultrapassar o saldo na hora da confirmação, o app informa o limite e mantém a previsão para você ajustar.

Ao criar uma série, o app soma as saídas que seriam pagas de imediato. Se o total ultrapassar o saldo da dívida vinculada ou o valor disponível na reserva escolhida, o app recusa a série inteira antes de gravar qualquer lançamento. As ocorrências previstas só consomem a reserva quando você as confirma. Nesse momento, o app confere novamente o saldo. Confira o [roteiro de testes](TESTES.md) com dados fictícios antes de usar dados reais.

Ao parcelar uma nova saída, o app divide o total em centavos e distribui a sobra pelas primeiras parcelas. Por exemplo, R$ 100,01 em três parcelas gera R$ 33,34, R$ 33,34 e R$ 33,33. Cada parcela precisa valer pelo menos R$ 0,01. Lançamentos anteriores mantêm os valores originais.

Em **Finanças → Dívidas → Histórico**, use **Excluir** ao lado do pagamento desejado. Confira o valor e a data antes de confirmar. O app remove apenas a saída selecionada do histórico e de Finanças. A dívida permanece cadastrada. Excluir um pagamento realizado devolve o valor ao saldo devedor. Excluir uma previsão mantém o saldo atual.

Ao editar ou excluir um aporte, o Frontier verifica se a reserva ainda cobre as despesas pagas com ela. Se você reservou R$ 800 e já usou R$ 400, pode reduzir o total reservado até R$ 400. Outros aportes já realizados na mesma conta, com a mesma finalidade e o mesmo vínculo, também contam. Se faltar dinheiro, o aviso mostra o valor mínimo que precisa permanecer no aporte.

Quando o saldo da reserva chega a zero, ela sai da lista para novos gastos. Você ainda pode editar uma despesa vinculada ou desfazer o vínculo. Se adiar a saída para uma data futura, ela fica como **Prevista** e precisa de confirmação. Ao confirmar, o app verifica o saldo da reserva original, mesmo que você tenha escolhido **Sem conta específica** ao criá-la e pague por outra conta.

Para desvincular uma despesa, abra **Finanças → Editar** na saída e escolha **Usar dinheiro reservado → Não usar reserva → Salvar alterações**. A despesa continua na conta. Se já foi paga, o valor volta à reserva e o saldo disponível diminui na mesma quantia. O saldo total permanece igual. Você também pode desfazer o vínculo quando a reserva estiver zerada.

## Se a conexão cair em Finanças

Uma série de movimentações é enviada ao Supabase em um único pedido. Quando o banco recusa a gravação, os saldos anteriores continuam na tela. Corrija o problema e tente novamente.

Se a resposta se perder, o Frontier consulta os mesmos lançamentos para conferir o resultado. Quando essa verificação também falha, o app bloqueia novas gravações financeiras naquela página. Recupere a conexão, recarregue a página e confira o histórico antes de repetir a operação.

**Se o aviso disser que a movimentação foi salva ou excluída, não a repita.** O Supabase atualiza as dívidas e o histórico dos projetos em pedidos separados. Ao reabrir o app, o Frontier confere o saldo devedor a partir dos pagamentos carregados e calcula o progresso atual pelas reservas. Se a atualização de um vínculo falhar, o registro desse vínculo no Supabase pode continuar desatualizado até a próxima gravação bem-sucedida.

## Teste local pelo VS Code

Use o terminal do VS Code ou outro terminal na raiz do projeto. A versão de referência é **Node.js 24.22.3** com **npm 11.19.1**. Se usa nvm no Linux ou macOS, rode `nvm install` e `nvm use` na pasta do projeto para ler o [.nvmrc](.nvmrc).

### Preparar uma cópia limpa

Quem já está na branch `frontier-1.5.4-limpeza` pode pular a clonagem. Para começar em uma pasta nova, use uma conta com acesso ao repositório.

```sh
git clone --branch frontier-1.5.4-limpeza https://github.com/locayarlei-hub/frontier-v2.git
cd frontier-v2
```

Confira as versões e instale as dependências de desenvolvimento e o navegador de teste.

```sh
node --version
npm --version
npm ci
npm run browser:install
npm run check
```

O `npm ci` recria `node_modules` a partir do [arquivo de versões](package-lock.json). O Playwright 1.62.1 instala o Chromium sem interface gráfica (Chrome Headless Shell 151.0.7922.34, revisão 1234) em `.playwright/`. Repita a instalação ao mudar as dependências ou a versão do navegador. Os downloads exigem internet.

Se o ambiente restringir a escrita na pasta pessoal, use `npm ci --cache .npm` para manter o cache do npm no projeto. Em uma máquina Linux sem as bibliotecas necessárias ao navegador, consulte os [requisitos do Playwright](https://playwright.dev/docs/browsers#install-system-dependencies) e use `npx playwright install-deps chromium` com permissão para instalar pacotes do sistema.

### Abrir a demonstração

Execute `npm run dev` e acesse [http://127.0.0.1:3000](http://127.0.0.1:3000). Confira **Modo demonstração local** antes de criar uma conta. Use dados fictícios e uma senha descartável. A demonstração armazena os dados no navegador e guarda apenas um verificador da senha. Contas locais antigas são [convertidas automaticamente](docs/BANCO_E_SEGURANCA.md#senhas-da-demonstração-local) ao abrir a demonstração na mesma origem e no mesmo perfil. Para encerrar o servidor, pressione Ctrl+C. Para usar outra porta, defina a variável `PORT` antes de iniciar.

O servidor escuta apenas no próprio computador. Ele substitui a configuração em memória, remove o carregamento externo do Supabase e restringe conexões à própria origem. O Service Worker local não faz cache nem envia notificações. Para testar com isolamento, use esse comando e um perfil de navegador limpo. Abrir o HTML diretamente ou pelo Live Server pode carregar a configuração real de [js/config.js](js/config.js). Preserve esse arquivo.

### Comandos de verificação

| Comando | O que faz |
| --- | --- |
| `npm run check:publicacao` | Confere versões, recursos da PWA, configuração pública e nomes de arquivos sensíveis no Git. |
| `npm run check` | Verifica a preparação para publicação, o ESLint e a formatação e roda toda a suíte. Dispensa iniciar o servidor manualmente. |
| `npm test` | Executa todos os [testes automatizados](TESTES.md#testes-automatizados) com o testador do Node.js. Confira também as pendências indicadas por `todo`. |
| `npm run test:calculos` | Testa valores, parcelas, reservas, saldos, datas e progresso sem abrir navegador. |
| `npm run test:financas` | Executa os [41 roteiros financeiros](tests/preservados/README.md) em 60 execuções de referência. |
| `npm test -- main08 mobile` | Repete um caso financeiro em tela móvel simulada. |
| `npm run test:modulos` | Exercita autenticação local, módulos, pesquisa, preferências e temas no Chromium. |
| `npm run test:banco` | Valida migrações, restauração, permissões e integração no [PostgreSQL descartável](docs/BANCO_E_SEGURANCA.md). Requer Docker. |
| `npm run test:separacao` | Repete apenas o [ensaio de separação](docs/BANCO_E_SEGURANCA.md#ensaio-de-separação) com dados fictícios em dois servidores descartáveis. Requer Docker. |
| `npm run test:senhas` | Confere a proteção de senhas locais, a migração das contas antigas e o isolamento do modo Supabase. |
| `npm run test:push` | Testa a autorização do agendador e o envio simulado sem acessar o Supabase. |
| `npm run test:pwa` | Verifica cache, leitura sem rede e atualização com o Service Worker do projeto. |
| `npm run test:dev` | Verifica os arquivos expostos e o isolamento do servidor de demonstração. |
| `npm run lint` | Compara o JavaScript com as contagens existentes por arquivo e regra. |
| `npm run lint:full` | Mostra também as pendências antigas e retorna erro enquanto elas existirem. |
| `npm run format:check` | Confere o formato das ferramentas e dos testes. |
| `npm run format` | Reescreve os arquivos desse escopo com Prettier. Confira o que mudou com `git diff`. |

O [registro do ESLint](eslint-baseline.json) contém 10 ocorrências anteriores em três arquivos do aplicativo. A Etapa 3 eliminou as 333 ocorrências dos testes. A comparação por contagem pode deixar passar uma troca de ocorrências na mesma regra e no mesmo arquivo. Confira o relatório completo ao revisar esses arquivos. Depois de corrigir uma ocorrência, use `npm run lint -- --prune-suppressions` e revise a redução no registro. O [escopo do Prettier](.prettierignore) preserva o aplicativo, a matriz financeira de referência e os arquivos gerados.

## Instalação com Supabase

Antes de intervir em um projeto existente, leia o [guia de banco e segurança](docs/BANCO_E_SEGURANCA.md). Os testes de banco usam somente dados fictícios. A estrutura do projeto hospedado precisa ser conferida separadamente.

Preserve o `js/config.js` da instalação em uso. O cliente espera a URL em `SUPABASE_URL` e a chave pública do projeto em `SUPABASE_ANON_KEY`. Mantenha as credenciais privadas fora do site e do GitHub.

| Situação | Arquivo a conferir no SQL Editor |
| --- | --- |
| Projeto novo e vazio | [Esquema completo](supabase/schema.sql), que já inclui hábitos, notificações e dívidas |
| Instalação anterior à 1.3 com as tabelas básicas e a função `set_updated_at` | [Migração 1.3](supabase/migration_1_3.sql) para hábitos e notificações |
| Instalação existente sem a tabela `debts` | [Migração de dívidas](supabase/migration_1_4_debts.sql) |
| Instalação existente com perfis | [Migração de privacidade](supabase/migration_1_5_profiles.sql). Em base compartilhada, interrompa a implantação até [validar os outros clientes](docs/BANCO_E_SEGURANCA.md#privacidade-dos-perfis). |

Em uma instalação existente, confira as tabelas e políticas de acesso, faça backup e aplique somente as migrações pendentes, em ordem. A versão 1.5 usa o campo `payload` das movimentações. Publicar os arquivos do site não executa os scripts SQL.

## GitHub Pages e PWA

Sirva a pasta que contém `index.html` por HTTPS. O HTML e o [Service Worker](service-worker.js) devem apontar para os mesmos arquivos e versões. Confira a versão em **Configurações** após atualizar. Para instalar, use o botão de instalação ou a opção do navegador para adicionar à tela inicial.

O envio de notificações com o aplicativo fechado é opcional. A função `frontier-push` exige requisições assinadas pelo agendador. Siga o [guia de notificações](GUIA_NOTIFICACOES.md) para configurar o segredo exclusivo e o Cron antes de ativar os envios.

Consulte também o [histórico de versões](CHANGELOG.md).
