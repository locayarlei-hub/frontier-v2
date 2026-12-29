# Estado do Frontier

**Etapa 2 concluída.** O [ambiente de desenvolvimento](../README.md#teste-local-pelo-vs-code) foi validado em uma cópia limpa no Linux. A Etapa 3 e a correção 11 continuam pendentes. Aguarde a decisão do responsável pelo produto.

## Como retomar em uma nova conversa

Abra o repositório [locayarlei-hub/frontier-v2](https://github.com/locayarlei-hub/frontier-v2/tree/frontier-1.5.4-limpeza) na branch `frontier-1.5.4-limpeza`. Um pedido de retomada pode ser tão curto quanto este.

> Leia AGENTS.md e docs/PROJECT_STATUS.md na branch frontier-1.5.4-limpeza. Confira o último commit, resuma o que está pendente e aguarde minha escolha.

| Referência | Situação verificada |
| --- | --- |
| Desenvolvimento | Versão 1.5.4. A [base funcional 804c6be](https://github.com/locayarlei-hub/frontier-v2/commit/804c6be8c4f4774ec25bf89ab40b1f3af798fd35) inclui as correções 01 a 10. |
| Publicação | O [GitHub Pages](https://locayarlei-hub.github.io/frontier-v2/) publica a raiz da `main`. Na verificação da Etapa 1, o site estava na série 1.3, [commit 9301c55](https://github.com/locayarlei-hub/frontier-v2/commit/9301c55ffc622871c0d39acaab5deeb48aa7713a). |
| Trabalho pendente | A [Issue #1](https://github.com/locayarlei-hub/frontier-v2/issues/1) organiza as próximas entregas. A Etapa 3 propõe migrar os roteiros preservados para uma suíte permanente e ampliar a cobertura. |
| Limite atual | Encerrar a entrega após informar os resultados. A definição da próxima correção funcional continua pendente. |

Os commits acima identificam a base funcional e o site observado na Etapa 1. Confira o histórico atual da branch antes de editar. O [histórico das entregas](../CHANGELOG.md) registra as alterações por correção.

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
| Como os dados são gravados? | [js/backend.js](../js/backend.js) implementa demonstração e Supabase. [schema.sql](../supabase/schema.sql) descreve a estrutura esperada. O estado do banco real não foi verificado. |
| Como o aplicativo instalado recebe atualizações? | [Service Worker](../service-worker.js), [manifesto](../manifest.webmanifest) e [guia de notificações](../GUIA_NOTIFICACOES.md). |

## Evidência de validação

Na Etapa 2, a instalação partiu de uma cópia sem dependências ou navegador e usou Node.js 24.22.3, npm 11.19.1, Playwright 1.62.1 e Chromium 151.0.7922.34. Os comandos foram `npm ci`, `npm run browser:install` e `npm run check`. As duas verificações de isolamento passaram. O servidor de demonstração também permitiu cadastrar uma conta fictícia, recarregar a página e sair sem pedidos externos.

A bateria preservada desde a Etapa 1 repetiu com sucesso as **60 execuções** da correção 10. São 41 roteiros distintos em computador, dos quais 19 também são executados com tela móvel simulada. Foram 40 execuções em demonstração local e 20 com respostas simuladas do Supabase. Veja [como repetir](../tests/preservados/README.md).

**Qualidade do código.** O ESLint passou na comparação com o [registro inicial](../eslint-baseline.json). O diagnóstico completo ainda indica 344 ocorrências em 44 arquivos, com 341 variáveis sem uso, duas atribuições desnecessárias e um bloco vazio. Destas, 333 estão nos roteiros preservados. O Prettier conferiu a configuração, as ferramentas e o executor. O aplicativo e os cenários permaneceram intactos.

O [roteiro manual](../TESTES.md) contém 62 itens de verificação. A bateria preservada concentra-se em Finanças e seus vínculos. A aprovação não cobre o banco real, políticas de acesso, instalação e atualização da PWA, uso offline, notificações push, telas em aparelhos físicos ou todos os demais módulos.

**Ponto de atenção da correção 10.** A gravação de uma movimentação e as atualizações de dívidas e projetos são separadas no Supabase. Se o lançamento já foi confirmado, repetir a operação pode duplicar a despesa. Confira os saldos e o histórico antes de agir.

## Recuperação

A [árvore da Etapa 1](https://github.com/locayarlei-hub/frontier-v2/tree/e8c415b7d5f313c180b197418468836748d0c5f8) preserva o estado anterior à configuração do ambiente. Para consultar o código anterior à Etapa 1 sem sobrescrever a cópia de trabalho, abra a [árvore original](https://github.com/locayarlei-hub/frontier-v2/tree/804c6be8c4f4774ec25bf89ab40b1f3af798fd35) ou use `git show 804c6be:js/app.js`. O Git preserva o código. A recuperação de dados do Supabase exige um backup próprio.
