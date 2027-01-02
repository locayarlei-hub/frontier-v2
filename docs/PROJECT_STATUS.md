# Estado do Frontier

**Etapa 6.7 — Dívidas.** A aba de Finanças usa o [padrão visual compartilhado](../css/financas.css) para destacar o saldo, os vencimentos e o pagamento. A lista separa as dívidas em aberto das quitadas. Os três filtros preservam o resumo geral. O histórico mantém a distinção entre pagamentos registrados no Frontier e previsões. Os [testes do painel](../TESTES.md#painel-de-dívidas) cobrem o fluxo de pagamento e a preservação dos dados. As regras DIV-001 a DIV-004 e a estrutura do banco continuam iguais.

**Etapa 6.6 — Finanças.** A [nova apresentação](../css/financas.css) compartilha a navegação e o cartão de saldo com a Visão Geral. O extrato reúne os detalhes e as ações por movimentação. Os filtros afetam o período e os gráficos, sem mudar o saldo geral. Reservas tem uma aba própria e Contas tem um atalho no cartão. Os [testes do painel](../TESTES.md#painel-de-finanças) cobrem também a seleção de conta após editar uma movimentação. As regras de cálculo e os dados persistidos foram preservados.

**Etapa 6.5 — Visão Geral.** A nova [folha de estilos](../css/visao-geral.css) aplica a proposta à tela inicial. No celular, o saldo disponível aparece antes dos itens do dia. Em telas largas, Hoje e Projetos ocupam a coluna esquerda. Os atalhos usam a navegação já existente. Os [testes da Visão Geral](../TESTES.md#visão-geral) verificam o painel com dados fictícios. O cálculo dos saldos e os dados persistidos permanecem iguais.

**Etapa 6.4 — Acessibilidade e navegação.** Os diálogos isolam o foco e permitem voltar por Esc. A busca, os filtros, os cartões e as abas têm [testes de teclado e acessibilidade](../TESTES.md#acessibilidade-e-navegação). As ações principais usam os pares de cores propostos para as quatro aparências.

**Etapa 6.3 — Agenda no celular.** A semana e os dois controles de mês cabem na tela mesmo com títulos longos. Em telas de até 760 px, os dias usam marcadores e a lista da data selecionada mostra os títulos completos. Consulte os [testes da Agenda no celular](../TESTES.md#agenda-no-celular).

**Etapa 6.2 — Projetos ativos.** Na Visão Geral, o número principal e o subtítulo contam os projetos com status diferente de “Concluído”. O progresso médio continua considerando todos os projetos. Consulte os [testes do cartão](../TESTES.md#projetos-ativos).

**Etapa 6.1 — Itens de Hoje.** O painel usa as ocorrências da Agenda para exibir prazos e parcelas uma única vez. A correção preserva os registros originais e os compromissos de mesmo nome. Os [testes de Hoje](../TESTES.md#itens-de-hoje) cobrem a contagem e os detalhes após recarregar.

**Ferramentas de desenvolvimento.** A branch inclui [13 Skills do Codex](../AGENTS.md#skills-do-projeto) com seleção automática habilitada. Use a raiz do projeto para descobri-las. A integração preserva o aplicativo 1.5.4 e acrescenta [dois testes de pacotes](../TESTES.md#skills-do-codex) aos 111 anteriores.

**Ensaio de separação do Frontier.** A branch simula a transferência para um projeto exclusivo em dois servidores descartáveis. Consulte os [resultados esperados e limites](BANCO_E_SEGURANCA.md#ensaio-de-separação). A próxima decisão é avaliar a disponibilidade e o custo de um segundo projeto antes de qualquer criação. A troca do banco, a publicação, a [ativação do push](../GUIA_NOTIFICACOES.md) e a proteção da `main` continuam pendentes.

**Segurança 03 — Privacidade dos perfis.** A [migração de perfis](BANCO_E_SEGURANCA.md#privacidade-dos-perfis) está preparada na branch. **Manter a implantação em espera na base compartilhada.** O outro aplicativo depende de consultas a perfis. A separação exige rever também as permissões que permanecerem na origem.

## Como retomar em uma nova conversa

Abra o repositório [locayarlei-hub/frontier-v2](https://github.com/locayarlei-hub/frontier-v2/tree/frontier-1.5.4-limpeza) na branch `frontier-1.5.4-limpeza`. Um pedido de retomada pode ser tão curto quanto este.

> Leia AGENTS.md e docs/PROJECT_STATUS.md na branch frontier-1.5.4-limpeza. Confira o último commit, resuma o que está pendente e aguarde minha escolha.

| Referência | Situação verificada |
| --- | --- |
| Desenvolvimento | Versão 1.5.4. A [base funcional 804c6be](https://github.com/locayarlei-hub/frontier-v2/commit/804c6be8c4f4774ec25bf89ab40b1f3af798fd35) inclui as correções 01 a 10. A correção de prazos da Agenda foi aplicada após a [Etapa 3](https://github.com/locayarlei-hub/frontier-v2/commit/4fc989566c6ef8fd0101e8b3d748f2afc290ee16). |
| Publicação | O [GitHub Pages](https://locayarlei-hub.github.io/frontier-v2/) publica a raiz da `main`. Na verificação da Etapa 5, a `main` estava na série 1.3, [commit 9301c55](https://github.com/locayarlei-hub/frontier-v2/commit/9301c55ffc622871c0d39acaab5deeb48aa7713a). |
| Trabalho pendente | A [Issue #1](https://github.com/locayarlei-hub/frontier-v2/issues/1) organiza as próximas entregas. Conferir a [execução mais recente](https://github.com/locayarlei-hub/frontier-v2/actions/workflows/verificar.yml?query=branch%3Afrontier-1.5.4-limpeza), [ativar a regra de proteção](PUBLICACAO.md#como-tornar-o-teste-obrigatório) e conferir as [condições de segurança](BANCO_E_SEGURANCA.md#pontos-de-segurança-antes-de-publicar) antes de publicar. |
| Limite atual | Encerrar a entrega após informar os resultados. Apresentar a comparação da aba de Dívidas e aguardar a avaliação do responsável antes de avançar para outra etapa. |

Confira o histórico atual da branch antes de editar. O [histórico das entregas](../CHANGELOG.md) registra as alterações por correção.

## Decisões que continuam valendo

- O produto é uma central pessoal em português brasileiro. Preservar o nome Frontier, as abas e os temas Texas, Barbie e Kuromi.
- Manter HTML, CSS e JavaScript puro e priorizar soluções gratuitas. Separar módulos gradualmente depois de proteger os comportamentos aprovados.
- Trabalhar uma correção ou etapa por vez. Testar e apresentar o resultado para o responsável antes de avançar.
- O GitHub Pages usa a `main`. Alterar a branch de desenvolvimento não publica a nova versão. A configuração das duas branches aponta para o mesmo projeto Supabase. Usar apenas dados fictícios em ambiente isolado.
- As [regras financeiras](BUSINESS_RULES.md) são a referência para saldos, previsões, reservas, parcelas, dívidas e vínculos. Preserve o histórico financeiro ao excluir o cadastro de uma dívida.

## Onde começar uma investigação

| Pergunta | Referência |
| --- | --- |
| Como o Frontier inicia e apresenta as telas? | [index.html](../index.html), [js/app.js](../js/app.js) e [estilos](../css/styles-1.5.css) |
| Onde são calculados os saldos e validadas as movimentações? | Em `js/app.js`, procure `reserveBuckets`, `validateReserveUse`, `validateDebtPayment`, `saveFinancialChange` e `recomputeDebtFromFinance`. |
| Como os dados são gravados? | [js/backend.js](../js/backend.js) implementa demonstração e Supabase. [schema.sql](../supabase/schema.sql) descreve a estrutura esperada para uma instalação nova. Confira a compatibilidade antes de migrar bases existentes. |
| Como o aplicativo instalado recebe atualizações? | [Service Worker](../service-worker.js), [manifesto](../manifest.webmanifest) e [guia de notificações](../GUIA_NOTIFICACOES.md). |

## Evidência de validação

Na Etapa 6.7, `npm run check` aprovou 144 testes, incluindo as 60 execuções financeiras e os sete novos testes de Dívidas. O comando `npm run test:banco` aprovou 19 em banco descartável. Nenhum teste falhou, foi cancelado, ignorado ou ficou pendente. Em uma demonstração local com a mesma dívida nos quatro temas e em cinco larguras, o botão Registrar pagamento ficou inteiramente visível sem rolar em 20 das 20 telas, frente a oito na versão anterior. Em 390 × 844 px, ele passou de 1.277 para 595 px do topo. Em 1440 × 900 px, de 738 para 565 px. O menor contraste entre os onze pares de texto e fundo sólido medidos foi de 6,12 para 1. Sem rede, o modo local rejeitou um centavo acima do saldo e preservou um pagamento parcial após a recarga. A validação em aparelho físico e com leitor de tela continua pendente.

Na Etapa 6.6, `npm run check` aprovou 137 testes, incluindo 60 execuções financeiras e seis novos testes do painel. O comando `npm run test:banco` aprovou 19 em banco descartável. Não houve falhas, cancelamentos, itens ignorados nem pendências. Com cinco lançamentos fictícios, o extrato coube na largura da tela nas quatro aparências em 320, 390, 768, 1024 e 1440 px no Chromium. Em Texas escuro, a primeira movimentação passou de 2.483 para 495 px do topo em 390 × 844 px e de 1.311 para 316 px em 1440 × 900 px. Os dez pares de texto e fundo sólido avaliados por tela tiveram contraste mínimo de 6,12 para 1. A validação em aparelho físico e com leitor de tela continua pendente.

Na Etapa 6.5, `npm run check` aprovou os 131 testes da suíte principal e `npm run test:banco` aprovou 19 em banco descartável, sem falhas, cancelamentos, itens ignorados ou pendências. Em Chromium, foram comparadas as quatro aparências em 320, 390, 768, 1024 e 1440 px. Na mesma demonstração em Texas escuro, o primeiro item de Hoje passou de 808 para 338 px do topo em 390 × 844 px e de 428 para 266 px em 1440 × 900 px. Os oito pares de texto e fundo medidos em cada tela tiveram contraste mínimo de 6,12 para 1. A validação em aparelho físico e com leitor de tela continua pendente.

Na Etapa 6.4, passaram localmente 126 testes da aplicação e 19 de banco descartável. A primeira execução no GitHub identificou largura excessiva com texto ampliado. A reprodução com DejaVu Sans isolou o campo Data. O teste passou a comparar também o campo com a largura do rótulo em três configurações de fonte. Os 19 diálogos foram abertos e fechados em 320 e 1440 px. Na revisão em Chromium, o contraste dos botões principais e da aba ativa de Finanças variou de 6,99 a 9,16 para 1. A conferência cobriu texto a 200% e área útil equivalente a zoom de 200%. Permanecem pendentes a validação em aparelho físico, com zoom real do navegador e com leitor de tela.

Na Etapa 6.3, passaram os 119 testes da suíte principal e os 19 de banco descartável. No Chromium, as quatro aparências foram verificadas em 320, 390, 768 e 1440 px com dados fictícios. A seleção nas colunas extremas e a troca de mês funcionaram com toque simulado no celular e com mouse e teclado nas telas maiores. A verificação não incluiu aparelho físico.

Na Etapa 2, a instalação partiu de uma cópia sem dependências ou navegador e usou Node.js 24.22.3, npm 11.19.1, Playwright 1.62.1 e Chromium 151.0.7922.34. Os comandos foram `npm ci`, `npm run browser:install` e `npm run check`. As duas verificações de isolamento passaram. O servidor de demonstração também permitiu cadastrar uma conta fictícia, recarregar a página e sair sem pedidos externos.

A bateria preservada desde a Etapa 1 repetiu com sucesso as **60 execuções** da correção 10. São 41 roteiros distintos em computador, dos quais 19 também são executados com tela móvel simulada. Foram 40 execuções em demonstração local e 20 com respostas simuladas do Supabase. Veja [como repetir](../tests/preservados/README.md).

Após a correção da Agenda, `npm run check` verificou ESLint, Prettier e a suíte completa no Linux com Chromium em segundo plano. Todas as 89 verificações passaram, sem cancelamentos ou testes ignorados.

| Grupo | Passaram | Pendentes |
| --- | ---: | ---: |
| Isolamento do ambiente | 2 | 0 |
| Finanças e dívidas | 60 | 0 |
| Cálculos | 11 | 0 |
| Autenticação local, demais módulos e temas | 13 | 0 |
| PWA, cache e atualização | 3 | 0 |
| **Total** | **89** | **0** |

A Etapa 4 acrescenta cinco testes de publicação aos 89 anteriores. A primeira execução do Actions identificou uma leitura antecipada do saldo no teste móvel de edição de dívida. O [cenário](../tests/preservados/casos/debtCrud10.cjs) agora pausa o simulador para conferir R$ 500 durante o envio e R$ 250 na tela e nos dados após a confirmação. Naquela etapa, o [relatório da suíte](../scripts/relatorio.mjs) passou a exigir no mínimo 94 aprovações distribuídas pelos seis grupos. A [regra proposta para a main](../.github/regras-main.json) exige PR com a verificação do GitHub Actions. Até a ativação administrativa, a regra não bloqueia envios diretos.

Na Etapa 5, os **7 testes de banco** passaram também em instalação limpa. A suíte usa PostgreSQL 17.12, PostgREST 14.3, cliente Supabase JS 2.121.0 e identidades fictícias. A instalação nova, a atualização e a restauração passaram pelas verificações de isolamento. O [guia de segurança](BANCO_E_SEGURANCA.md) detalha os limites do ensaio. A senha do modo local serve somente para demonstração.

**Autorização do agendador.** Nove testes da função e um teste do Cron no PostgreSQL ampliam a cobertura para 103 testes da suíte principal e 8 de banco. A [função](../supabase/functions/frontier-push/index.ts) exige um pedido assinado e recente. O [comando do Cron](../supabase/cron/frontier-push.sql) lê o segredo no Vault a cada execução. As verificações usam dados fictícios e entrega simulada. A implantação da função, a configuração de segredos e a ativação do agendador são operações separadas da publicação do site.

**Senhas locais.** Os [oito testes de credenciais](../tests/senhas.test.mjs) elevam a cobertura para 111 verificações da suíte principal e 8 de banco. O cadastro usa PBKDF2 pelo navegador. A migração é local a cada perfil e origem, sem conexão com o Supabase. A sessão e os dados da demonstração continuam no armazenamento do navegador.

**Privacidade dos perfis.** Três novos cenários elevam a cobertura para 11 testes de banco, além dos 111 da suíte principal. A [suíte](../tests/banco/banco.test.mjs) verifica leitura e escrita com permissões adicionais, recusa de estruturas incompatíveis e preservação dos dados fictícios. A integração com PostgREST confere o acesso após restauração. A revisão hospedada foi somente de leitura e não incluiu consultas a registros pessoais.

**Separação.** Os oito [testes de transferência](../tests/banco/separacao.test.mjs) elevam a cobertura para 19 verificações do banco e 111 da aplicação. O modo de teste não acessa o projeto hospedado nem altera a configuração do site.

**[Prazos da Agenda](../TESTES.md#prazos-da-agenda).** A função `daysUntil` usa a data local do dispositivo e compara as duas datas no mesmo horário de referência UTC. Assim, a diferença é de exatamente um dia entre hoje e amanhã. A regra também se aplica aos avisos internos de Projetos, Finanças, Dívidas, Animais e Veículos. As janelas de aviso de cada módulo permanecem iguais.

**Qualidade do código.** A consolidação dos testes eliminou 333 ocorrências do ESLint. O [registro atual](../eslint-baseline.json) mantém 10 ocorrências em três arquivos do aplicativo. O Prettier passou a verificar também os roteiros financeiros e o simulador.

O [roteiro manual](../TESTES.md#roteiro-manual) mantém 62 itens de verificação. O teste offline recuperou uma nota local com a rede desativada e o servidor encerrado. A atualização usou o Service Worker do projeto sobre uma versão anterior simulada. Permanecem fora da validação os testes funcionais no Supabase hospedado, a entrega de push, a instalação em aparelho físico e a sincronização de dados na nuvem.

**Ponto de atenção da correção 10.** A gravação de uma movimentação e as atualizações de dívidas e projetos são separadas no Supabase. Se o lançamento já foi confirmado, repetir a operação pode duplicar a despesa. Confira os saldos e o histórico antes de agir.

## Recuperação

A [árvore da Etapa 2](https://github.com/locayarlei-hub/frontier-v2/tree/ccafcbb0d0cc189a17e68946973683e32fab2699) contém a versão dos roteiros antes da migração para o testador do Node.js.

A [árvore da Etapa 1](https://github.com/locayarlei-hub/frontier-v2/tree/e8c415b7d5f313c180b197418468836748d0c5f8) preserva o estado anterior à configuração do ambiente. Para consultar o código anterior à Etapa 1 sem sobrescrever a cópia de trabalho, abra a [árvore original](https://github.com/locayarlei-hub/frontier-v2/tree/804c6be8c4f4774ec25bf89ab40b1f3af798fd35) ou use `git show 804c6be:js/app.js`. O Git preserva o código. A recuperação de dados do Supabase exige um backup próprio.
