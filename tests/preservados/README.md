# Bateria de referência do Frontier 1.5.4

Estes são os cenários que passaram na última verificação da [correção 10](https://github.com/locayarlei-hub/frontier-v2/commit/804c6be8c4f4774ec25bf89ab40b1f3af798fd35). As verificações específicas de cada cenário foram preservadas. As cópias idênticas de celular usam o mesmo arquivo com uma tela diferente.

Desde a Etapa 3, [financas.test.cjs](../financas.test.cjs) registra cada execução como um teste do Node.js. O [apoio compartilhado](apoio.cjs) reúne ações e verificações antes repetidas nos roteiros. O simulador pode pausar uma gravação até que o teste libere a resposta. Assim, os testes de clique duplo e de edição simultânea verificam a operação ainda em andamento.

Na Etapa 6.6, a função `acaoExtrato` passou a abrir o detalhe antes de editar, confirmar ou excluir uma movimentação. O ambiente permite carregar as fontes WOFF2 locais. Os 41 cenários e as 60 execuções continuam no mesmo plano.

Na Etapa 6.7, o cenário `debt` passou a contar as movimentações pelo identificador de cada item da lista do histórico. Ele continua verificando o vínculo do pagamento, a quitação, o saldo reservado e a ausência de duplicidade após recarregar.

## Execução

Siga a [preparação na raiz](../../README.md#teste-local-pelo-vs-code) com Node.js 24.22.3 e npm 11.19.1. Em uma cópia nova, execute os comandos abaixo. Se o ambiente já estiver preparado, basta o último comando.

```sh
npm ci
npm run browser:install
npm run test:financas
```

O executor informa a versão do navegador. O Playwright 1.62.1 usa o Chromium 151.0.7922.34 instalado em `.playwright/`. Para alterar o diretório, mantenha o mesmo `PLAYWRIGHT_BROWSERS_PATH` durante a instalação e a execução. Definir `CHROMIUM_PATH` força um executável alternativo. Para reproduzir a referência, deixe essa variável sem definir.

Para investigar uma única situação, use o nome do arquivo de [casos](casos) sem a extensão. O parâmetro `mobile` seleciona a tela móvel.

```sh
npm run test:financas -- main08
npm run test:financas -- main08 mobile
```

O atalho anterior `npm test -- main08 mobile` continua válido. Sem argumentos, `npm test` executa [todos os grupos](../../TESTES.md#testes-automatizados).

O resultado de referência de `npm run test:financas` é **60/60 execuções aprovadas**. Qualquer falha retorna um código de saída diferente de zero. Investigue o cenário identificado e a mensagem de erro antes de repetir. Os roteiros não exigem Live Server, credenciais nem alterações em `js/config.js`.

## O que é reproduzido

- [plano.json](plano.json) lista 41 casos. O executor confere a correspondência com os arquivos e os totais antes de abrir o navegador. Todos rodam em computador e 19 também em tela de 390 × 844 com toque simulado.
- [ambiente.cjs](ambiente.cjs) abre um contexto isolado por execução, com data inicial de 20 de maio de 2026, idioma pt-BR e fuso de São Paulo. Prepara as contas A e B, uma entrada de R$ 3.000 e uma reserva de R$ 800 para Curso.
- O navegador usa `https://frontier.test` com respostas locais. Requisições externas são bloqueadas e a configuração da instalação é substituída em memória. O Service Worker permanece desativado.
- 31 casos usam a demonstração local. Os 10 com `simulado` ativo carregam [supabase-simulado.js](supabase-simulado.js) para testar o cliente do Frontier com respostas controladas, inclusive recusa, demora e perda da resposta.

| Grupo de arquivos | Finalidade |
| --- | --- |
| Sem sufixo numérico | Desvinculação de reservas, previsões, dados antigos e efeitos em projetos e dívidas |
| `07` | Redução, alteração e exclusão de aportes já utilizados |
| `08` | Recorrências, centavos, datas e limites de reserva e dívida |
| `09` | Reservas esgotadas, vínculos antigos, adiamentos e contas diferentes |
| `10` | Falhas de gravação, sessão, pagamentos, projetos, tentativas simultâneas e recarga |

Consulte também as [regras de negócio](../../docs/BUSINESS_RULES.md) e o [roteiro manual](../../TESTES.md). O simulador não reproduz autenticação real, políticas de acesso ou transações do banco. A simulação de tela não substitui um aparelho físico.
